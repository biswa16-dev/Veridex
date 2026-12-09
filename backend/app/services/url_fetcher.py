"""SSRF-safe async webpage fetcher routed exclusively through the outbound forward proxy."""

import httpx
from bs4 import BeautifulSoup
from fastapi import HTTPException, status

from app.services.forward_proxy import forward_proxy_get


async def fetch_readable_url(url: str, client: httpx.AsyncClient) -> tuple[str, str]:
    """Fetch a public webpage via the forward proxy and return `(final_url, extracted_text)`.

    Never fabricates page access: raises explicit HTTP 413/415/422/502/504 errors on failure.
    """
    final_url, content_type, raw_text = await forward_proxy_get(url, client=client)

    if "text/html" not in content_type and "text/plain" not in content_type:
        raise HTTPException(
            status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            detail=f"URL content-type '{content_type or 'unknown'}' is not readable text/HTML.",
        )

    truncated = raw_text[:300_000]
    if "text/plain" in content_type:
        cleaned = " ".join(truncated.split())
    else:
        soup = BeautifulSoup(truncated, "html.parser")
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

    return final_url, cleaned[:20000]
