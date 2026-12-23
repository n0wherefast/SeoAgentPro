"""
SSRF-safe outbound HTTP helpers.

Every URL fetched on behalf of a user (target site, competitors, robots.txt,
sitemaps, redirects) must point to a public Internet address. These helpers
resolve the hostname and reject loopback, private, link-local, reserved and
other non-global addresses, and they follow redirects manually so that each
hop is checked too.

Residual risk: DNS rebinding between the check and the connection is not
prevented. For a hardened deployment, also run the backend with egress
firewall rules that block internal networks.
"""

import ipaddress
import socket
from functools import lru_cache
from urllib.parse import urljoin, urlparse

import requests

_ALLOWED_SCHEMES = {"http", "https"}
_BLOCKED_HOSTNAMES = {"localhost", "localhost.localdomain", "ip6-localhost", "ip6-loopback"}
DEFAULT_MAX_REDIRECTS = 5


class UnsafeURLError(ValueError):
    """Raised when a URL points to a non-public destination."""


@lru_cache(maxsize=1024)
def _resolve_is_public(hostname: str) -> bool:
    """Return True only if every address the hostname resolves to is global."""
    try:
        infos = socket.getaddrinfo(hostname, None)
    except socket.gaierror:
        return False
    if not infos:
        return False
    for info in infos:
        addr = info[4][0].split("%", 1)[0]  # strip IPv6 zone id
        try:
            ip = ipaddress.ip_address(addr)
        except ValueError:
            return False
        if not ip.is_global or ip.is_multicast:
            return False
    return True


def is_public_host(hostname: str | None) -> bool:
    if not hostname:
        return False
    host = hostname.strip().strip("[]").rstrip(".").lower()
    if not host or host in _BLOCKED_HOSTNAMES or host.endswith(".localhost"):
        return False
    try:
        ip = ipaddress.ip_address(host)
        return ip.is_global and not ip.is_multicast
    except ValueError:
        pass
    return _resolve_is_public(host)


def ensure_public_url(url: str) -> str:
    """Raise UnsafeURLError unless url is http(s) and its host is public."""
    parsed = urlparse(url)
    if parsed.scheme not in _ALLOWED_SCHEMES:
        raise UnsafeURLError(f"Schema URL non consentito: '{parsed.scheme}'")
    if not is_public_host(parsed.hostname):
        raise UnsafeURLError(
            f"Destinazione non consentita (host non pubblico o non risolvibile): {parsed.hostname}"
        )
    return url


def safe_request(
    method: str,
    url: str,
    *,
    max_redirects: int = DEFAULT_MAX_REDIRECTS,
    **kwargs,
) -> requests.Response:
    """
    requests.request() replacement that validates the URL and every redirect hop.
    Accepts the usual requests kwargs (headers, timeout, params, ...).
    """
    kwargs.pop("allow_redirects", None)
    current = url
    for _ in range(max_redirects + 1):
        ensure_public_url(current)
        resp = requests.request(method, current, allow_redirects=False, **kwargs)
        if resp.is_redirect or resp.is_permanent_redirect:
            location = resp.headers.get("location")
            if not location:
                return resp
            current = urljoin(current, location)
            if resp.status_code == 303:
                method = "GET"
            resp.close()
            continue
        return resp
    raise requests.exceptions.TooManyRedirects(f"Troppi redirect per {url}")


def safe_get(url: str, **kwargs) -> requests.Response:
    return safe_request("GET", url, **kwargs)


def safe_head(url: str, **kwargs) -> requests.Response:
    return safe_request("HEAD", url, **kwargs)
