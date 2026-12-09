"""Unit tests for security controls, SSRF protection, and verification guardrails."""

from types import SimpleNamespace
from unittest.mock import AsyncMock, MagicMock

import pytest
from fastapi import HTTPException
from httpx import ASGITransport, AsyncClient

from app.main import create_app
from app.middleware.security import (
    get_real_client_ip,
    sanitize_untrusted_text,
    validate_public_http_url,
    validate_upload,
)
from app.schemas import ChecklistItem, FormFieldItem, StructuredForm
from app.services.forward_proxy import forward_proxy_get
from app.services.gemini_pipeline import _apply_safety_guardrails, _verify_single_claim


def test_sanitize_untrusted_text_strips_control_chars():
    cleaned = sanitize_untrusted_text("  Flooding\x00 reported near bridge\x07 today.  ")
    assert cleaned == "Flooding reported near bridge today."


def test_sanitize_untrusted_text_rejects_short_input():
    with pytest.raises(HTTPException) as exc:
        sanitize_untrusted_text("short")
    assert exc.value.status_code == 422


@pytest.mark.parametrize(
    "bad_url",
    [
        "ftp://example.com/file",
        "http://localhost:8080/secret",
        "http://127.0.0.1/admin",
        "http://169.254.169.254/latest/meta-data",
        "http://10.0.0.5/internal",
        "http://printer.local/status",
    ],
)
def test_ssrf_blocks_private_and_invalid_urls(bad_url: str):
    with pytest.raises(HTTPException) as exc:
        validate_public_http_url(bad_url)
    assert exc.value.status_code == 422


def test_validate_upload_allows_valid_image_and_blocks_executables():
    assert validate_upload("image/png; charset=binary", 1024, 5_000_000, "image") == "image/png"
    with pytest.raises(HTTPException) as bad_mime:
        validate_upload("application/x-msdownload", 1024, 5_000_000, "image")
    assert bad_mime.value.status_code == 415

    with pytest.raises(HTTPException) as too_big:
        validate_upload("image/jpeg", 10_000_000, 5_000_000, "image")
    assert too_big.value.status_code == 413


@pytest.mark.asyncio
async def test_verify_claim_never_fabricates_citations_when_grounding_disabled():
    dummy_client = MagicMock()
    claim = await _verify_single_claim(
        dummy_client, "gemini-2.5-flash", "Bridge B4 is closed.", use_grounding=False
    )
    assert claim.status == "unverified"
    assert claim.confidence == "insufficient"
    assert claim.evidence == []


@pytest.mark.asyncio
async def test_verify_claim_forces_unverified_when_no_grounding_sources_returned():
    mock_client = MagicMock()
    mock_client.aio.models.generate_content = AsyncMock(
        return_value=SimpleNamespace(text="No sources found", candidates=[])
    )
    claim = await _verify_single_claim(
        mock_client, "gemini-2.5-flash", "Unreported local rumor.", use_grounding=True
    )
    assert claim.status == "unverified"
    assert claim.evidence == []


def test_safety_guardrails_escalate_life_safety_emergencies():
    alerts, checklist, form = _apply_safety_guardrails(
        "Two people are trapped in a flash flood near Sector 9.",
        alerts=[],
        checklist=[
            ChecklistItem(
                id="", task="Confirm exact coordinates", priority="high", reason="Dispatch"
            )
        ],
        form=StructuredForm(
            form_title="Incident Form",
            fields=[FormFieldItem(id="", label="Area", value="Sector 9")],
        ),
    )
    assert len(alerts) == 1
    assert alerts[0].level == "critical"
    assert alerts[0].emergency_escalation is True
    assert checklist[0].human_review_required is True
    assert form.fields[0].requires_user_confirmation is True
    assert form.fields[0].verified is False


