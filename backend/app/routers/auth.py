"""Rate-limited authentication router: register, login, and OTP password reset."""

import asyncio
import re

from fastapi import APIRouter, Depends, HTTPException, Request, status
from pydantic import BaseModel, Field

from app.config import get_settings
from app.middleware.security import limiter
from app.services.auth import AuthenticatedUser, get_current_user
from app.services.auth_security import (
    create_signed_token,
    send_otp_email_sync,
    validate_strong_password,
    verify_signed_token,
)
from app.services.user_store import get_user_store

router = APIRouter(prefix="/api/auth", tags=["auth"])

EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


def _normalize_email(email: str) -> str:
    cleaned = email.strip().lower()
    if not EMAIL_RE.match(cleaned) or len(cleaned) > 254:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Please enter a valid email address.",
        )
    return cleaned


class RegisterRequest(BaseModel):
    first_name: str = Field(..., min_length=1, max_length=60)
    last_name: str = Field(..., min_length=1, max_length=60)
    email: str = Field(..., min_length=5, max_length=254)
    password: str = Field(..., min_length=8, max_length=128)


class LoginRequest(BaseModel):
    email: str = Field(..., min_length=5, max_length=254)
    password: str = Field(..., min_length=1, max_length=128)


class ForgotPasswordRequest(BaseModel):
    email: str = Field(..., min_length=5, max_length=254)


class VerifyOtpRequest(BaseModel):
    email: str = Field(..., min_length=5, max_length=254)
    otp: str = Field(..., min_length=6, max_length=6, pattern=r"^\d{6}$")


class ResetPasswordRequest(BaseModel):
    email: str = Field(..., min_length=5, max_length=254)
    reset_token: str = Field(..., min_length=10, max_length=1000)
    new_password: str = Field(..., min_length=8, max_length=128)


class AuthUserPayload(BaseModel):
    user_id: str
    email: str
    first_name: str
    last_name: str
    display_name: str


class AuthResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: AuthUserPayload


@router.post("/register", response_model=AuthResponse)
@limiter.limit("5/minute")
async def register(request: Request, payload: RegisterRequest) -> AuthResponse:
    """Register a new user with strong password enforcement and scrypt hashing."""
    email = _normalize_email(payload.email)
    validate_strong_password(payload.password)

    store = await get_user_store()
    user = await store.register_user(
        first_name=payload.first_name,
        last_name=payload.last_name,
        email=email,
        password=payload.password,
    )
    display_name = f"{user.first_name} {user.last_name}".strip()
    token = create_signed_token(
        {"sub": user.user_id, "email": user.email, "name": display_name, "scope": "session"},
        ttl_minutes=1440,
    )
    return AuthResponse(
        access_token=token,
        user=AuthUserPayload(
            user_id=user.user_id,
            email=user.email,
            first_name=user.first_name,
            last_name=user.last_name,
            display_name=display_name,
        ),
    )


@router.post("/login", response_model=AuthResponse)
@limiter.limit("5/minute")
async def login(request: Request, payload: LoginRequest) -> AuthResponse:
    """Authenticate an existing registered user with brute-force lockout protection."""
    email = _normalize_email(payload.email)
    store = await get_user_store()
    user = await store.authenticate_user(email=email, password=payload.password)
    display_name = f"{user.first_name} {user.last_name}".strip()
    token = create_signed_token(
        {"sub": user.user_id, "email": user.email, "name": display_name, "scope": "session"},
        ttl_minutes=1440,
    )
    return AuthResponse(
        access_token=token,
        user=AuthUserPayload(
            user_id=user.user_id,
            email=user.email,
            first_name=user.first_name,
            last_name=user.last_name,
            display_name=display_name,
        ),
    )


@router.post("/forgot-password")
@limiter.limit("3/minute")
async def forgot_password(request: Request, payload: ForgotPasswordRequest) -> dict[str, object]:
    """Generate and email a 6-digit password reset OTP for a registered account."""
    email = _normalize_email(payload.email)
    store = await get_user_store()
    otp = await store.create_password_reset_otp(email)

    emailed = False
    if otp:
        try:
            emailed = await asyncio.to_thread(send_otp_email_sync, email, otp)
        except Exception:
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail="Failed to send OTP email. Please verify SMTP settings.",
            ) from None

    settings = get_settings()
    response: dict[str, object] = {
        "status": "ok",
        "message": "If an account is registered for this email, a 6-digit verification code has been sent.",
        "email_sent": emailed,
    }
    # Only expose dev preview when SMTP is unconfigured in development mode
    if otp and not emailed and settings.environment.lower() == "development":
        response["dev_otp_preview"] = otp
    return response


@router.post("/verify-otp")
@limiter.limit("5/minute")
async def verify_otp(request: Request, payload: VerifyOtpRequest) -> dict[str, str]:
    """Verify the 6-digit email OTP and issue a single-use password reset token."""
    email = _normalize_email(payload.email)
    store = await get_user_store()
    otp_id = await store.verify_password_reset_otp(email=email, otp=payload.otp)
    reset_token = create_signed_token(
        {"sub": email, "otp_id": otp_id, "scope": "password_reset"},
        ttl_minutes=10,
    )
    return {"status": "verified", "reset_token": reset_token}


@router.post("/reset-password")
@limiter.limit("5/minute")
async def reset_password(request: Request, payload: ResetPasswordRequest) -> dict[str, str]:
    """Reset account password using a verified single-use OTP reset token."""
    email = _normalize_email(payload.email)
    validate_strong_password(payload.new_password)

    claims = verify_signed_token(payload.reset_token)
    if claims.get("scope") != "password_reset" or claims.get("sub") != email:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid password reset token.",
        )

    otp_id = str(claims.get("otp_id", ""))
    store = await get_user_store()
    await store.complete_password_reset(email=email, otp_id=otp_id, new_password=payload.new_password)
    return {"status": "password_updated", "message": "Password reset successfully. Please log in."}


@router.get("/me")
async def get_me(user: AuthenticatedUser = Depends(get_current_user)) -> dict[str, object]:
    """Inspect current resolved user session."""
    if user.auth_mode == "guest":
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Not signed in.")
    return {
        "user_id": user.user_id,
        "email": user.email,
        "auth_mode": user.auth_mode,
    }
