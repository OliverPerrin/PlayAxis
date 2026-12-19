"""In-process cache for provider responses."""

import asyncio
import time
from collections.abc import Awaitable, Callable
from typing import Any

MAX_ENTRIES = 1024


class TTLCache:
    """A bounded async cache that lets concurrent callers share one refresh."""

    def __init__(self):
        self._store: dict[str, tuple[float, Any]] = {}
        self._lock = asyncio.Lock()
        self._inflight: dict[tuple, asyncio.Task] = {}

    async def get(self, key: str) -> Any:
        async with self._lock:
            expires_at, value = self._store.get(key, (0, None))
            if expires_at < time.time():
                self._store.pop(key, None)
                return None
            return value

    async def set(self, key: str, value: Any, ttl_seconds: int) -> None:
        async with self._lock:
            if key not in self._store and len(self._store) >= MAX_ENTRIES:
                self._make_room()
            self._store[key] = (time.time() + ttl_seconds, value)

    def _make_room(self) -> None:
        """Drop expired entries, or the oldest one if none have expired."""
        now = time.time()
        for key in [k for k, (until, _) in self._store.items() if until < now]:
            del self._store[key]
        if len(self._store) >= MAX_ENTRIES:
            del self._store[next(iter(self._store))]

    async def get_or_set(
        self,
        key: str,
        ttl_seconds: int | Callable[[Any], int],
        producer: Callable[[], Awaitable[Any]],
    ) -> Any:
        """Return the cached value, or produce it once for every waiting caller.

        `ttl_seconds` may be a function of the value, for results that should
        expire sooner when they are incomplete.
        """
        existing = await self.get(key)
        if existing is not None:
            return existing
        # One producer per key and event loop.
        flight = (asyncio.get_running_loop(), key)
        task = self._inflight.get(flight)
        if task is None:
            task = asyncio.create_task(self._produce(key, ttl_seconds, producer))
            self._inflight[flight] = task
            task.add_done_callback(lambda done: self._finish(flight, done))
        # Shielding means a disconnected caller does not cancel a refresh that
        # other requests still need.
        return await asyncio.shield(task)

    async def _produce(self, key, ttl_seconds, producer):
        value = await producer()
        ttl = ttl_seconds(value) if callable(ttl_seconds) else ttl_seconds
        await self.set(key, value, ttl)
        return value

    def _finish(self, flight: tuple, task: asyncio.Task) -> None:
        if self._inflight.get(flight) is task:
            del self._inflight[flight]
        # Retrieve the failure even if every waiting request disconnected.
        if not task.cancelled():
            task.exception()


cache = TTLCache()
