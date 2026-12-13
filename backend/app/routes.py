"""The API's endpoints, all under /api."""

from __future__ import annotations

import logging
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Path, Request, Response, status
from fastapi.responses import FileResponse
from pydantic import BaseModel, ConfigDict, Field

from . import content, figures, x_post
from .auth import require_owner
from .config import Settings, get_settings

log = logging.getLogger("fpgallery")
router = APIRouter(prefix="/api")

Slug = Annotated[str, Path(max_length=80)]
SettingsDep = Annotated[Settings, Depends(get_settings)]


def _not_found(what: str) -> HTTPException:
    return HTTPException(status.HTTP_404_NOT_FOUND, f"No such {what}")


@router.get("/health")
def health() -> dict:
    return {"ok": True, "concepts": len(content.all_concepts())}


@router.get("/concepts")
def list_concepts() -> list[dict]:
    return [c.card() for c in content.all_concepts()]


@router.get("/concepts/{slug}")
def read_concept(slug: Slug) -> dict:
    concept = content.get_concept(slug)
    if concept is None:
        raise _not_found("concept")
    return concept.full()


@router.get("/figures/{key}.png", response_model=None)
def read_figure(key: Slug, request: Request, settings: SettingsDep) -> Response:
    if not content.is_slug(key) or key not in figures.FIGURES:
        raise _not_found("figure")
    # The URL never changes, so browsers revalidate (no-cache) and get a 304
    # until the figure code changes (the ETag carries the figures' version).
    etag = f'"{figures.figures_version()}-{key}"'
    headers = {"ETag": etag, "Cache-Control": "no-cache"}
    if request.headers.get("if-none-match") == etag:
        return Response(status_code=status.HTTP_304_NOT_MODIFIED, headers=headers)
    path = figures.figure_png(key, settings.cache_dir)
    if path is None:
        raise _not_found("figure")
    return FileResponse(path, media_type="image/png", headers=headers)


# ---- Owner only: post to X -----------------------------------------------------


class PostRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    slug: str = Field(pattern=content.SLUG_RE.pattern, max_length=80)
    text: str | None = Field(default=None, max_length=2000)
    include_figure: bool = True
    dry_run: bool = True


@router.post("/x/post", dependencies=[Depends(require_owner)])
def post_to_x(req: PostRequest, settings: SettingsDep) -> dict:
    concept = content.get_concept(req.slug)
    if concept is None:
        raise _not_found("concept")

    text = req.text or concept.tweet or f"{concept.title}: {concept.summary}"
    text = text.replace("{link}", f"{settings.site_url}/c/{concept.slug}")
    image = figures.figure_png(concept.figure, settings.cache_dir) if req.include_figure and concept.figure else None

    try:
        result = x_post.post(text, image, settings.x_keys, dry_run=req.dry_run)
    except Exception as exc:  # the X API said no: tell the owner why
        log.exception("Posting to X failed")
        raise HTTPException(status.HTTP_502_BAD_GATEWAY, f"X rejected the post: {exc}") from exc
    return result.as_dict()
