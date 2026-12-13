# FPGallery: First Principles

A gallery of the statistics concepts I understand from first principles. Each
concept is a picture in a 3D gallery; clicking it opens the explanation.

```
content/concepts/   one Markdown file per concept  ← this is the notebook
backend/            FastAPI: serves concepts, draws figures, posts to X
frontend/           Nuxt + Tailwind + three.js + GSAP gallery
```

## Run it

Needs Node 20+ and [uv](https://docs.astral.sh/uv/).

```bash
./dev.sh                 # backend on :8000, frontend on :3000
```

Or separately:

```bash
cd backend  && uv run uvicorn app.main:app --reload --port 8000
cd frontend && npm run dev
```

Open http://localhost:3000. The frontend forwards `/api/**` to the backend, so
the browser only ever talks to one origin.

First time on a new machine: `cd backend && uv sync`, `cd frontend && npm install`,
and copy `backend/.env.example` to `backend/.env`.

## Add a concept

1. Write `content/concepts/<slug>.md`:

   ```markdown
   ---
   title: Standard Error
   summary: One line shown in the gallery.
   tags: [estimation]
   tweet: "Optional X post text. {link} becomes the page link."
   ---
   Explanation in Markdown. Math in $inline$ or $$display$$.
   ```

2. Draw its picture: add a function named after the slug (dashes → underscores)
   to `backend/app/figures.py`, decorated with `@figure`.
3. Put the slug in a group in `frontend/app/lib/gallery/config.ts`. That file
   is the whole gallery: rooms → groups → concepts. Card numbers (I-04 …)
   follow its order. A new group or room is just a new entry there.
4. Refresh the page. Content is read from disk on each request.

### How the gallery works

`frontend/app/lib/gallery/`:

| File | What it does |
|---|---|
| `config.ts` | The tree (rooms → groups → concepts) and the motion knobs (`TUNING`) |
| `engine.ts` | The one WebGL canvas: levels, windows, stepping in and out, input |
| `space.ts` | One level's 3D scene: its cards, camera and hover/open behaviour |
| `layouts.ts` | Where cards go: a room's corridor or regression line of group pictures, a group's grid of concepts |
| `scatter.ts` | The other cards breaking into pixels while you step into one (and flying back together) |
| `geometry.ts`, `cards.ts`, `shaders.ts`, `spring.ts` | Window shapes, card textures, GLSL, springs |

Every level is a 3D space seen through a window: a room through its box on the
hub, a group through its picture in the room (the picture is the group itself,
rendered live). Stepping in grows the window to the screen; stepping out is the
same tween reversed. The engine walks whatever tree `config.ts` describes, so a
deeper level needs no new engine code. `components/gallery/GalleryStage.vue`
turns the route (`/s/<room>/<group>?c=<slug>`) into a view for the engine.

### Animations

Put a line `::scene <name>` anywhere in the Markdown to place an interactive
animation there. Scenes live in `frontend/app/components/scenes/` and are listed
by file name: `LeastSquares.vue` is `::scene least-squares`, so adding a scene
is adding a file (`Scene*.vue` files are building blocks, not scenes). Each one wraps its picture in
`SceneFrame` (caption + Back/Next steps) and uses the shared colours in
`lib/scenes/palette.ts`: ink = data, accent = model, amber = unknown truth,
rose = error, grey = what could have happened. 3D scenes use
`lib/scenes/stage3d.ts`. A page with a scene skips the still figure on top
(the gallery card still uses it). The plan for every page is in Obsidian:
`Projects/Gallery/Animation Plan.md`.

Figures are cached in `backend/.cache/figures/<version>/`, where the version is
a hash of `figures.py`: change any figure and every figure is redrawn on its
next request. There is nothing to clear by hand.

## Post to X (owner only)

Open http://localhost:3000/compose and paste `FPG_ADMIN_TOKEN` from
`backend/.env` once (the browser remembers it). **Preview** never sends. The
token must be at least 24 characters (`.env.example` shows how to make one);
ten wrong tokens in a minute lock the endpoint for a minute.

To actually post, create an app at developer.x.com with read and write
permission and put its four keys in `backend/.env`:
`X_API_KEY`, `X_API_SECRET`, `X_ACCESS_TOKEN`, `X_ACCESS_TOKEN_SECRET`.
Until then, posting stays in preview mode.

## Tests

```bash
cd backend  && uv run pytest     # API: content, figures, owner auth, security headers
cd frontend && npx vitest run    # routing, geometry, maths, Markdown safety, tree ↔ notes ↔ scenes
```

The frontend tests use Vitest, which isn't a dev dependency yet
(`npm install -D vitest` in `frontend/` first).
The WebGL gallery and the scenes are checked by hand in the browser.

## Security

- The API checks every slug against `^[a-z0-9]+(-[a-z0-9]+)*$` before it
  touches the disk, validates request bodies, sends `nosniff` / no-framing /
  `default-src 'none'` headers, and hides its docs unless `FPG_DEBUG=1`.
- The owner endpoint needs a long bearer token (constant-time compare, lockout
  after repeated misses) and is off entirely with a weak or placeholder token.
- Markdown is rendered with raw HTML escaped, only safe link targets kept, and
  KaTeX untrusted, so a bad note can't inject script.
- The site sends standard security headers everywhere and, in production
  builds, a Content Security Policy (`frontend/nuxt.config.ts`).
- Secrets live only in `backend/.env`, which git ignores.

## License

MIT, see [LICENSE](LICENSE).
