"""Load concepts from Markdown files in content/concepts.

Each concept is one .md file with YAML front matter:

    ---
    title: Law of Large Numbers
    summary: One-line hook shown in the gallery.
    tags: [probability, convergence]
    tweet: Optional ready-made text for posting to X.
    ---
    Body in Markdown, math in $...$ or $$...$$.

The slug is the file name without .md. Its figure is the one registered under
the same slug in app.figures (if any). Where a concept sits in the gallery, and
its number there, is the frontend's job (lib/gallery/config.ts).
"""

from __future__ import annotations

import re
from dataclasses import dataclass, field
from pathlib import Path

import frontmatter

from .config import get_settings
from .figures import FIGURES

# Lowercase words joined by single dashes: the only shape a slug (or figure key) can take.
# Checked before any slug touches the file system, so "../" and friends never get that far.
SLUG_RE = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")


def is_slug(value: str) -> bool:
    return len(value) <= 80 and SLUG_RE.fullmatch(value) is not None


@dataclass(frozen=True)
class Concept:
    slug: str
    title: str
    summary: str
    body: str
    tags: list[str] = field(default_factory=list)
    tweet: str | None = None

    @property
    def figure(self) -> str | None:
        return self.slug if self.slug in FIGURES else None

    def card(self) -> dict:
        """The short form the gallery needs (no body)."""
        return {
            "slug": self.slug,
            "title": self.title,
            "summary": self.summary,
            "tags": self.tags,
            "figure_url": f"/api/figures/{self.figure}.png" if self.figure else None,
        }

    def full(self) -> dict:
        return {**self.card(), "body": self.body, "tweet": self.tweet}


def _load(path: Path) -> Concept:
    post = frontmatter.load(path)  # YAML is parsed with the safe loader
    meta = post.metadata
    tweet = meta.get("tweet")
    return Concept(
        slug=path.stem,
        title=str(meta.get("title", path.stem.replace("-", " ").title())),
        summary=str(meta.get("summary", "")),
        body=post.content,
        tags=[str(t) for t in meta.get("tags", [])],
        tweet=str(tweet) if tweet is not None else None,
    )


def _content_dir() -> Path:
    return get_settings().content_dir


def all_concepts() -> list[Concept]:
    """Every concept on disk, by slug.

    Reads on each call so edits to the .md files show up without a restart.
    """
    return [_load(p) for p in sorted(_content_dir().glob("*.md")) if is_slug(p.stem)]


def get_concept(slug: str) -> Concept | None:
    if not is_slug(slug):
        return None
    path = _content_dir() / f"{slug}.md"
    return _load(path) if path.is_file() else None
