"""Hardened outbound forward proxy for untrusted external HTTP/HTTPS requests.

All server-side egress to user-supplied URLs passes through this module so:
- Redirect chains are manually hopped and re-validated at every step (blocks Redirect SSRF).
- Internal, loopback, link-local, CGNAT, and cloud metadata IPs/hostnames are denied.
- Non-standard ports and embedded URL credentials are rejected.
- Internal cookies/auth headers are never leaked externally.
- Responses are streamed with a hard byte limit to prevent memory exhaustion.
- An optional upstream HTTP(S) forward proxy (e.g. Squid) can route all egress.
"""

from urllib.parse import urljoin, urlparse

import httpx
from fastapi import HTTPException, status

from app.config import get_settings
from app.middleware.security import validate_public_http_url

ALLOWED_EGRESS_PORTS = {80, 443}
MAX_REDIRECT_HOPS = 3
MAX_EGRESS_RESPONSE_BYTES = 1_000_000


def _validate_egress_target(raw_url: str) -> str:
    """Validate URL safety, credentials, port, domain blocklist, and resolved IP."""
    safe_url = validate_public_http_url(raw_url)
    parsed = urlparse(safe_url)

    if parsed.username or parsed.password:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Embedded credentials in URLs are not permitted.",
        )

    if parsed.port is not None and parsed.port not in ALLOWED_EGRESS_PORTS:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Only standard HTTP (80) and HTTPS (443) ports are permitted.",
        )

    hostname = (parsed.hostname or "").lower()
    blocked_raw = get_settings().blocked_egress_domains
    blocked_domains = {d.strip().lower() for d in blocked_raw.split(",") if d.strip()}
    if hostname in blocked_domains or any(hostname.endswith(f".{d}") for d in blocked_domains):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Target domain is blocked by outbound forward proxy policy.",
        )

    return safe_url


async def _single_hop_get(
    client: httpx.AsyncClient, url: str
) -> tuple[int, httpx.Headers, str, str]:
    """Execute one non-redirecting GET with strict size cap and stripped headers."""
    headers = {
        "User-Agent": "VeridexForwardProxy/1.0 (+https://veridex.app; verification-reader)",
        "Accept": "text/html,text/plain;q=0.9,*/*;q=0.1",
        "Accept-Language": "en-US,en;q=0.5",
        "X-Forwarded-By": "Veridex-Egress-Guard",
    }

    async with client.stream(
        "GET",
        url,
        follow_redirects=False,
        timeout=10.0,
        headers=headers,
    ) as response:
        content_length = response.headers.get("content-length")
        if content_length and content_length.isdigit() and int(content_length) > MAX_EGRESS_RESPONSE_BYTES * 2:
            raise HTTPException(
                status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                detail="Target webpage exceeds maximum allowed download size.",
            )

        chunks: list[bytes] = []
        total = 0
        async for chunk in response.aiter_bytes():
            total += len(chunk)
            if total > MAX_EGRESS_RESPONSE_BYTES:
                chunks.append(chunk[: MAX_EGRESS_RESPONSE_BYTES - (total - len(chunk))])
                break
            chunks.append(chunk)

        encoding = response.encoding or "utf-8"
        text = b"".join(chunks).decode(encoding, errors="replace")
        return response.status_code, response.headers, text, str(response.url)


async def forward_proxy_get(
    url: str, client: httpx.AsyncClient | None = None
) -> tuple[str, str, str]:
    """Fetch a public URL safely through the Veridex forward proxy.

    Returns `(final_url, content_type, body_text)`.
    """
    settings = get_settings()
    current_url = _validate_egress_target(url)

    owns_client = False
    active_client = client
    if settings.outbound_proxy_url:
        active_client = httpx.AsyncClient(
            proxy=settings.outbound_proxy_url,
            timeout=10.0,
            follow_redirects=False,
        )
        owns_client = True
    elif active_client is None:
        active_client = httpx.AsyncClient(timeout=10.0, follow_redirects=False)
        owns_client = True

    try:
        for _ in range(MAX_REDIRECT_HOPS + 1):
            try:
                status_code, resp_headers, body_text, final_url = await _single_hop_get(
                    active_client, current_url
                )
            except HTTPException:
                raise
            except httpx.TimeoutException as exc:
                raise HTTPException(
                    status_code=status.HTTP_504_GATEWAY_TIMEOUT,
                    detail="Fetching the target URL timed out. Please paste the article text directly.",
                ) from exc
            except httpx.RequestError as exc:
                raise HTTPException(
                    status_code=status.HTTP_502_BAD_GATEWAY,
                    detail="Could not reach the provided URL through outbound proxy.",
                ) from exc

            if status_code in {301, 302, 303, 307, 308}:
                location = resp_headers.get("location")
                if not location:
                    break
                next_url = urljoin(current_url, location)
                current_url = _validate_egress_target(next_url)
                continue

            if status_code >= 400:
                raise HTTPException(
                    status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                    detail=f"Target URL returned HTTP {status_code} and could not be accessed.",
                )

            content_type = resp_headers.get("content-type", "").lower()
            return final_url, content_type, body_text

        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Target URL exceeded maximum safe redirect hops.",
        )
    finally:
        if owns_client and active_client is not None:
            await active_client.aclose()
