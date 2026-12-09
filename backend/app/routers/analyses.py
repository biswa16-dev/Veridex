"""REST API endpoints for analysis execution, verification, history, and checklists."""

import hashlib
import uuid
from datetime import UTC, datetime

from fastapi import (
    APIRouter,
    Depends,
    File,
    Form,
    HTTPException,
    Query,
    Request,
    UploadFile,
    status,
)

from app.config import get_settings
from app.middleware.security import (
    limiter,
    sanitize_untrusted_text,
    validate_upload,
)
from app.schemas import (
    AnalysisReport,
    AnalysisSummaryItem,
    AnalyzeTextRequest,
    OverviewStats,
    UpdateChecklistRequest,
    UpdateFormRequest,
)
from app.services.auth import AuthenticatedUser, get_current_user
from app.services.gemini_pipeline import run_analysis_pipeline
from app.services.storage import TTLCache, get_storage
from app.services.url_fetcher import fetch_readable_url

router = APIRouter(prefix="/api", tags=["analyses"])

_cache = TTLCache(ttl_seconds=get_settings().cache_ttl_seconds)


@router.get("/overview", response_model=OverviewStats)
async def get_overview(
    user: AuthenticatedUser = Depends(get_current_user),
) -> OverviewStats:
    """Return real database statistics for the authenticated or guest user."""
    storage = await get_storage()
    return await storage.get_overview(user.user_id)


@router.post("/analyze", response_model=AnalysisReport)
@limiter.limit(f"{get_settings().rate_limit_per_minute}/minute")
async def analyze_text_or_url(
    request: Request,
    payload: AnalyzeTextRequest,
    user: AuthenticatedUser = Depends(get_current_user),
) -> AnalysisReport:
    """Process unstructured text or public webpage URL through Gemini + Verification Engine."""
    storage = await get_storage()
    source_url: str | None = None

    if payload.input_type == "url":
        http_client = request.app.state.http_client
        source_url, extracted_text = await fetch_readable_url(payload.content, http_client)
        cleaned_text = sanitize_untrusted_text(extracted_text)
    else:
        cleaned_text = sanitize_untrusted_text(payload.content)

    cache_key = hashlib.sha256(
        f"{user.user_id}:{payload.input_type}:{payload.use_grounding}:{cleaned_text}".encode()
    ).hexdigest()
    cached = _cache.get(cache_key)
    if cached:
        cloned = cached.model_copy(
            update={
                "analysis_id": f"anl_{uuid.uuid4().hex[:12]}",
                "created_at": datetime.now(UTC).isoformat(),
                "updated_at": datetime.now(UTC).isoformat(),
                "is_saved": False,
            }
        )
        await storage.save_analysis(cloned)
        return cloned

    report = await run_analysis_pipeline(
        user_id=user.user_id,
        input_type=payload.input_type,
        text_content=cleaned_text,
        source_url=source_url,
        use_grounding=payload.use_grounding,
        context_hint=payload.context_hint,
    )
    await storage.save_analysis(report)
    _cache.set(cache_key, report)
    return report


@router.post("/analyze/multimodal", response_model=AnalysisReport)
@limiter.limit(f"{get_settings().rate_limit_per_minute}/minute")
async def analyze_multimodal(
    request: Request,
    input_type: str = Form(...),
    file: UploadFile = File(...),
    notes: str = Form(default=""),
    use_grounding: bool = Form(default=True),
    user: AuthenticatedUser = Depends(get_current_user),
) -> AnalysisReport:
    """Process uploaded image or voice recording with optional user notes."""
    if input_type not in {"image", "voice"}:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Multimodal endpoint supports 'image' or 'voice' input_type.",
        )

    settings = get_settings()
    raw_bytes = await file.read()
    mime = validate_upload(
        file.content_type,
        len(raw_bytes),
        settings.max_upload_bytes,
        input_type,
    )
    cleaned_notes = notes.strip()[:5000]

    report = await run_analysis_pipeline(
        user_id=user.user_id,
        input_type=input_type,  # type: ignore[arg-type]
        text_content=cleaned_notes,
        media_bytes=raw_bytes,
        media_mime=mime,
        use_grounding=use_grounding,
    )
    storage = await get_storage()
    await storage.save_analysis(report)
    return report


@router.get("/analyses", response_model=list[AnalysisSummaryItem])
async def list_analyses(
    search: str = Query(default="", max_length=120),
    category: str = Query(default="", max_length=60),
    saved_only: bool = Query(default=False),
    sort: str = Query(default="desc", pattern="^(asc|desc)$"),
    user: AuthenticatedUser = Depends(get_current_user),
) -> list[AnalysisSummaryItem]:
    """List analyses owned by the current user with search, filter, and date sorting."""
    storage = await get_storage()
    return await storage.list_analyses(
        user_id=user.user_id,
        search=search,
        category=category,
        saved_only=saved_only,
        sort_order=sort,
    )


@router.get("/analyses/{analysis_id}", response_model=AnalysisReport)
async def get_analysis(
    analysis_id: str,
    user: AuthenticatedUser = Depends(get_current_user),
) -> AnalysisReport:
    """Retrieve a single analysis report owned by the current user."""
    storage = await get_storage()
    return await storage.get_analysis(analysis_id, user.user_id)


@router.delete("/analyses/{analysis_id}")
async def delete_analysis(
    analysis_id: str,
    user: AuthenticatedUser = Depends(get_current_user),
) -> dict[str, str]:
    """Delete an analysis owned by the current user."""
    storage = await get_storage()
    await storage.delete_analysis(analysis_id, user.user_id)
    return {"status": "deleted", "analysis_id": analysis_id}


@router.post("/analyses/{analysis_id}/save", response_model=AnalysisReport)
async def save_analysis_report(
    analysis_id: str,
    saved: bool = Query(default=True),
    user: AuthenticatedUser = Depends(get_current_user),
) -> AnalysisReport:
    """Bookmark or unbookmark an analysis report."""
    storage = await get_storage()
    return await storage.toggle_save_report(analysis_id, user.user_id, saved)


@router.patch("/actions/{action_id}", response_model=AnalysisReport)
async def update_checklist_action(
    action_id: str,
    payload: UpdateChecklistRequest,
    user: AuthenticatedUser = Depends(get_current_user),
) -> AnalysisReport:
    """Toggle completion status for a checklist item."""
    storage = await get_storage()
    return await storage.update_checklist_item(
        payload.analysis_id, action_id, user.user_id, payload.completed
    )


@router.patch("/analyses/{analysis_id}/form", response_model=AnalysisReport)
async def update_structured_form(
    analysis_id: str,
    payload: UpdateFormRequest,
    user: AuthenticatedUser = Depends(get_current_user),
) -> AnalysisReport:
    """Persist user edits and confirmation flags on a generated structured form."""
    storage = await get_storage()
    return await storage.update_form_fields(
        analysis_id, user.user_id, [f.model_dump() for f in payload.fields]
    )
