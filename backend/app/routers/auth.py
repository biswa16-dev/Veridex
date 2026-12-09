"""Rate-limited authentication router: register, login, and OTP password reset."""

import asyncio
import re
from urllib.parse import urlencode

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from fastapi.responses import RedirectResponse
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


def _frontend_redirect_base() -> str:
    return get_settings().frontend_url.strip().rstrip("/")


def _resolve_google_redirect_uri(request: Request) -> str:
    settings = get_settings()
    if settings.google_redirect_uri.strip():
        return settings.google_redirect_uri.strip()
    proto = request.headers.get("x-forwarded-proto", request.url.scheme)
    host = request.headers.get("host", request.url.netloc)
    return f"{proto}://{host}/api/auth/google/callback"


@router.get("/google/url")
@limiter.limit("10/minute")
async def get_google_oauth_url(request: Request) -> dict[str, str]:
    """Generate a CSRF-protected Google OAuth 2.0 authorization URL."""
    settings = get_settings()
    if not settings.google_client_id or not settings.google_client_secret:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Google OAuth is not configured on the server yet. Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in .env.",
        )

    redirect_uri = _resolve_google_redirect_uri(request)
    state_token = create_signed_token({"scope": "oauth_state"}, ttl_minutes=10)
    params = urlencode(
        {
            "client_id": settings.google_client_id,
            "redirect_uri": redirect_uri,
            "response_type": "code",
            "scope": "openid email profile",
            "state": state_token,
            "access_type": "online",
            "prompt": "select_account",
        }
    )
    return {"auth_url": f"https://accounts.google.com/o/oauth2/v2/auth?{params}"}


@router.get("/google/callback", include_in_schema=False)
@limiter.limit("10/minute")
async def google_oauth_callback(
    request: Request,
    code: str | None = Query(default=None),
    state: str | None = Query(default=None),
    error: str | None = Query(default=None),
) -> RedirectResponse:
    """Handle Google OAuth 2.0 callback, verify CSRF state, and issue a Veridex token."""
    frontend_base = _frontend_redirect_base()
    if error or not code or not state:
        msg = urlencode({"oauth_error": error or "Google authentication was cancelled."})
        return RedirectResponse(url=f"{frontend_base}/#{msg}", status_code=302)

    claims = verify_signed_token(state)
    if claims.get("scope") != "oauth_state":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid OAuth CSRF state.",
        )

    settings = get_settings()
    if not settings.google_client_id or not settings.google_client_secret:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Google OAuth is not configured.",
        )

    redirect_uri = _resolve_google_redirect_uri(request)
    http_client = request.app.state.http_client

    token_resp = await http_client.post(
        "https://oauth2.googleapis.com/token",
        data={
            "code": code,
            "client_id": settings.google_client_id,
            "client_secret": settings.google_client_secret,
            "redirect_uri": redirect_uri,
            "grant_type": "authorization_code",
        },
        timeout=10.0,
    )
    if token_resp.status_code != 200:
        msg = urlencode({"oauth_error": "Failed to exchange Google authorization code."})
        return RedirectResponse(url=f"{frontend_base}/#{msg}", status_code=302)

    access_token = token_resp.json().get("access_token")
    if not access_token:
        msg = urlencode({"oauth_error": "Missing Google access token."})
        return RedirectResponse(url=f"{frontend_base}/#{msg}", status_code=302)

    userinfo_resp = await http_client.get(
        "https://openidconnect.googleapis.com/v1/userinfo",
        headers={"Authorization": f"Bearer {access_token}"},
        timeout=10.0,
    )
    if userinfo_resp.status_code != 200:
        msg = urlencode({"oauth_error": "Could not retrieve Google account profile."})
        return RedirectResponse(url=f"{frontend_base}/#{msg}", status_code=302)

    info = userinfo_resp.json()
    if not info.get("email") or not info.get("email_verified"):
        msg = urlencode({"oauth_error": "Google account email must be verified."})
        return RedirectResponse(url=f"{frontend_base}/#{msg}", status_code=302)

    store = await get_user_store()
    user = await store.upsert_google_user(
        email=str(info["email"]),
        first_name=str(info.get("given_name") or info.get("name") or ""),
        last_name=str(info.get("family_name") or ""),
    )
    display_name = f"{user.first_name} {user.last_name}".strip()
    vx_token = create_signed_token(
        {"sub": user.user_id, "email": user.email, "name": display_name, "scope": "session"},
        ttl_minutes=1440,
    )
    fragment = urlencode({"oauth_token": vx_token, "oauth_name": display_name})
    return RedirectResponse(url=f"{frontend_base}/#{fragment}", status_code=302)
