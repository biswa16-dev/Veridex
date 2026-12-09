"""Reverse-proxy WAF, real-IP extraction, security headers, rate limiting, sanitization, and SSRF protection."""

import ipaddress
import re
import socket
from functools import lru_cache
from urllib.parse import unquote, urlparse

from fastapi import HTTPException, Request, status
from fastapi.responses import JSONResponse
from slowapi import Limiter
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.responses import Response

from app.config import get_settings

CONTROL_CHARS_RE = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]")

ALLOWED_IMAGE_MIMES = {"image/jpeg", "image/png", "image/webp"}
ALLOWED_AUDIO_MIMES = {
    "audio/webm",
    "audio/mp3",
    "audio/mpeg",
    "audio/wav",
    "audio/x-wav",
    "audio/ogg",
    "audio/mp4",
}

CGNAT_NETWORK = ipaddress.ip_network("100.64.0.0/10")

BLOCKED_PATH_PATTERNS = (
    "..",
    "/.env",
    "/.git",
    "/.svn",
    "/.htaccess",
    "/.aws",
    "/wp-admin",
    "/wp-login",
    "/phpmyadmin",
    "/cgi-bin",
    "/actuator",
)


@lru_cache
def _trusted_proxy_networks(cidrs_csv: str) -> tuple[ipaddress.IPv4Network | ipaddress.IPv6Network, ...]:
    networks = []
    for raw in cidrs_csv.split(","):
        val = raw.strip()
        if not val:
            continue
        try:
            networks.append(ipaddress.ip_network(val, strict=False))
        except ValueError:
            continue
    return tuple(networks)


def _is_trusted_proxy_peer(peer_host: str, cidrs_csv: str) -> bool:
    try:
        peer_ip = ipaddress.ip_address(peer_host)
    except ValueError:
        return False
    return any(peer_ip in net for net in _trusted_proxy_networks(cidrs_csv))


def get_real_client_ip(request: Request) -> str:
    """Extract client IP safely without trusting spoofed X-Forwarded-For from untrusted peers."""
    settings = get_settings()
    peer_host = request.client.host if request.client and request.client.host else "127.0.0.1"

    if settings.trust_proxy_headers and _is_trusted_proxy_peer(
        peer_host, settings.trusted_proxy_ips
    ):
        xff = request.headers.get("x-forwarded-for", "")
        if xff:
            # Walk XFF from right to left and return first non-proxy client IP
            parts = [p.strip() for p in xff.split(",") if p.strip()]
            for candidate in reversed(parts):
                try:
                    ipaddress.ip_address(candidate)
                except ValueError:
                    continue
                if not _is_trusted_proxy_peer(candidate, settings.trusted_proxy_ips):
                    return candidate
            if parts:
                return parts[0]

        real_ip = request.headers.get("x-real-ip", "").strip()
        if real_ip:
            try:
                ipaddress.ip_address(real_ip)
                return real_ip
            except ValueError:
                pass

    return peer_host


limiter = Limiter(key_func=get_real_client_ip)


class ReverseProxyFirewallMiddleware(BaseHTTPMiddleware):
    """Edge reverse-proxy L7 WAF protecting against traversal, HTTPoxy, CSRF, and payload DoS."""

    async def dispatch(self, request: Request, call_next) -> Response:
        # 1. Block HTTPoxy Proxy header smuggling
        if "proxy" in request.headers:
            return JSONResponse(
                status_code=status.HTTP_403_FORBIDDEN,
                content={"detail": "Forbidden header blocked by reverse proxy firewall."},
            )

        # 2. Block path traversal, null bytes, and automated scanner probes
        raw_path_bytes = request.scope.get("raw_path") or request.url.path.encode("utf-8")
        raw_path_str = unquote(raw_path_bytes.decode("latin-1", errors="ignore")).lower()
        normalized_path = unquote(request.url.path).lower()
        query_str = unquote(request.url.query).lower()
        if "\x00" in raw_path_str or "\x00" in query_str:
            return JSONResponse(
                status_code=status.HTTP_403_FORBIDDEN,
                content={"detail": "Malformed request path blocked by reverse proxy firewall."},
            )
        for bad in BLOCKED_PATH_PATTERNS:
            if bad in raw_path_str or bad in normalized_path:
                return JSONResponse(
                    status_code=status.HTTP_403_FORBIDDEN,
                    content={"detail": "Access to restricted path is forbidden."},
                )

        # 3. Enforce strict request Content-Length ceiling before buffering body
        settings = get_settings()
        content_length_hdr = request.headers.get("content-length")
        if content_length_hdr is not None:
            try:
                content_length = int(content_length_hdr)
                if content_length < 0:
                    raise ValueError
            except ValueError:
                return JSONResponse(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    content={"detail": "Invalid Content-Length header."},
                )

            max_allowed = (
                settings.max_upload_bytes + 524_288
                if request.url.path.startswith("/api/analyze/multimodal")
                else settings.max_json_body_bytes
            )
            if content_length > max_allowed:
                return JSONResponse(
                    status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                    content={"detail": "Request payload exceeds reverse proxy size limit."},
                )

        # 4. Origin-based CSRF protection for state-changing /api requests
        if request.url.path.startswith("/api/") and request.method in {
            "POST",
            "PUT",
            "PATCH",
            "DELETE",
        }:
            origin = request.headers.get("origin")
            if origin is not None:
                req_host = (
                    request.headers.get("x-forwarded-host")
                    or request.headers.get("host")
                    or ""
                ).strip().lower()
                origin_parsed = urlparse(origin.strip().lower())
                origin_authority = origin_parsed.netloc
                allowed_set = {o.rstrip("/").lower() for o in settings.cors_origins}
                same_host = bool(req_host and origin_authority == req_host)
                regex_ok = bool(
                    settings.cors_origin_regex
                    and re.fullmatch(settings.cors_origin_regex, origin.strip(), re.IGNORECASE)
                )
                if (
                    not same_host
                    and not regex_ok
                    and origin.strip().rstrip("/").lower() not in allowed_set
                ):
                    return JSONResponse(
                        status_code=status.HTTP_403_FORBIDDEN,
                        content={"detail": "Cross-origin state-changing request blocked."},
                    )

        response = await call_next(request)
        response.headers["X-Proxy-Layer"] = "Veridex-Reverse-Gateway"
        if "server" in response.headers:
            del response.headers["server"]
        if request.url.path.startswith("/api/"):
            response.headers["Cache-Control"] = "no-store, no-cache, must-revalidate, private"
            response.headers["Pragma"] = "no-cache"
        return response


