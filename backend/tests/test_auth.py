"""Security tests for registration, registered-only login, lockout, rate limiting, and OTP reset."""

import pytest
from httpx import ASGITransport, AsyncClient

from app.main import create_app
from app.middleware.security import limiter
from app.services import storage as storage_module
from app.services import user_store as user_store_module


@pytest.fixture
async def auth_client(tmp_path, monkeypatch):
    db_file = str(tmp_path / "test_auth_veridex.db")
    monkeypatch.setenv("SQLITE_DB_PATH", db_file)
    monkeypatch.setenv("STORAGE_BACKEND", "sqlite")
    monkeypatch.setenv("ENVIRONMENT", "development")
    monkeypatch.setenv("AUTH_SECRET_KEY", "test_secret_key_for_hmac_tokens_1234567890")
    monkeypatch.setenv("SMTP_HOST", "")
    monkeypatch.setenv("SMTP_USER", "")
    monkeypatch.setenv("SMTP_PASSWORD", "")
    monkeypatch.setenv("GOOGLE_CLIENT_ID", "")
    monkeypatch.setenv("GOOGLE_CLIENT_SECRET", "")

    from app.config import get_settings

    get_settings.cache_clear()
    storage_module._storage_instance = None
    user_store_module._user_store_instance = None
    limiter.reset()

    app = create_app()
    async with app.router.lifespan_context(app):
        transport = ASGITransport(app=app)
        async with AsyncClient(transport=transport, base_url="http://test") as ac:
            yield ac

    storage_module._storage_instance = None
    user_store_module._user_store_instance = None
    get_settings.cache_clear()
    limiter.reset()


@pytest.mark.asyncio
async def test_unregistered_login_rejected_and_strong_password_enforced(auth_client: AsyncClient):
    # Unregistered account cannot sign in
    unreg = await auth_client.post(
        "/api/auth/login",
        json={"email": "unknown@veridex.app", "password": "Password123!"},
    )
    assert unreg.status_code == 401

    # Weak password rejected on registration
    weak = await auth_client.post(
        "/api/auth/register",
        json={
            "first_name": "Aarav",
            "last_name": "Sharma",
            "email": "aarav@veridex.app",
            "password": "password",
        },
    )
    assert weak.status_code == 422


@pytest.mark.asyncio
async def test_register_login_token_verification_and_otp_reset_flow(auth_client: AsyncClient):
    # Register valid user
    reg = await auth_client.post(
        "/api/auth/register",
        json={
            "first_name": "Aarav",
            "last_name": "Sharma",
            "email": "aarav@veridex.app",
            "password": "StrongPass1!",
        },
    )
    assert reg.status_code == 200
    token = reg.json()["access_token"]
    assert token.startswith("vx1.")

    # Verify token works on /api/auth/me and tampered token fails
    me = await auth_client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me.status_code == 200
    assert me.json()["email"] == "aarav@veridex.app"

    bad_me = await auth_client.get(
        "/api/auth/me", headers={"Authorization": f"Bearer {token}tampered"}
    )
    assert bad_me.status_code == 401

    # Forgot password -> OTP -> Verify -> Reset
    forgot = await auth_client.post(
        "/api/auth/forgot-password", json={"email": "aarav@veridex.app"}
    )
    assert forgot.status_code == 200
    otp = forgot.json()["dev_otp_preview"]
    assert len(otp) == 6

    wrong_otp = await auth_client.post(
        "/api/auth/verify-otp", json={"email": "aarav@veridex.app", "otp": "000000"}
    )
    assert wrong_otp.status_code == 400

    verified = await auth_client.post(
        "/api/auth/verify-otp", json={"email": "aarav@veridex.app", "otp": otp}
    )
    assert verified.status_code == 200
    reset_token = verified.json()["reset_token"]

    reset = await auth_client.post(
        "/api/auth/reset-password",
        json={
            "email": "aarav@veridex.app",
            "reset_token": reset_token,
            "new_password": "NewStrongPass2@",
        },
    )
    assert reset.status_code == 200

    # Reset token cannot be reused
    replay = await auth_client.post(
        "/api/auth/reset-password",
        json={
            "email": "aarav@veridex.app",
            "reset_token": reset_token,
            "new_password": "NewStrongPass3#",
        },
    )
    assert replay.status_code == 400

    # Login succeeds with new password
    login_ok = await auth_client.post(
        "/api/auth/login",
        json={"email": "aarav@veridex.app", "password": "NewStrongPass2@"},
    )
    assert login_ok.status_code == 200


@pytest.mark.asyncio
async def test_login_rate_limiter_blocks_brute_force_flood(auth_client: AsyncClient):
    await auth_client.post(
        "/api/auth/register",
        json={
            "first_name": "Priya",
            "last_name": "Nair",
            "email": "priya@veridex.app",
            "password": "StrongPass1!",
        },
    )

    statuses: list[int] = []
    for _ in range(6):
        res = await auth_client.post(
            "/api/auth/login",
            json={"email": "priya@veridex.app", "password": "WrongPassword9!"},
        )
        statuses.append(res.status_code)

    # First 5 attempts get 401/423; 6th within a minute is blocked by slowapi rate limiter (429)
    assert statuses[4] == 423
    assert statuses[5] == 429


@pytest.mark.asyncio
async def test_google_oauth_url_and_csrf_state_verification(auth_client: AsyncClient, monkeypatch):
    # Without Google creds configured -> 503
    missing = await auth_client.get("/api/auth/google/url")
    assert missing.status_code == 503

    monkeypatch.setenv("GOOGLE_CLIENT_ID", "test-client-id.apps.googleusercontent.com")
    monkeypatch.setenv("GOOGLE_CLIENT_SECRET", "test-client-secret")
    from app.config import get_settings

    get_settings.cache_clear()
    res = await auth_client.get("/api/auth/google/url")
    assert res.status_code == 200
    auth_url = res.json()["auth_url"]
    assert "accounts.google.com/o/oauth2/v2/auth" in auth_url
    assert "test-client-id.apps.googleusercontent.com" in auth_url

    # Tampered CSRF state in callback must return 401
    bad_cb = await auth_client.get("/api/auth/google/callback?code=abc&state=tampered")
    assert bad_cb.status_code == 401
