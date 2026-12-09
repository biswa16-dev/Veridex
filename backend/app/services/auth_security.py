"""Cryptographic password hashing, HMAC session tokens, OTP generation, and SMTP delivery."""

import base64
import hashlib
import hmac
import json
import logging
import os
import re
import secrets
import smtplib
from datetime import UTC, datetime, timedelta
from email.message import EmailMessage

from fastapi import HTTPException, status

from app.config import get_settings

logger = logging.getLogger(__name__)

PASSWORD_UPPER_RE = re.compile(r"[A-Z]")
PASSWORD_LOWER_RE = re.compile(r"[a-z]")
PASSWORD_DIGIT_RE = re.compile(r"\d")
PASSWORD_SPECIAL_RE = re.compile(r"[^A-Za-z0-9]")


def validate_strong_password(password: str) -> None:
    """Enforce tight password complexity requirements."""
    if len(password) < 8 or len(password) > 128:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Password must be between 8 and 128 characters.",
        )
    missing: list[str] = []
    if not PASSWORD_UPPER_RE.search(password):
        missing.append("an uppercase letter")
    if not PASSWORD_LOWER_RE.search(password):
        missing.append("a lowercase letter")
    if not PASSWORD_DIGIT_RE.search(password):
        missing.append("a number")
    if not PASSWORD_SPECIAL_RE.search(password):
        missing.append("a special character")
    if missing:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"Password must include {', '.join(missing)}.",
        )


def hash_password(password: str) -> str:
    """Hash password with scrypt and a 16-byte cryptographic random salt."""
    salt = os.urandom(16)
    derived = hashlib.scrypt(
        password.encode("utf-8"), salt=salt, n=16384, r=8, p=1, dklen=32
    )
    return f"scrypt${base64.b64encode(salt).decode()}${base64.b64encode(derived).decode()}"


def verify_password(password: str, stored_hash: str) -> bool:
    """Constant-time password verification against stored scrypt hash."""
    try:
        scheme, salt_b64, digest_b64 = stored_hash.split("$", 2)
        if scheme != "scrypt":
            return False
        salt = base64.b64decode(salt_b64)
        expected = base64.b64decode(digest_b64)
        candidate = hashlib.scrypt(
            password.encode("utf-8"), salt=salt, n=16384, r=8, p=1, dklen=32
        )
        return hmac.compare_digest(candidate, expected)
    except Exception:
        return False


def _b64url_encode(raw: bytes) -> str:
    return base64.urlsafe_b64encode(raw).rstrip(b"=").decode("ascii")


def _b64url_decode(val: str) -> bytes:
    pad = "=" * (-len(val) % 4)
    return base64.urlsafe_b64decode(val + pad)


def create_signed_token(payload: dict[str, object], ttl_minutes: int = 1440) -> str:
    """Create an HMAC-SHA256 signed token with explicit expiration."""
    secret = get_settings().auth_secret_key.encode("utf-8")
    now = datetime.now(UTC)
    claims = {
        **payload,
        "iat": int(now.timestamp()),
        "exp": int((now + timedelta(minutes=ttl_minutes)).timestamp()),
    }
    body_b64 = _b64url_encode(json.dumps(claims, separators=(",", ":")).encode("utf-8"))
    sig = hmac.new(secret, body_b64.encode("ascii"), hashlib.sha256).digest()
    return f"vx1.{body_b64}.{_b64url_encode(sig)}"


def verify_signed_token(token: str) -> dict[str, object]:
    """Verify HMAC-SHA256 signature and expiration of a Veridex session/reset token."""
    try:
        prefix, body_b64, sig_b64 = token.split(".", 2)
        if prefix != "vx1":
            raise ValueError("Invalid token prefix")
        secret = get_settings().auth_secret_key.encode("utf-8")
        expected_sig = hmac.new(secret, body_b64.encode("ascii"), hashlib.sha256).digest()
        provided_sig = _b64url_decode(sig_b64)
        if not hmac.compare_digest(expected_sig, provided_sig):
            raise ValueError("Invalid token signature")
        claims = json.loads(_b64url_decode(body_b64).decode("utf-8"))
        if int(claims.get("exp", 0)) < int(datetime.now(UTC).timestamp()):
            raise ValueError("Token expired")
        return claims
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired authentication token.",
        ) from exc


def generate_otp_code() -> str:
    """Generate a cryptographically random 6-digit OTP."""
    return f"{secrets.randbelow(900000) + 100000}"


def hash_otp(email: str, otp: str) -> str:
    """Bind OTP hash to email and server secret so raw OTPs are never stored."""
    secret = get_settings().auth_secret_key.encode("utf-8")
    msg = f"{email.strip().lower()}:{otp.strip()}".encode()
    return hmac.new(secret, msg, hashlib.sha256).hexdigest()


def send_otp_email_sync(to_email: str, otp: str) -> bool:
    """Send 6-digit OTP email via configured SMTP server. Returns True if emailed."""
    settings = get_settings()
    if not settings.smtp_host or not settings.smtp_user or not settings.smtp_password:
        logger.info("SMTP not configured; OTP generated for %s", to_email)
        return False

    msg = EmailMessage()
    msg["Subject"] = "Veridex Password Reset Verification Code"
    msg["From"] = settings.smtp_from or settings.smtp_user
    msg["To"] = to_email
    msg.set_content(
        f"Your Veridex password reset verification code is: {otp}\n\n"
        "This code expires in 10 minutes. If you did not request a password reset, "
        "ignore this email—your account remains secure."
    )

    if settings.smtp_port == 465:
        with smtplib.SMTP_SSL(settings.smtp_host, settings.smtp_port, timeout=10) as server:
            server.login(settings.smtp_user, settings.smtp_password)
            server.send_message(msg)
    else:
        with smtplib.SMTP(settings.smtp_host, settings.smtp_port, timeout=10) as server:
            server.starttls()
            server.login(settings.smtp_user, settings.smtp_password)
            server.send_message(msg)
    return True
