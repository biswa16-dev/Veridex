"""Application configuration using Pydantic BaseSettings."""

import os
import secrets
from functools import lru_cache

from pydantic import model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Runtime settings loaded strictly from environment variables."""

    app_name: str = "Veridex"
    app_version: str = "1.0.0"
    environment: str = "development"
    port: int = 8080

    # Google Gemini
    gemini_api_key: str = ""
    gemini_model: str = "gemini-3.5-flash"
    enable_search_grounding: bool = True

    # Storage & Firebase
    storage_backend: str = "sqlite"  # "sqlite" or "firestore"
    sqlite_db_path: str = "./veridex.db"
    firebase_project_id: str = ""
    firebase_credentials_json: str = ""

    # Security & Efficiency
    auth_secret_key: str = secrets.token_hex(32)
    frontend_url: str = ""
    allowed_origins: str = "http://localhost:5173,http://localhost:8080"
    cors_origin_regex: str = ""
    allowed_hosts: str = "*"
    trust_proxy_headers: bool = True
    trusted_proxy_ips: str = "127.0.0.1,::1,10.0.0.0/8,172.16.0.0/12,192.168.0.0/16,100.64.0.0/10"
    outbound_proxy_url: str = ""
    blocked_egress_domains: str = "metadata.google.internal,metadata,169.254.169.254"
    max_json_body_bytes: int = 1_048_576
    rate_limit_per_minute: int = 30
    max_upload_mb: int = 8
    cache_ttl_seconds: int = 300

    # Optional SMTP for Password Reset OTP Emails
    smtp_host: str = ""
    smtp_port: int = 587
    smtp_user: str = ""
    smtp_password: str = ""
    smtp_from: str = ""

    # Optional Direct Google OAuth 2.0
    google_client_id: str = ""
    google_client_secret: str = ""
    google_redirect_uri: str = ""

    model_config = SettingsConfigDict(
        env_file=(".env", "../.env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @model_validator(mode="after")
    def _configure_serverless_storage(self) -> "Settings":
        """Use writable /tmp storage path when running inside Vercel Serverless."""
        if os.environ.get("VERCEL") and self.sqlite_db_path == "./veridex.db":
            self.sqlite_db_path = "/tmp/veridex.db"
        return self

    @property
    def cors_origins(self) -> list[str]:
        """Parse comma-separated CORS origins."""
        return [o.strip() for o in self.allowed_origins.split(",") if o.strip()]

    @property
    def allowed_hosts_list(self) -> list[str]:
        """Parse comma-separated allowed Host headers for TrustedHostMiddleware."""
        hosts = [h.strip() for h in self.allowed_hosts.split(",") if h.strip()]
        return hosts or ["*"]

    @property
    def max_upload_bytes(self) -> int:
        """Maximum upload payload size in bytes."""
        return self.max_upload_mb * 1024 * 1024


@lru_cache
def get_settings() -> Settings:
    """Return cached settings singleton."""
    return Settings()
