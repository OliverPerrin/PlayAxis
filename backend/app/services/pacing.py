"""Spacing between requests to providers that enforce a free-plan rate limit."""

import asyncio
import time
from contextlib import asynccontextmanager


class RequestPacer:
    """Keep a minimum gap between requests to one provider.

    Hold `lock` for the whole exchange, so callers queue and can recheck their
    cache before waiting:

        async with pacer.lock:
            await pacer.wait()
            response = await client.get(...)
            pacer.mark()

    Use `async with pacer.turn():` when there is nothing to recheck. It starts
    the gap before the request instead of after it.

    One pacer covers one process. Several instances would share a provider's
    allowance and need a distributed limiter instead.
    """

    def __init__(self, gap_seconds: float):
        self.lock = asyncio.Lock()
        self._gap_seconds = gap_seconds
        self._ready_at = 0.0

    @property
    def wait_seconds(self) -> float:
        return max(0.0, self._ready_at - time.monotonic())

    async def wait(self) -> None:
        await asyncio.sleep(self.wait_seconds)

    def mark(self, gap_seconds: float | None = None) -> None:
        """Start the gap now. Providers that report a reset can set their own."""
        gap = self._gap_seconds if gap_seconds is None else gap_seconds
        self._ready_at = time.monotonic() + gap

    @asynccontextmanager
    async def turn(self):
        async with self.lock:
            await self.wait()
            self.mark()
            yield
