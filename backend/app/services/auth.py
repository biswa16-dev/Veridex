"""Authentication & user identity resolution (Firebase Auth + Guest Session mode)."""

import json
import logging
import re
from dataclasses import dataclass

import firebase_admin
from fastapi import Header, HTTPException, status
from firebase_admin import auth as firebase_auth
from firebase_admin import credentials

from app.config import get_settings

logger = logging.getLogger(__name__)

GUEST_ID_RE = re.compile(r"^[a-zA-Z0-9_-]{6,64}$")
_firebase_initialized = False


@dataclass(frozen=True)
class AuthenticatedUser:
    """Resolved user context for ownership checks."""

    user_id: str
    email: str | None
    auth_mode: str  # "firebase" or "guest"


def init_firebase_if_configured() -> bool:
    """Initialize Firebase Admin SDK only when credentials are configured."""
    global _firebase_initialized
    if _firebase_initialized:
        return True

    settings = get_settings()
    if not settings.firebase_project_id and not settings.firebase_credentials_json:
        return False

    try:
        if not firebase_admin._apps:
            if settings.firebase_credentials_json.strip().startswith("{"):
                cred_dict = json.loads(settings.firebase_credentials_json)
                cred = credentials.Certificate(cred_dict)
                firebase_admin.initialize_app(cred)
            elif settings.firebase_credentials_json:
                cred = credentials.Certificate(settings.firebase_credentials_json)
                firebase_admin.initialize_app(cred)
            else:
                firebase_admin.initialize_app(options={"projectId": settings.firebase_project_id})
        _firebase_initialized = True
        return True
    except Exception as exc:  # pragma: no cover - depends on external creds
        logger.warning("Firebase Admin initialization skipped: %s", exc)
        return False


async def get_current_user(
    authorization: str | None = Header(default=None),
    x_guest_id: str | None = Header(default=None),
) -> AuthenticatedUser:
    """Resolve user from Firebase Bearer token or validated Guest session ID."""
    if authorization and authorization.startswith("Bearer "):
        token = authorization.removeprefix("Bearer ").strip()
        if token.startswith("vx1."):
            from app.services.auth_security import verify_signed_token
            from app.services.user_store import get_user_store

            claims = verify_signed_token(token)
            if claims.get("scope") != "session":
                raise HTTPException(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    detail="Invalid session token scope.",
                )
            store = await get_user_store()
            reg_user = await store.get_user_by_id(str(claims.get("sub", "")))
            if not reg_user:
                raise HTTPException(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    detail="Account not found.",
                )
            return AuthenticatedUser(
                user_id=reg_user.user_id,
                email=reg_user.email,
                auth_mode="veridex",
            )
        if init_firebase_if_configured():
            try:
                decoded = firebase_auth.verify_id_token(token)
                return AuthenticatedUser(
                    user_id=str(decoded["uid"]),
                    email=decoded.get("email"),
                    auth_mode="firebase",
                )
            except Exception as exc:
                raise HTTPException(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    detail="Invalid or expired authentication token.",
                ) from exc
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Firebase authentication is not configured on this server.",
        )

    if x_guest_id:
        if not GUEST_ID_RE.match(x_guest_id):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid guest session identifier.",
            )
        return AuthenticatedUser(
            user_id=f"guest_{x_guest_id}",
            email=None,
            auth_mode="guest",
        )

    return AuthenticatedUser(
        user_id="guest_default",
        email=None,
        auth_mode="guest",
    )
