"""
SSRF-safe outbound HTTP helpers.

Every URL fetched on behalf of a user (target site, competitors, robots.txt,
sitemaps, redirects) must point to a public Internet address. These helpers
resolve the hostname and reject loopback, private, link-local, reserved and
other non-global addresses, and they follow redirects manually so that each
hop is checked too.

DNS rebinding (a hostname that resolves to a public IP during the check and to
an internal one when connecting) is blocked too: requests go through a session
whose connections verify the IP of the socket actually connected.
Limits: through an HTTP proxy (HTTP(S)_PROXY) the socket reaches the proxy, so only
the pre-connection check applies; Playwright resolves names itself (its route guard
checks the hostname). For a hardened deployment also add egress firewall rules.
"""

import ipaddress
import socket
import threading
from functools import lru_cache
from urllib.parse import urljoin, urlparse

import requests
from requests.adapters import HTTPAdapter
from urllib3.connection import HTTPConnection, HTTPSConnection
from urllib3.connectionpool import HTTPConnectionPool, HTTPSConnectionPool

_ALLOWED_SCHEMES = {"http", "https"}
_BLOCKED_HOSTNAMES = {"localhost", "localhost.localdomain", "ip6-localhost", "ip6-loopback"}
DEFAULT_MAX_REDIRECTS = 5


class UnsafeURLError(ValueError):
    """Raised when a URL points to a non-public destination."""


class ResponseTooLargeError(requests.exceptions.RequestException):
    """Raised when a response body exceeds the max_bytes limit."""


# Default caps on downloaded bodies: a hostile or broken site must not exhaust memory.
MAX_HTML_BYTES = 5 * 1024 * 1024
MAX_SITEMAP_BYTES = 10 * 1024 * 1024
MAX_SMALL_BYTES = 1 * 1024 * 1024  # robots.txt and similar


def _read_limited(resp: requests.Response, max_bytes: int) -> requests.Response:
    """Download the body in chunks, aborting as soon as it exceeds max_bytes."""
    declared = resp.headers.get("content-length")
    if declared and declared.isdigit() and int(declared) > max_bytes:
        resp.close()
        raise ResponseTooLargeError(f"Risposta troppo grande ({int(declared) // 1024} KB, max {max_bytes // 1024} KB)")
    chunks, size = [], 0
    try:
        for chunk in resp.iter_content(chunk_size=64 * 1024):
            size += len(chunk)
            if size > max_bytes:
                raise ResponseTooLargeError(f"Risposta troppo grande (oltre {max_bytes // 1024} KB)")
            chunks.append(chunk)
    finally:
        resp.close()
    resp._content = b"".join(chunks)  # .content / .text now work as usual
    resp._content_consumed = True
    return resp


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


def _ip_is_public(addr: str) -> bool:
    try:
        ip = ipaddress.ip_address(addr.split("%", 1)[0])
    except ValueError:
        return False
    return ip.is_global and not ip.is_multicast


def _check_connected_peer(sock) -> None:
    """Refuse a connection whose real peer is not a public address (DNS rebinding)."""
    try:
        peer = sock.getpeername()[0]
    except OSError:
        return  # not connected yet / unknown family: the pre-check already ran
    if not _ip_is_public(peer):
        sock.close()
        raise UnsafeURLError(f"Connessione rifiutata verso indirizzo non pubblico: {peer}")


class _GuardedHTTPConnection(HTTPConnection):
    def _new_conn(self):
        sock = super()._new_conn()
        _check_connected_peer(sock)
        return sock


class _GuardedHTTPSConnection(HTTPSConnection):
    def _new_conn(self):
        sock = super()._new_conn()
        _check_connected_peer(sock)
        return sock


class _GuardedHTTPPool(HTTPConnectionPool):
    ConnectionCls = _GuardedHTTPConnection


class _GuardedHTTPSPool(HTTPSConnectionPool):
    ConnectionCls = _GuardedHTTPSConnection


class _GuardedAdapter(HTTPAdapter):
    def init_poolmanager(self, *args, **kwargs):
        super().init_poolmanager(*args, **kwargs)
        self.poolmanager.pool_classes_by_scheme = {"http": _GuardedHTTPPool, "https": _GuardedHTTPSPool}


_local = threading.local()  # requests.Session is not guaranteed thread-safe: one per thread


def _session() -> requests.Session:
    session = getattr(_local, "session", None)
    if session is None:
        session = requests.Session()
        adapter = _GuardedAdapter()
        session.mount("http://", adapter)
        session.mount("https://", adapter)
        _local.session = session
    return session


def _send(method: str, url: str, **kwargs) -> requests.Response:
    return _session().request(method, url, **kwargs)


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
    max_bytes: int | None = None,
    **kwargs,
) -> requests.Response:
    """
    requests.request() replacement that validates the URL and every redirect hop.
    Accepts the usual requests kwargs (headers, timeout, params, ...).
    With max_bytes the body is streamed and the request fails once it exceeds that size.
    """
    kwargs.pop("allow_redirects", None)
    kwargs.setdefault("timeout", 15)  # never wait forever
    if max_bytes is not None:
        kwargs["stream"] = True
    current = url
    for _ in range(max_redirects + 1):
        ensure_public_url(current)
        resp = _send(method, current, allow_redirects=False, **kwargs)
        if resp.is_redirect or resp.is_permanent_redirect:
            location = resp.headers.get("location")
            if not location:
                return resp
            current = urljoin(current, location)
            if resp.status_code == 303:
                method = "GET"
            resp.close()
            continue
        if max_bytes is not None and method.upper() != "HEAD":
            return _read_limited(resp, max_bytes)
        return resp
    raise requests.exceptions.TooManyRedirects(f"Troppi redirect per {url}")


def safe_get(url: str, **kwargs) -> requests.Response:
    return safe_request("GET", url, **kwargs)


def safe_head(url: str, **kwargs) -> requests.Response:
    return safe_request("HEAD", url, **kwargs)
