"""SQLite user account store with brute-force lockout and OTP reset verification."""

import hmac
import uuid
from dataclasses import dataclass
from datetime import UTC, datetime, timedelta

import aiosqlite
from fastapi import HTTPException, status

from app.config import get_settings
from app.services.auth_security import (
    generate_otp_code,
    hash_otp,
    hash_password,
    verify_password,
)

MAX_LOGIN_ATTEMPTS = 5
LOCKOUT_MINUTES = 15
OTP_EXPIRY_MINUTES = 10
MAX_OTP_ATTEMPTS = 5


@dataclass(frozen=True)
class RegisteredUser:
    """Stored user record without exposing password hashes."""

    user_id: str
    email: str
    first_name: str
    last_name: str
    auth_provider: str


class UserStore:
    """Async SQLite repository for registered accounts, lockouts, and OTP resets."""

    def __init__(self, db_path: str) -> None:
        self.db_path = db_path

    async def init(self) -> None:
        async with aiosqlite.connect(self.db_path) as db:
            await db.execute(
                """
                CREATE TABLE IF NOT EXISTS users (
                    user_id TEXT PRIMARY KEY,
                    email TEXT UNIQUE NOT NULL,
                    first_name TEXT NOT NULL,
                    last_name TEXT NOT NULL,
                    password_hash TEXT NOT NULL,
                    auth_provider TEXT NOT NULL DEFAULT 'password',
                    failed_attempts INTEGER NOT NULL DEFAULT 0,
                    locked_until TEXT,
                    created_at TEXT NOT NULL
                )
                """
            )
            await db.execute(
                """
                CREATE TABLE IF NOT EXISTS password_reset_otps (
                    otp_id TEXT PRIMARY KEY,
                    email TEXT NOT NULL,
                    otp_hash TEXT NOT NULL,
                    expires_at TEXT NOT NULL,
                    attempts INTEGER NOT NULL DEFAULT 0,
                    used INTEGER NOT NULL DEFAULT 0,
                    created_at TEXT NOT NULL
                )
                """
            )
            await db.commit()

    async def register_user(
        self, first_name: str, last_name: str, email: str, password: str
    ) -> RegisteredUser:
        norm_email = email.strip().lower()
        user_id = f"usr_{uuid.uuid4().hex[:14]}"
        pw_hash = hash_password(password)
        now = datetime.now(UTC).isoformat()

        async with aiosqlite.connect(self.db_path) as db:
            cursor = await db.execute(
                "SELECT user_id FROM users WHERE email = ?", (norm_email,)
            )
            if await cursor.fetchone():
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail="An account with this email is already registered. Please log in.",
                )
            await db.execute(
                """
                INSERT INTO users (
                    user_id, email, first_name, last_name, password_hash,
                    auth_provider, failed_attempts, locked_until, created_at
                ) VALUES (?, ?, ?, ?, ?, 'password', 0, NULL, ?)
                """,
                (user_id, norm_email, first_name.strip(), last_name.strip(), pw_hash, now),
            )
            await db.commit()

        return RegisteredUser(
            user_id=user_id,
            email=norm_email,
            first_name=first_name.strip(),
            last_name=last_name.strip(),
            auth_provider="password",
        )

    async def authenticate_user(self, email: str, password: str) -> RegisteredUser:
        norm_email = email.strip().lower()
        now = datetime.now(UTC)

        async with aiosqlite.connect(self.db_path) as db:
            cursor = await db.execute(
                """
                SELECT user_id, email, first_name, last_name, password_hash,
                       auth_provider, failed_attempts, locked_until
                FROM users WHERE email = ?
                """,
                (norm_email,),
            )
            row = await cursor.fetchone()

            if not row:
                # Account must be registered before sign-in
                raise HTTPException(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    detail="Account not found or invalid credentials. Please create an account first.",
                )

            user_id, db_email, first_name, last_name, pw_hash, provider, attempts, locked_until = row

            if locked_until:
                lock_dt = datetime.fromisoformat(locked_until)
                if lock_dt > now:
                    mins_left = max(1, int((lock_dt - now).total_seconds() // 60) + 1)
                    raise HTTPException(
                        status_code=status.HTTP_423_LOCKED,
                        detail=f"Account temporarily locked due to failed login attempts. Try again in {mins_left} minute(s).",
                    )

            if not verify_password(password, pw_hash):
                new_attempts = int(attempts) + 1
                lock_iso = None
                if new_attempts >= MAX_LOGIN_ATTEMPTS:
                    lock_iso = (now + timedelta(minutes=LOCKOUT_MINUTES)).isoformat()
                await db.execute(
                    "UPDATE users SET failed_attempts = ?, locked_until = ? WHERE user_id = ?",
                    (new_attempts, lock_iso, user_id),
                )
                await db.commit()
                if lock_iso:
                    raise HTTPException(
                        status_code=status.HTTP_423_LOCKED,
                        detail=f"Too many failed login attempts. Account locked for {LOCKOUT_MINUTES} minutes.",
                    )
                remaining = MAX_LOGIN_ATTEMPTS - new_attempts
                raise HTTPException(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    detail=f"Invalid email or password. {remaining} attempt(s) remaining before lockout.",
                )

            await db.execute(
                "UPDATE users SET failed_attempts = 0, locked_until = NULL WHERE user_id = ?",
                (user_id,),
            )
            await db.commit()

        return RegisteredUser(
            user_id=user_id,
            email=db_email,
            first_name=first_name,
            last_name=last_name,
            auth_provider=provider,
        )

    async def get_user_by_id(self, user_id: str) -> RegisteredUser | None:
        async with aiosqlite.connect(self.db_path) as db:
            cursor = await db.execute(
                "SELECT user_id, email, first_name, last_name, auth_provider FROM users WHERE user_id = ?",
                (user_id,),
            )
            row = await cursor.fetchone()
        if not row:
            return None
        return RegisteredUser(
            user_id=row[0],
            email=row[1],
            first_name=row[2],
            last_name=row[3],
            auth_provider=row[4],
        )

    async def upsert_google_user(
        self, email: str, first_name: str, last_name: str
    ) -> RegisteredUser:
        """Find or create a registered user authenticated via Google OAuth 2.0."""
        norm_email = email.strip().lower()
        now = datetime.now(UTC).isoformat()
        clean_first = (first_name or norm_email.split("@")[0]).strip()[:60]
        clean_last = (last_name or "User").strip()[:60]

        async with aiosqlite.connect(self.db_path) as db:
            cursor = await db.execute(
                "SELECT user_id, email, first_name, last_name, auth_provider FROM users WHERE email = ?",
                (norm_email,),
            )
            row = await cursor.fetchone()
            if row:
                await db.execute(
                    "UPDATE users SET failed_attempts = 0, locked_until = NULL WHERE user_id = ?",
                    (row[0],),
                )
                await db.commit()
                return RegisteredUser(
                    user_id=row[0],
                    email=row[1],
                    first_name=row[2],
                    last_name=row[3],
                    auth_provider=row[4],
                )

            user_id = f"usr_{uuid.uuid4().hex[:14]}"
            # Random unusable password hash for OAuth-provisioned accounts
            placeholder_hash = hash_password(uuid.uuid4().hex + "!A1")
            await db.execute(
                """
                INSERT INTO users (
                    user_id, email, first_name, last_name, password_hash,
                    auth_provider, failed_attempts, locked_until, created_at
                ) VALUES (?, ?, ?, ?, ?, 'google', 0, NULL, ?)
                """,
                (user_id, norm_email, clean_first, clean_last, placeholder_hash, now),
            )
            await db.commit()

        return RegisteredUser(
            user_id=user_id,
            email=norm_email,
            first_name=clean_first,
            last_name=clean_last,
            auth_provider="google",
        )

    async def create_password_reset_otp(self, email: str) -> str | None:
        """Create a single-active 6-digit OTP only if the email is registered."""
        norm_email = email.strip().lower()
        now = datetime.now(UTC)

        async with aiosqlite.connect(self.db_path) as db:
            cursor = await db.execute(
                "SELECT user_id FROM users WHERE email = ?", (norm_email,)
            )
            if not await cursor.fetchone():
                return None

            # Invalidate prior unused OTPs for this email
            await db.execute(
                "UPDATE password_reset_otps SET used = 1 WHERE email = ? AND used = 0",
                (norm_email,),
            )
            otp = generate_otp_code()
            otp_id = f"otp_{uuid.uuid4().hex[:12]}"
            await db.execute(
                """
                INSERT INTO password_reset_otps (
                    otp_id, email, otp_hash, expires_at, attempts, used, created_at
                ) VALUES (?, ?, ?, ?, 0, 0, ?)
                """,
                (
                    otp_id,
                    norm_email,
                    hash_otp(norm_email, otp),
                    (now + timedelta(minutes=OTP_EXPIRY_MINUTES)).isoformat(),
                    now.isoformat(),
                ),
            )
            await db.commit()
        return otp

    async def verify_password_reset_otp(self, email: str, otp: str) -> str:
        """Verify 6-digit OTP against HMAC hash with max attempts & expiry check. Returns otp_id."""
        norm_email = email.strip().lower()
        now = datetime.now(UTC)

        async with aiosqlite.connect(self.db_path) as db:
            cursor = await db.execute(
                """
                SELECT otp_id, otp_hash, expires_at, attempts
                FROM password_reset_otps
                WHERE email = ? AND used = 0
                ORDER BY created_at DESC LIMIT 1
                """,
                (norm_email,),
            )
            row = await cursor.fetchone()
            if not row:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="No active verification code found. Please request a new OTP.",
                )

            otp_id, stored_hash, expires_at, attempts = row
            if datetime.fromisoformat(expires_at) < now:
                await db.execute(
                    "UPDATE password_reset_otps SET used = 1 WHERE otp_id = ?", (otp_id,)
                )
                await db.commit()
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Verification code has expired. Please request a new OTP.",
                )

            if int(attempts) >= MAX_OTP_ATTEMPTS:
                await db.execute(
                    "UPDATE password_reset_otps SET used = 1 WHERE otp_id = ?", (otp_id,)
                )
                await db.commit()
                raise HTTPException(
                    status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                    detail="Maximum OTP attempts exceeded. Please request a new code.",
                )

            candidate_hash = hash_otp(norm_email, otp)
            if not hmac.compare_digest(candidate_hash, stored_hash):
                new_attempts = int(attempts) + 1
                invalidate = 1 if new_attempts >= MAX_OTP_ATTEMPTS else 0
                await db.execute(
                    "UPDATE password_reset_otps SET attempts = ?, used = ? WHERE otp_id = ?",
                    (new_attempts, invalidate, otp_id),
                )
                await db.commit()
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Invalid verification code.",
                )

            return otp_id

    async def complete_password_reset(self, email: str, otp_id: str, new_password: str) -> None:
        norm_email = email.strip().lower()
        new_hash = hash_password(new_password)

        async with aiosqlite.connect(self.db_path) as db:
            cursor = await db.execute(
                "SELECT used FROM password_reset_otps WHERE otp_id = ? AND email = ?",
                (otp_id, norm_email),
            )
            row = await cursor.fetchone()
            if not row or int(row[0]) == 1:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Reset token has already been used or is invalid.",
                )

            await db.execute(
                "UPDATE password_reset_otps SET used = 1 WHERE otp_id = ?", (otp_id,)
            )
            await db.execute(
                """
                UPDATE users
                SET password_hash = ?, failed_attempts = 0, locked_until = NULL
                WHERE email = ?
                """,
                (new_hash, norm_email),
            )
            await db.commit()


_user_store_instance: UserStore | None = None


async def get_user_store() -> UserStore:
    """Return initialized UserStore singleton."""
    global _user_store_instance
    if _user_store_instance is None:
        store = UserStore(get_settings().sqlite_db_path)
        await store.init()
        _user_store_instance = store
    return _user_store_instance