class SecurityHeadersMiddleware(BaseHTTPMiddleware):
    """Attach hardened HTTP security headers to every response."""

    async def dispatch(self, request: Request, call_next) -> Response:
        response = await call_next(request)
        settings = get_settings()

        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["X-Permitted-Cross-Domain-Policies"] = "none"
        response.headers["Cross-Origin-Resource-Policy"] = (
            "cross-origin" if request.url.path.startswith("/api/") else "same-origin"
        )
        response.headers["Cross-Origin-Opener-Policy"] = "same-origin-allow-popups"
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        response.headers["Permissions-Policy"] = (
            "camera=(), geolocation=(), microphone=(self), payment=(), usb=()"
        )
        response.headers["Content-Security-Policy"] = (
            "default-src 'self'; "
            "object-src 'none'; "
            "base-uri 'self'; "
            "form-action 'self'; "
            "script-src 'self' 'unsafe-inline' https://apis.google.com; "
            "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; "
            "font-src 'self' https://fonts.gstatic.com data:; "
            "img-src 'self' data: blob: https:; "
            "media-src 'self' blob: data: https://future.co https://d8j0ntlcm91z4.cloudfront.net; "
            "connect-src 'self' https://*.googleapis.com https://*.firebaseio.com https://identitytoolkit.googleapis.com; "
            "frame-ancestors 'none';"
        )

        proto = request.headers.get("x-forwarded-proto", request.url.scheme).lower()
        if settings.environment.lower() == "production" or proto == "https":
            response.headers["Strict-Transport-Security"] = (
                "max-age=63072000; includeSubDomains"
            )
        return response


def sanitize_untrusted_text(raw_text: str, max_length: int = 25000) -> str:
    """Strip control characters and normalize whitespace while preserving meaning."""
    cleaned = CONTROL_CHARS_RE.sub("", raw_text).strip()
    if len(cleaned) < 10:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Input must contain at least 10 readable characters.",
        )
    if len(cleaned) > max_length:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"Input exceeds maximum length of {max_length} characters.",
        )
    return cleaned


def _check_restricted_ip(ip_obj: ipaddress.IPv4Address | ipaddress.IPv6Address) -> None:
    if isinstance(ip_obj, ipaddress.IPv6Address) and ip_obj.ipv4_mapped:
        _check_restricted_ip(ip_obj.ipv4_mapped)
        return
    if (
        ip_obj.is_private
        or ip_obj.is_loopback
        or ip_obj.is_link_local
        or ip_obj.is_reserved
        or ip_obj.is_multicast
        or ip_obj.is_unspecified
        or (isinstance(ip_obj, ipaddress.IPv4Address) and ip_obj in CGNAT_NETWORK)
    ):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Target URL resolves to a restricted network address.",
        )


def validate_public_http_url(raw_url: str) -> str:
    """Validate URL scheme and block private/loopback/link-local/CGNAT SSRF targets."""
    url = raw_url.strip()
    parsed = urlparse(url)
    if parsed.scheme not in {"http", "https"} or not parsed.hostname:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Please provide a valid public http:// or https:// URL.",
        )

    hostname = parsed.hostname.lower()
    if (
        hostname in {"localhost", "127.0.0.1", "0.0.0.0", "::1", "metadata.google.internal"}
        or hostname.endswith(".local")
        or hostname.endswith(".internal")
    ):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Internal or local network URLs are not permitted.",
        )

    try:
        ip_infos = socket.getaddrinfo(hostname, None)
        for info in ip_infos:
            ip_str = info[4][0]
            ip_obj = ipaddress.ip_address(ip_str)
            _check_restricted_ip(ip_obj)
    except socket.gaierror as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Could not resolve the target URL hostname.",
        ) from exc

    return url


def validate_upload(mime_type: str | None, size_bytes: int, max_bytes: int, kind: str) -> str:
    """Validate uploaded file MIME type and size."""
    normalized = (mime_type or "").split(";")[0].strip().lower()
    allowed = ALLOWED_IMAGE_MIMES if kind == "image" else ALLOWED_AUDIO_MIMES
    if normalized not in allowed:
        raise HTTPException(
            status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            detail=f"Unsupported {kind} format '{normalized or 'unknown'}'. Allowed: {', '.join(sorted(allowed))}",
        )
    if size_bytes <= 0:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"Uploaded {kind} file is empty.",
        )
    if size_bytes > max_bytes:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"Uploaded {kind} exceeds maximum allowed size ({max_bytes // (1024 * 1024)} MB).",
        )
    return normalized
