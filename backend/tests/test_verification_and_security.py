"""Unit tests for security controls, SSRF protection, and verification guardrails."""

from types import SimpleNamespace
from unittest.mock import AsyncMock, MagicMock

import pytest
from fastapi import HTTPException

from app.middleware.security import (
    sanitize_untrusted_text,
    validate_public_http_url,
    validate_upload,
)
from app.schemas import ChecklistItem, FormFieldItem, StructuredForm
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
