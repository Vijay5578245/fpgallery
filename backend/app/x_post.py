"""Post a concept to X.

Needs these in backend/.env (from your X developer app, with write access):
    X_API_KEY, X_API_SECRET, X_ACCESS_TOKEN, X_ACCESS_TOKEN_SECRET

Without them, or with dry_run=True, nothing is sent and the post is only
previewed.
"""

from __future__ import annotations

import re
from dataclasses import asdict, dataclass
from pathlib import Path

from .config import XKeys

MAX_CHARS = 280
URL_CHARS = 23  # X counts every link as 23 characters
_URL = re.compile(r"https?://\S+")


@dataclass(frozen=True)
class PostResult:
    sent: bool
    text: str
    chars: int
    media: str | None
    tweet_id: str | None = None
    url: str | None = None
    reason: str | None = None

    def as_dict(self) -> dict:
        return asdict(self)


def x_char_count(text: str) -> int:
    """Approximate X's length rule: each http(s) link counts as 23, wherever it sits."""
    return len(_URL.sub("x" * URL_CHARS, text))


def post(text: str, image: Path | None, keys: XKeys | None, dry_run: bool) -> PostResult:
    chars = x_char_count(text)
    media = image.name if image else None
    if chars > MAX_CHARS:
        return PostResult(False, text, chars, media, reason=f"too long ({chars} > {MAX_CHARS})")
    if dry_run or keys is None:
        reason = "dry run" if dry_run else "X API keys not set in backend/.env"
        return PostResult(False, text, chars, media, reason=reason)

    import tweepy  # only needed when actually posting

    media_ids = None
    if image is not None:
        # Media upload still goes through the v1.1 endpoint in tweepy.
        auth = tweepy.OAuth1UserHandler(keys.api_key, keys.api_secret, keys.access_token, keys.access_token_secret)
        uploaded = tweepy.API(auth).media_upload(filename=str(image))
        media_ids = [uploaded.media_id]

    client = tweepy.Client(
        consumer_key=keys.api_key,
        consumer_secret=keys.api_secret,
        access_token=keys.access_token,
        access_token_secret=keys.access_token_secret,
    )
    response = client.create_tweet(text=text, media_ids=media_ids)
    tweet_id = str(response.data["id"])
    return PostResult(True, text, chars, media, tweet_id, f"https://x.com/i/status/{tweet_id}")
