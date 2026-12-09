"""Health check router for Cloud Run readiness and liveness probes."""

from fastapi import APIRouter

from app.config import get_settings
from app.services.storage import get_storage

router = APIRouter(prefix="/api", tags=["health"])


@router.get("/health")
async def health_check() -> dict[str, object]:
    """Return service health and non-sensitive runtime capabilities."""
    settings = get_settings()
    storage = await get_storage()
    gemini_ready = bool(
        settings.gemini_api_key and settings.gemini_api_key != "your_gemini_api_key_here"
    )
    return {
        "status": "ok",
        "service": settings.app_name,
        "version": settings.app_version,
        "gemini_configured": gemini_ready,
        "model": settings.gemini_model,
        "search_grounding_enabled": settings.enable_search_grounding,
        "storage_backend": storage.mode_name,
        "security_proxies": {
            "reverse_proxy_firewall": True,
            "forward_proxy_egress_guard": True,
            "upstream_forward_proxy": bool(settings.outbound_proxy_url),
        },
    }
