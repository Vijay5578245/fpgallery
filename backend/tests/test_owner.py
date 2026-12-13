from app import auth
from app.config import get_settings
from app.x_post import x_char_count


def test_post_requires_owner_token(client):
    assert client.post("/api/x/post", json={"slug": "covariance"}).status_code == 401
    wrong = {"Authorization": "Bearer wrong"}
    assert client.post("/api/x/post", json={"slug": "covariance"}, headers=wrong).status_code == 401
    basic = {"Authorization": "Basic dGVzdA=="}
    assert client.post("/api/x/post", json={"slug": "covariance"}, headers=basic).status_code == 401


def test_post_previews_without_keys(client, owner):
    r = client.post("/api/x/post", json={"slug": "covariance", "dry_run": False}, headers=owner)
    body = r.json()
    assert r.status_code == 200
    assert body["sent"] is False
    assert "keys not set" in body["reason"]
    assert "https://example.test/c/covariance" in body["text"]  # {link} filled in
    assert body["media"] == "covariance.png"
    assert body["chars"] <= 280


def test_post_rejects_too_long(client, owner):
    r = client.post("/api/x/post", json={"slug": "covariance", "text": "x" * 300}, headers=owner)
    assert r.json()["sent"] is False
    assert "too long" in r.json()["reason"]


def test_post_validates_its_body(client, owner):
    bad = [
        {"slug": "../etc/passwd"},
        {"slug": "covariance", "text": "x" * 2001},
        {"slug": "covariance", "surprise": True},
    ]
    for body in bad:
        assert client.post("/api/x/post", json=body, headers=owner).status_code == 422, body
    assert client.post("/api/x/post", json={"slug": "no-such-thing"}, headers=owner).status_code == 404


def test_wrong_tokens_lock_the_owner_endpoint(client, owner):
    wrong = {"Authorization": "Bearer nope"}
    for _ in range(auth.MAX_FAILURES):
        assert client.post("/api/x/post", json={"slug": "covariance"}, headers=wrong).status_code == 401
    # Locked: even the right token waits.
    assert client.post("/api/x/post", json={"slug": "covariance"}, headers=owner).status_code == 429


def test_throttle_forgets_old_failures():
    now = [0.0]
    t = auth.FailureThrottle(limit=2, window=10, clock=lambda: now[0])
    t.fail()
    t.fail()
    assert t.locked()
    now[0] = 11
    assert not t.locked()


def test_weak_or_placeholder_token_turns_owner_tools_off(client, owner, monkeypatch):
    for token in ("change-me", "short"):
        monkeypatch.setenv("FPG_ADMIN_TOKEN", token)
        get_settings.cache_clear()
        r = client.post("/api/x/post", json={"slug": "covariance"}, headers={"Authorization": f"Bearer {token}"})
        assert r.status_code == 503, token


def test_x_char_count_counts_links_as_23():
    assert x_char_count("hello") == 5
    assert x_char_count("see https://example.com/a/very/long/path/indeed") == 4 + 23
    assert x_char_count("line one\nhttps://example.com") == 9 + 23  # a link after a newline counts too
