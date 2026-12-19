"""Outbound requests to data providers.

Connections are reused for the application lifespan, credentials never are:
each adapter's defaults apply to its own requests only. Calls made outside an
app lifespan (command-line jobs and isolated tests) own a temporary client.
"""

import asyncio
from contextlib import asynccontextmanager, nullcontext

import httpx
from fastapi import HTTPException

from app.core.cache import cache

USER_AGENT = "PlayAxis/3.0 (https://github.com/OliverPerrin/PlayAxis)"

_clients = {}


class _RequestDefaults:
    """Apply one adapter's headers and timeout to a shared client."""

    def __init__(self, client, defaults):
        self.client = client
        self.defaults = defaults

    def _options(self, options):
        merged = {**self.defaults, **options}
        if "headers" in self.defaults:
            merged["headers"] = {
                **self.defaults["headers"],
                **options.get("headers", {}),
            }
        return merged

    async def get(self, url, **options):
        return await self.client.get(url, **self._options(options))

    async def post(self, url, **options):
        return await self.client.post(url, **self._options(options))

    async def request(self, method, url, **options):
        return await self.client.request(method, url, **self._options(options))


@asynccontextmanager
async def provider_http_lifespan():
    loop = asyncio.get_running_loop()
    async with httpx.AsyncClient(
        limits=httpx.Limits(max_connections=50, max_keepalive_connections=20),
    ) as client:
        previous = _clients.get(loop)
        _clients[loop] = client
        try:
            yield
        finally:
            if previous is None:
                _clients.pop(loop, None)
            else:
                _clients[loop] = previous


@asynccontextmanager
async def provider_client(**defaults):
    client = _clients.get(asyncio.get_running_loop())
    if client is not None:
        yield _RequestDefaults(client, defaults)
    else:
        async with httpx.AsyncClient(**defaults) as client:
            yield client


async def get_json(
    url, params=None, *, ttl=300, method="GET", pacer=None, is_valid=None
):
    """Fetch public JSON, sharing one request and one cached response per query.

    `pacer` spaces out requests to a rate-limited provider. `is_valid` rejects a
    successful response that does not hold usable data, so it is never cached.
    """

    async def fetch():
        payload = {"data": params} if method == "POST" else {"params": params}
        try:
            async with (
                pacer.turn() if pacer else nullcontext(),
                provider_client(
                    timeout=18,
                    headers={"User-Agent": USER_AGENT, "Accept": "application/json"},
                    follow_redirects=True,
                ) as client,
            ):
                response = await client.request(method, url, **payload)
                response.raise_for_status()
                data = response.json()
            if is_valid and not is_valid(data):
                raise ValueError("Unusable response")
            return data
        except (httpx.HTTPError, ValueError) as exc:
            raise HTTPException(
                503,
                "This data provider is temporarily unavailable. Please try again shortly.",
            ) from exc

    key = f"public:{method}:{url}:{sorted((params or {}).items())}"
    return await cache.get_or_set(key, ttl, fetch)
