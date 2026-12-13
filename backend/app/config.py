"""Settings, read once from the environment (and backend/.env in development).

Everything the API reads from the environment is here, so there is one place
to see what can be configured and what the safe defaults are.
"""

from __future__ import annotations

import os
from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path

from dotenv import load_dotenv

BACKEND_DIR = Path(__file__).resolve().parents[1]
REPO_DIR = BACKEND_DIR.parent

# An owner token shorter than this (or the placeholder from .env.example)
# switches the owner-only endpoints off rather than leaving them guessable.
MIN_TOKEN_LENGTH = 24
PLACEHOLDER_TOKEN = "change-me"


@dataclass(frozen=True)
class XKeys:
    api_key: str
    api_secret: str
    access_token: str
    access_token_secret: str


@dataclass(frozen=True)
class Settings:
    admin_token: str
    site_url: str
    cors_origins: tuple[str, ...]
    content_dir: Path
    cache_dir: Path
    x_keys: XKeys | None
    debug: bool

    @property
    def owner_enabled(self) -> bool:
        token = self.admin_token
        return len(token) >= MIN_TOKEN_LENGTH and token != PLACEHOLDER_TOKEN


def _x_keys() -> XKeys | None:
    names = ("X_API_KEY", "X_API_SECRET", "X_ACCESS_TOKEN", "X_ACCESS_TOKEN_SECRET")
    values = [os.environ.get(n, "").strip() for n in names]
    return XKeys(*values) if all(values) else None


@lru_cache
def get_settings() -> Settings:
    """The settings for this process. Tests call get_settings.cache_clear() after changing the environment."""
    load_dotenv(BACKEND_DIR / ".env")  # never overrides variables that are already set
    env = os.environ.get
    return Settings(
        admin_token=env("FPG_ADMIN_TOKEN", "").strip(),
        site_url=env("FPG_SITE_URL", "http://localhost:3000").rstrip("/"),
        cors_origins=tuple(o.strip() for o in env("FPG_CORS_ORIGINS", "http://localhost:3000").split(",") if o.strip()),
        content_dir=Path(env("FPG_CONTENT_DIR", str(REPO_DIR / "content" / "concepts"))),
        cache_dir=Path(env("FPG_CACHE_DIR", str(BACKEND_DIR / ".cache" / "figures"))),
        x_keys=_x_keys(),
        debug=env("FPG_DEBUG", "").lower() in {"1", "true", "yes"},
    )