@pytest.mark.asyncio
async def test_forward_proxy_blocks_redirect_ssrf_to_metadata(monkeypatch):
    """Redirect from public domain to cloud metadata IP must be blocked by forward proxy."""
    monkeypatch.setattr(
        "app.middleware.security.socket.getaddrinfo",
        lambda host, *_args, **_kwargs: (
            [(2, 1, 6, "", ("93.184.216.34", 0))]
            if host == "public.example.com"
            else [(2, 1, 6, "", ("169.254.169.254", 0))]
        ),
    )

    class _FakeStreamContext:
        def __init__(self):
            self.status_code = 302
            self.headers = MagicMock()
            self.headers.get = lambda k, d=None: (
                "http://169.254.169.254/latest/meta-data" if k.lower() == "location" else d
            )
            self.encoding = "utf-8"
            self.url = "https://public.example.com/start"

        async def __aenter__(self):
            return self

        async def __aexit__(self, *_args):
            return False

        async def aiter_bytes(self):
            if False:
                yield b""

    fake_client = MagicMock()
    fake_client.stream = MagicMock(return_value=_FakeStreamContext())

    with pytest.raises(HTTPException) as exc:
        await forward_proxy_get("https://public.example.com/start", client=fake_client)
    assert exc.value.status_code == 422


@pytest.mark.asyncio
async def test_forward_proxy_blocks_non_standard_port_and_credentials(monkeypatch):
    monkeypatch.setattr(
        "app.middleware.security.socket.getaddrinfo",
        lambda *_args, **_kwargs: [(2, 1, 6, "", ("93.184.216.34", 0))],
    )
    with pytest.raises(HTTPException) as bad_port:
        await forward_proxy_get("http://public.example.com:6379/")
    assert bad_port.value.status_code == 422

    with pytest.raises(HTTPException) as bad_creds:
        await forward_proxy_get("https://admin:secret@public.example.com/report")
    assert bad_creds.value.status_code == 422


@pytest.mark.asyncio
async def test_reverse_proxy_firewall_blocks_probes_httpoxy_and_csrf(tmp_path, monkeypatch):
    monkeypatch.setenv("SQLITE_DB_PATH", str(tmp_path / "sec_waf.db"))
    monkeypatch.setenv("STORAGE_BACKEND", "sqlite")
    from app.config import get_settings

    get_settings.cache_clear()
    app = create_app()
    async with app.router.lifespan_context(app):
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
            # 1. Path probe blocked with 403 and security headers attached
            probe = await ac.get("/.env")
            assert probe.status_code == 403
            assert probe.headers["x-content-type-options"] == "nosniff"
            assert probe.headers["x-frame-options"] == "DENY"
            assert probe.headers["cross-origin-resource-policy"] == "same-origin"

            # 2. HTTPoxy Proxy header blocked with 403
            httpoxy = await ac.get("/api/health", headers={"Proxy": "http://evil.example:8888"})
            assert httpoxy.status_code == 403

            # 3. Cross-origin CSRF POST blocked with 403
            csrf = await ac.post(
                "/api/analyze",
                headers={"Origin": "https://attacker.example", "X-Guest-Id": "guest_sec1"},
                json={"input_type": "text", "content": "Valid test message for analysis."},
            )
            assert csrf.status_code == 403

            # 4. Health reports active forward + reverse proxy security layers and no-store cache
            health = await ac.get("/api/health")
            assert health.status_code == 200
            assert "no-store" in health.headers["cache-control"]
            assert health.headers["cross-origin-resource-policy"] == "cross-origin"
            assert health.headers["x-proxy-layer"] == "Veridex-Reverse-Gateway"
            assert health.json()["security_proxies"]["reverse_proxy_firewall"] is True
            assert health.json()["security_proxies"]["forward_proxy_egress_guard"] is True
    get_settings.cache_clear()


def test_real_client_ip_ignores_spoofed_xff_from_untrusted_peer():
    fake_req = SimpleNamespace(
        client=SimpleNamespace(host="203.0.113.99"),
        headers={"x-forwarded-for": "8.8.8.8"},
    )
    assert get_real_client_ip(fake_req) == "203.0.113.99"

    trusted_req = SimpleNamespace(
        client=SimpleNamespace(host="127.0.0.1"),
        headers={"x-forwarded-for": "198.51.100.42, 127.0.0.1"},
    )
    assert get_real_client_ip(trusted_req) == "198.51.100.42"

