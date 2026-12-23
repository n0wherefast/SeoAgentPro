"""
URL validation utilities with SSRF prevention.
"""

import re
from urllib.parse import urlparse

from app.utils.safe_http import ensure_public_url


# Allowed URL schemes
_ALLOWED_SCHEMES = {"http", "https"}

# Regex for basic URL format validation
_URL_PATTERN = re.compile(
    r"^https?://"
    r"(?:(?:[A-Z0-9](?:[A-Z0-9-]{0,61}[A-Z0-9])?\.)+[A-Z]{2,63}\.?|"
    r"\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3})"
    r"(?::\d+)?"
    r"(?:/?|[/?]\S+)$",
    re.IGNORECASE,
)


def validate_url(url: str) -> str:
    """
    Validates a URL and prevents SSRF attacks.

    Args:
        url: The URL string to validate.

    Returns:
        The validated URL string (stripped).

    Raises:
        ValueError: If the URL is invalid or points to a private/reserved IP.
    """
    if not url or not isinstance(url, str):
        raise ValueError("URL is required and must be a non-empty string.")

    url = url.strip()

    # Check scheme
    parsed = urlparse(url)
    if parsed.scheme not in _ALLOWED_SCHEMES:
        raise ValueError(
            f"Invalid URL scheme '{parsed.scheme}'. Only HTTP and HTTPS are allowed."
        )

    # Check hostname presence
    hostname = parsed.hostname
    if not hostname:
        raise ValueError("URL must contain a valid hostname.")

    # Basic URL format check
    if not _URL_PATTERN.match(url):
        raise ValueError(f"Invalid URL format: {url}")

    # SSRF prevention: resolve the hostname and require a public address
    ensure_public_url(url)

    return url
