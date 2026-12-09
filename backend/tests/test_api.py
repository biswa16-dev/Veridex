"""End-to-end API tests covering health, analysis, ownership isolation, checklists, and errors."""

from datetime import UTC, datetime
from unittest.mock import AsyncMock, patch

import pytest
from httpx import ASGITransport, AsyncClient

from app.main import create_app
from app.schemas import (
    AlertItem,
    AnalysisReport,
    ChecklistItem,
    ClaimItem,
    FormFieldItem,
    PipelineStage,
    RiskItem,
    StructuredForm,
)
from app.services import storage as storage_module


@pytest.fixture
async def client(tmp_path, monkeypatch):
    db_file = str(tmp_path / "test_veridex.db")
    monkeypatch.setenv("SQLITE_DB_PATH", db_file)
    monkeypatch.setenv("STORAGE_BACKEND", "sqlite")
    monkeypatch.setenv("GEMINI_API_KEY", "")

    from app.config import get_settings

    get_settings.cache_clear()
    storage_module._storage_instance = None

    app = create_app()
    async with app.router.lifespan_context(app):
        transport = ASGITransport(app=app)
        async with AsyncClient(transport=transport, base_url="http://test") as ac:
            yield ac

    storage_module._storage_instance = None
    get_settings.cache_clear()


def _fake_report(user_id: str, analysis_id: str = "anl_test123") -> AnalysisReport:
    now = datetime.now(UTC).isoformat()
    return AnalysisReport(
        analysis_id=analysis_id,
        user_id=user_id,
        title="Sector 4 Flooding Disruption",
        status="completed",
        input_type="text",
        input_preview="Heavy rainfall flooded Sector 4 roads.",
        summary="Heavy rainfall caused localized flooding and supply disruption.",
        category="emergency",
        keywords=["flooding", "sector 4", "supplies"],
        claims=[
            ClaimItem(
                id="clm_1",
                claim="Roads in Sector 4 are flooded.",
                status="unverified",
                confidence="insufficient",
                evidence=[],
                explanation="No external confirmation retrieved.",
            )
        ],
        risks=[
            RiskItem(
                description="Delayed emergency access",
                severity="high",
                reason="Flooded arterial roads",
                evidence_status="user_reported",
                recommended_response="Confirm passable routes with local authorities.",
            )
        ],
        missing_information=["Exact street names", "Number of affected households"],
        action_checklist=[
            ChecklistItem(
                id="chk_1",
                task="Confirm exact street location with reporter",
                priority="high",
                reason="Missing street-level address",
                completed=False,
                human_review_required=True,
            )
        ],
        alerts=[
            AlertItem(
                level="caution",
                title="Flooding Disruption",
                message="Verify municipal flood advisories.",
                emergency_escalation=False,
            )
        ],
        structured_form=StructuredForm(
            form_title="Incident Intake Form",
            fields=[
                FormFieldItem(
                    id="fld_1",
                    label="Location",
                    value="Sector 4",
                    verified=False,
                    requires_user_confirmation=True,
                )
            ],
        ),
        pipeline_stages=[PipelineStage(stage="raw_input", label="Raw Input", status="completed")],
        created_at=now,
        updated_at=now,
    )


@pytest.mark.asyncio
async def test_health_and_security_headers(client: AsyncClient):
    res = await client.get("/api/health")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "ok"
    assert body["service"] == "Veridex"
    assert res.headers["x-content-type-options"] == "nosniff"
    assert res.headers["x-frame-options"] == "DENY"
    assert "blob:" in res.headers["content-security-policy"]


@pytest.mark.asyncio
async def test_analyze_missing_api_key_returns_503(client: AsyncClient):
    res = await client.post(
        "/api/analyze",
        headers={"X-Guest-Id": "user_alpha1"},
        json={"input_type": "text", "content": "Heavy rainfall flooded roads across Sector 4."},
    )
    assert res.status_code == 503


@pytest.mark.asyncio
async def test_full_analysis_lifecycle_and_ownership_isolation(client: AsyncClient):
    mock_report = _fake_report("guest_user_alpha1")
    with patch(
        "app.routers.analyses.run_analysis_pipeline",
        new=AsyncMock(return_value=mock_report),
    ):
        create_res = await client.post(
            "/api/analyze",
            headers={"X-Guest-Id": "user_alpha1"},
            json={
                "input_type": "text",
                "content": "Heavy rainfall has affected Sector 4 and disrupted essential supplies.",
            },
        )
    assert create_res.status_code == 200
    created = create_res.json()
    assert created["analysis_id"] == "anl_test123"

    # Owner can view overview & history
    overview = (await client.get("/api/overview", headers={"X-Guest-Id": "user_alpha1"})).json()
    assert overview["total_analyses"] == 1
    assert overview["pending_actions"] == 1

    # Different user is blocked (403 Forbidden)
    forbidden = await client.get("/api/analyses/anl_test123", headers={"X-Guest-Id": "user_bravo2"})
    assert forbidden.status_code == 403

    # Toggle checklist item
    patch_res = await client.patch(
        "/api/actions/chk_1",
        headers={"X-Guest-Id": "user_alpha1"},
        json={"analysis_id": "anl_test123", "completed": True},
    )
    assert patch_res.status_code == 200
    assert patch_res.json()["action_checklist"][0]["completed"] is True

    # Save report
    save_res = await client.post(
        "/api/analyses/anl_test123/save?saved=true",
        headers={"X-Guest-Id": "user_alpha1"},
    )
    assert save_res.status_code == 200
    assert save_res.json()["is_saved"] is True

    # Update structured form field
    form_res = await client.patch(
        "/api/analyses/anl_test123/form",
        headers={"X-Guest-Id": "user_alpha1"},
        json={
            "fields": [
                {
                    "id": "fld_1",
                    "label": "Location",
                    "value": "Sector 4, Block B",
                    "verified": True,
                    "requires_user_confirmation": False,
                }
            ]
        },
    )
    assert form_res.status_code == 200
    assert form_res.json()["structured_form"]["fields"][0]["value"] == "Sector 4, Block B"

    # Delete report
    del_res = await client.delete(
        "/api/analyses/anl_test123", headers={"X-Guest-Id": "user_alpha1"}
    )
    assert del_res.status_code == 200
    missing = await client.get("/api/analyses/anl_test123", headers={"X-Guest-Id": "user_alpha1"})
    assert missing.status_code == 404
