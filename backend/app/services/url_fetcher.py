"""SSRF-safe async webpage fetcher and readable text extractor."""

import httpx
from bs4 import BeautifulSoup
from fastapi import HTTPException, status

from app.middleware.security import validate_public_http_url


async def fetch_readable_url(url: str, client: httpx.AsyncClient) -> tuple[str, str]:
    """Fetch a public webpage and return (final_url, extracted_text).

    Never fabricates page access: raises explicit HTTP 422/502 errors on failure.
    """
    safe_url = validate_public_http_url(url)
    try:
        response = await client.get(
            safe_url,
            follow_redirects=True,
            timeout=10.0,
            headers={"User-Agent": "VeridexBot/1.0 (+https://veridex.app; verification-reader)"},
        )
    except httpx.TimeoutException as exc:
        raise HTTPException(
            status_code=status.HTTP_504_GATEWAY_TIMEOUT,
            detail="Fetching the target URL timed out. Please paste the article text directly.",
        ) from exc
    except httpx.RequestError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Could not reach the provided URL. Please verify the link or paste the text directly.",
        ) from exc

    if response.status_code >= 400:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"Target URL returned HTTP {response.status_code} and could not be accessed.",
        )

    content_type = response.headers.get("content-type", "").lower()
    if "text/html" not in content_type and "text/plain" not in content_type:
        raise HTTPException(
            status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            detail=f"URL content-type '{content_type or 'unknown'}' is not readable text/HTML.",
        )

    raw_text = response.text[:300_000]
    if "text/plain" in content_type:
        cleaned = " ".join(raw_text.split())
    else:
        soup = BeautifulSoup(raw_text, "html.parser")
        for tag in soup(["script", "style", "noscript", "svg", "footer", "nav"]):
            tag.decompose()
        title_text = soup.title.string.strip() if soup.title and soup.title.string else ""
        paragraphs = [
            el.get_text(" ", strip=True) for el in soup.find_all(["h1", "h2", "h3", "p", "li"])
        ]
        body = "\n".join(p for p in paragraphs if len(p) > 20)
        cleaned = f"{title_text}\n\n{body}".strip() if title_text else body

    if len(cleaned) < 40:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="The webpage did not contain enough readable text to analyze.",
        )

    return str(response.url), cleaned[:20000]
