from app import figures

PNG = b"\x89PNG\r\n\x1a\n"


def test_health_counts_concepts(client):
    body = client.get("/api/health").json()
    assert body["ok"] is True
    assert body["concepts"] >= 1


def test_list_has_cards_with_figure_urls(client):
    cards = client.get("/api/concepts").json()
    assert [c["slug"] for c in cards] == sorted(c["slug"] for c in cards)
    assert all("body" not in c for c in cards)
    assert all(c["figure_url"] == f"/api/figures/{c['slug']}.png" for c in cards)


def test_read_concept(client):
    body = client.get("/api/concepts/law-of-large-numbers").json()
    assert "Chebyshev" in body["body"]
    assert body["tags"] and all(isinstance(t, str) for t in body["tags"])


def test_unknown_and_malformed_slugs_are_404(client):
    for slug in ("nope", "..%2F..%2Fpyproject", "Law-Of-Large-Numbers", "a--b", "-a", "a" * 81, "%2Fetc%2Fpasswd"):
        r = client.get(f"/api/concepts/{slug}")
        assert r.status_code in (404, 422), slug


def test_every_registered_figure_renders(client):
    for key in figures.FIGURES:
        r = client.get(f"/api/figures/{key}.png")
        assert r.status_code == 200, key
        assert r.content[:8] == PNG, key


def test_unknown_figure_is_404_and_refresh_is_gone(client):
    assert client.get("/api/figures/nope.png").status_code == 404
    assert client.get("/api/figures/..%2Fmain.png").status_code == 404
    # ?refresh used to let anyone force a redraw; the cache now versions itself.
    r = client.get("/api/figures/covariance.png?refresh=1")
    assert r.status_code == 200


def test_figures_revalidate_with_etag(client):
    first = client.get("/api/figures/covariance.png")
    etag = first.headers["etag"]
    assert figures.figures_version() in etag
    assert first.headers["cache-control"] == "no-cache"
    again = client.get("/api/figures/covariance.png", headers={"If-None-Match": etag})
    assert again.status_code == 304
    assert again.content == b""


def test_figure_cache_is_versioned(client, tmp_path):
    client.get("/api/figures/covariance.png")
    root = tmp_path / "figures"
    assert (root / figures.figures_version() / "covariance.png").is_file()
    assert not list(root.glob(f"{figures.figures_version()}/*.tmp"))  # no half-written files left


def test_security_headers(client):
    r = client.get("/api/concepts")
    assert r.headers["x-content-type-options"] == "nosniff"
    assert r.headers["x-frame-options"] == "DENY"
    assert "default-src 'none'" in r.headers["content-security-policy"]


def test_docs_are_off_by_default(client):
    assert client.get("/docs").status_code == 404
    assert client.get("/openapi.json").status_code == 404


def test_every_figure_belongs_to_a_concept(client):
    slugs = {c["slug"] for c in client.get("/api/concepts").json()}
    assert set(figures.FIGURES) <= slugs
