"""Owner-only access: a bearer token, compared in constant time, with a lockout.

The site has exactly one owner, so the check is one shared secret
(FPG_ADMIN_TOKEN) rather than accounts. Two things keep it from being guessed:
a short or placeholder token switches the owner endpoints off entirely, and
too many wrong tokens in a minute lock them for a while. The browser only
reaches the API through the Nuxt proxy, so every request arrives from the same
address; the lockout is therefore global, which suits a single owner.
"""

from __future__ import annotations

import secrets
import threading
import time
from collections import deque

from fastapi import Depends, Header, HTTPException, status

from .config import Settings, get_settings

MAX_FAILURES = 10
WINDOW_SECONDS = 60.0


class FailureThrottle:
    """Allows at most `limit` failures in any `window` seconds; after that, refuses until they age out."""

    def __init__(self, limit: int = MAX_FAILURES, window: float = WINDOW_SECONDS, clock=time.monotonic) -> None:
        self.limit = limit
        self.window = window
        self.clock = clock
        self._failures: deque[float] = deque()
        self._lock = threading.Lock()

    def _prune(self, now: float) -> None:
        while self._failures and now - self._failures[0] > self.window:
            self._failures.popleft()

    def locked(self) -> bool:
        with self._lock:
            self._prune(self.clock())
            return len(self._failures) >= self.limit

    def fail(self) -> None:
        with self._lock:
            now = self.clock()
            self._prune(now)
            self._failures.append(now)

    def reset(self) -> None:
        with self._lock:
            self._failures.clear()


throttle = FailureThrottle()


def require_owner(
    authorization: str = Header(default=""),
    settings: Settings = Depends(get_settings),
) -> None:
    """Allow the request only with `Authorization: Bearer <FPG_ADMIN_TOKEN>`."""
    if not settings.owner_enabled:
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, "Owner tools are off: set a long FPG_ADMIN_TOKEN in backend/.env")
    if throttle.locked():
        raise HTTPException(status.HTTP_429_TOO_MANY_REQUESTS, "Too many wrong tokens; try again in a minute")
    scheme, _, given = authorization.partition(" ")
    if scheme.lower() != "bearer" or not secrets.compare_digest(given.strip().encode(), settings.admin_token.encode()):
        throttle.fail()
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Owner token missing or wrong", headers={"WWW-Authenticate": "Bearer"})
