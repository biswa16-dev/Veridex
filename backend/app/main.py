"""FastAPI application entrypoint serving REST APIs and built React SPA."""

from contextlib import asynccontextmanager
from pathlib import Path

import httpx
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.middleware.trustedhost import TrustedHostMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded

from app.config import get_settings
from app.middleware.security import (
    ReverseProxyFirewallMiddleware,
    SecurityHeadersMiddleware,
    limiter,
)
from app.routers import analyses, auth, health
from app.services.storage import get_storage
from app.services.user_store import get_user_store


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Initialize shared HTTP client pool, user store, and storage backend on startup."""
    await get_storage()
    await get_user_store()
    app.state.http_client = httpx.AsyncClient(timeout=15.0)
    try:
        yield
    finally:
        await app.state.http_client.aclose()


def create_app() -> FastAPI:
    """Build and configure the FastAPI application."""
    settings = get_settings()
    app = FastAPI(
        title="Veridex API",
        version=settings.app_version,
        description="AI-Powered Intelligence & Evidence-Verified Action Platform",
        lifespan=lifespan,
    )

    app.state.limiter = limiter
    app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

    app.add_middleware(GZipMiddleware, minimum_size=1024)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_origin_regex=settings.cors_origin_regex or None,
        allow_credentials=True,
        allow_methods=["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
        allow_headers=["Authorization", "Content-Type", "X-Guest-Id"],
    )
    app.add_middleware(ReverseProxyFirewallMiddleware)
    app.add_middleware(SecurityHeadersMiddleware)
    app.add_middleware(TrustedHostMiddleware, allowed_hosts=settings.allowed_hosts_list)

    app.include_router(health.router)
    app.include_router(auth.router)
    app.include_router(analyses.router)

    # Serve compiled React/Vite frontend when deployed as single Cloud Run container
    static_dir = Path(__file__).resolve().parent.parent / "static"
    if not static_dir.exists():
        static_dir = Path(__file__).resolve().parent.parent.parent / "frontend" / "dist"

    if static_dir.exists() and (static_dir / "index.html").exists():
        assets_dir = static_dir / "assets"
        if assets_dir.exists():
            app.mount("/assets", StaticFiles(directory=str(assets_dir)), name="assets")

        @app.get("/{full_path:path}", include_in_schema=False)
        async def serve_spa(full_path: str):
            if full_path == "api" or full_path.startswith("api/"):
                raise HTTPException(status_code=404, detail="API endpoint not found.")
            candidate = (static_dir / full_path).resolve()
            if full_path and candidate.is_file() and candidate.is_relative_to(static_dir.resolve()):
                return FileResponse(str(candidate))
            return FileResponse(str(static_dir / "index.html"))
    else:
        @app.get("/", include_in_schema=False)
        async def api_root():
            return {
                "service": settings.app_name,
                "version": settings.app_version,
                "status": "ok",
                "health": "/api/health",
                "docs": "/docs",
            }

    return app


app = create_app()
