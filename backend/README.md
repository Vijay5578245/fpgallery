# FPGallery API

FastAPI service that serves the concept notes, draws their figures and posts
to X. See the [project README](../README.md).

```
app/config.py    every setting the API reads from the environment
app/routes.py    the endpoints (all under /api)
app/auth.py      the owner token check and its lockout
app/content.py   reading content/concepts/*.md
app/figures.py   the matplotlib figures and their cache
app/x_post.py    posting to X
```
