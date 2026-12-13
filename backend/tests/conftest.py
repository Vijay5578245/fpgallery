"""Every test gets its own settings: a known owner token, no X keys, a fresh figure cache."""

from __future__ import annotations

import pytest
from fastapi.testclient import TestClient

from app import auth
from app.config import get_settings

TOKEN = "test-token-that-is-long-enough-123"
X_KEYS = ("X_API_KEY", "X_API_SECRET", "X_ACCESS_TOKEN", "X_ACCESS_TOKEN_SECRET")


@pytest.fixture(autouse=True)
def settings_env(monkeypatch, tmp_path):
    monkeypatch.setenv("FPG_ADMIN_TOKEN", TOKEN)
    monkeypatch.setenv("FPG_SITE_URL", "https://example.test")
    monkeypatch.setenv("FPG_CACHE_DIR", str(tmp_path / "figures"))
    for key in X_KEYS:
        monkeypatch.setenv(key, "")  # never reach the real X API from tests
    get_settings.cache_clear()
    auth.throttle.reset()
    yield
    get_settings.cache_clear()
    auth.throttle.reset()


@pytest.fixture
def client() -> TestClient:
    from app.main import create_app

    return TestClient(create_app())


@pytest.fixture
def owner() -> dict[str, str]:
    return {"Authorization": f"Bearer {TOKEN}"}
