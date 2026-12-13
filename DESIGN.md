---
name: First Principles Gallery
description: Statistics as luminous halftone pixel art in a layered dark gallery, opening onto white paper for reading.
colors:
  stage: "#101012"
  tile: "#1c1c1e"
  picture: "#262629"
  hairline-dark: "rgb(255 255 255 / 0.1)"
  hairline-dark-hover: "rgb(255 255 255 / 0.32)"
  on-dark-secondary: "rgb(255 255 255 / 0.55)"
  link-on-dark: "#2997ff"
  danger-on-dark: "#ff6961"
  paper: "#ffffff"
  fill: "#f5f5f7"
  ink: "#1d1d1f"
  mute: "#6e6e73"
  faint: "#86868b"
  rule: "#d2d2d7"
  link: "#0066cc"
  danger: "#d70015"
  inference-accent: "#1f3fae"
  inference-glow: "#7d9bff"
  relationships-accent: "#0f766e"
  relationships-glow: "#3ad6c2"
  foundations-accent: "#6b4fbb"
  foundations-glow: "#b49bff"
  scene-truth: "#d97706"
  scene-error: "#e11d48"
  scene-possible: "#a1a1a6"
typography:
  hero:
    fontFamily: "-apple-system, BlinkMacSystemFont, Inter, Helvetica Neue, Arial, sans-serif"
    fontSize: "clamp(2.5rem, 4.6vw, 4.5rem)"
    fontWeight: 600
    lineHeight: 1.05
    letterSpacing: "-0.035em"
  title:
    fontFamily: "-apple-system, BlinkMacSystemFont, Inter, Helvetica Neue, Arial, sans-serif"
    fontSize: "clamp(2rem, 3.4vw, 3.25rem)"
    fontWeight: 600
    lineHeight: 1.08
    letterSpacing: "-0.03em"
  headline:
    fontFamily: "-apple-system, BlinkMacSystemFont, Inter, Helvetica Neue, Arial, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 600
    lineHeight: 1.17
    letterSpacing: "-0.02em"
  lead:
    fontFamily: "-apple-system, BlinkMacSystemFont, Inter, Helvetica Neue, Arial, sans-serif"
    fontSize: "1.3125rem"
    fontWeight: 400
    lineHeight: 1.38
    letterSpacing: "-0.016em"
  body:
    fontFamily: "-apple-system, BlinkMacSystemFont, Inter, Helvetica Neue, Arial, sans-serif"
    fontSize: "17px"
    fontWeight: 400
    lineHeight: 1.47
    letterSpacing: "-0.011em"
  small:
    fontFamily: "-apple-system, BlinkMacSystemFont, Inter, Helvetica Neue, Arial, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.43
    letterSpacing: "-0.006em"
  label:
    fontFamily: "-apple-system, BlinkMacSystemFont, Inter, Helvetica Neue, Arial, sans-serif"
    fontSize: "13px"
    fontWeight: 500
    letterSpacing: "-0.006em"
  prose:
    fontFamily: "Source Serif 4, ui-serif, Georgia, serif"
    fontSize: "1.1875rem"
    fontWeight: 400
    lineHeight: 1.65
    letterSpacing: "0em"
  prose-heading:
    fontFamily: "-apple-system, BlinkMacSystemFont, Inter, Helvetica Neue, Arial, sans-serif"
    fontSize: "1.75rem"
    fontWeight: 600
    lineHeight: 1.15
    letterSpacing: "-0.025em"
rounded:
  tile: "24px"
  tile-compact: "18px"
  card: "18px"
  pill: "999px"
spacing:
  gutter: "1rem"
  gutter-wide: "2.5rem"
  measure: "680px"
  scene-inset: "1.25rem"
  scene-inset-wide: "1.75rem"
components:
  hub-tile:
    backgroundColor: "{colors.tile}"
    rounded: "{rounded.tile}"
  picture-card:
    backgroundColor: "{colors.picture}"
  pointer-tag:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "0.5rem 0.8rem 0.5rem 0.9rem"
  close-button:
    textColor: "{colors.paper}"
    rounded: "{rounded.pill}"
    size: "36px"
  page-nav:
    backgroundColor: "{colors.stage}"
    textColor: "{colors.link-on-dark}"
    height: "3.25rem"
  dither-figure:
    backgroundColor: "{colors.tile}"
    rounded: "{rounded.card}"
  scene-frame:
    backgroundColor: "{colors.paper}"
    rounded: "{rounded.card}"
  scene-button:
    backgroundColor: "{colors.fill}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    height: "2rem"
    padding: "0 0.85rem"
  scene-button-primary:
    textColor: "{colors.paper}"
    rounded: "{rounded.pill}"
    height: "2rem"
    padding: "0 0.85rem"
---

# Design System: First Principles Gallery

## Overview

**Creative North Star: "The Lit Screen and the Paper"**

The gallery is a dark room of softly lit screens. Every figure is pixel art: a halftone of square dots whose size follows brightness, tinted with its room's glow, sitting on a three-step ladder of greys (stage, tile, picture). Hover, tap or keyboard focus resolves the dots into the crisp chart while a few bright pixels peel away. Chrome is Apple-quiet: system type, white on dark, hairlines, pill controls, nothing decorative. The art is the only loud thing.

Reading happens on paper. An explanation page opens on the same #101012 ground with a dark nav, title and the dithered figure, then the reading body switches to white paper with ink type, a serif measure and white interactive teaching scenes in the room's paper accent. Dark is for looking, white is for reading; the switch is a single hard band, never a gradient.

**Key Characteristics:**
- Three layered greys, not black-on-black: stage #101012, tile #1c1c1e, picture #262629.
- Halftone of square dots, 14 to 56 rows in steps of 7, cells never under 2.2 CSS px.
- Each room owns one colour in two forms: a glow for dark, an accent for paper.
- Labels live in hover tags and at tile feet; no captions, no eyebrows.
- Explanation pages: dark header band, then white reading paper.

## Colors

Near-neutral greys carry everything; the only colour is the current room's, lit for the dark world and deepened for paper.

### Primary (one per room, never mixed on one screen)
- **Inference Blue**: glow `inference-glow` for pixel art, lines and particles on dark; `inference-accent` for scenes, step labels and buttons on paper.
- **Relationships Teal**: `relationships-glow` on dark, `relationships-accent` on paper.
- **Foundations Violet**: `foundations-glow` on dark, `foundations-accent` on paper.
Source: `ROOMS[].glow` / `ROOMS[].accent` in `frontend/app/lib/gallery/config.ts`. The glow tints halftone dots with white highlights (`dotColour` in `shaders.ts`); the room backdrop motif (bell / scatter / wave, `backdrop.ts`, 72-row grid) uses it faintly.

### Neutral, dark world
- **Stage** (`stage`): the page, canvas clear colour, `html.dark-ground`, and `theme-color` on gallery routes. In `engine.ts` as linear-ish scalar `STAGE = 0.063`.
- **Tile** (`tile`): hub room tiles and the DitherFigure ground (`TILE = 0.11`).
- **Picture** (`picture`): group pictures and concept cards (`PICTURE_BG = 0.15`, `CARD_BASE` in `space.ts`). An opened picture's grey sinks to stage as it fills the screen.
- **Hairlines**: tiles 10% white, 32% on hover; cards a ~22% white edge drawn in the card shader; close button and dark nav 10 to 12%.
- **Secondary text on dark**: white at 55% (course, counts, taglines), 45% for hints and tags, 70% for the page lead.
- **Link on dark** (`link-on-dark`) for the page nav's back link and "Post to X"; **Danger on dark** (`danger-on-dark`) for load errors.

### Neutral, paper
- **Paper** (`paper`), **Ink** (`ink`), **Mute** (`mute`) labels, **Faint** (`faint`) ticks, **Rule** (`rule`) axes and hairlines, **Fill** (`fill`) ghost buttons, **Link** (`link`) prose links and the global focus ring, **Danger** (`danger`). Defined in `@theme` in `frontend/app/assets/css/main.css`.

### Scene semantics (paper only)
`frontend/app/lib/scenes/palette.ts`: ink = data we saw, `scene-truth` amber = the unknown truth (π, β, μ), `scene-error` rose = error or leftover, `scene-possible` grey = what could have happened, plus the room accent.

### Named Rules
**The Same Colour, Same Thing Rule.** In scenes a colour has one meaning on every page: amber is always the unknown truth, rose always error. Never reuse them decoratively.
**The Glow on Dark, Accent on Paper Rule.** A room's glow never appears on white, and its paper accent never on the dark stage.
**The Three Greys Rule.** Dark surfaces step stage, tile, picture. A card is always one step lighter than what it sits on.

## Typography

**Display / UI Font:** the platform sans (SF via `-apple-system`, Inter loaded as fallback)
**Reading Font:** Source Serif 4 (with ui-serif, Georgia)
**Mono:** ui-monospace, SF Mono (FPS readout only)

**Character:** SF with optical tracking does the looking; a calm serif does the reading. Bigger type gets tighter tracking and leading, small type looser.

### Hierarchy
- **Hero** (`.t-hero`): the hub headline and the explanation page title.
- **Title** (`.t-title`): room, group and opened-concept titles on the stage.
- **Headline** (`.t-headline`, 28px at sm+ on tiles): room names at the tile foot.
- **Lead** (`.t-lead`): concept summaries.
- **Body** (17px / 1.47): UI default.
- **Small** (`.t-small`): course lines, counts, card numbers (tabular), hints.
- **Label** (13px / 500): the pointer tag.
- **Prose** (`.prose-fp`): article body at 680px measure; `h2` in the sans at 1.75rem.

### Named Rules
**The Serif Is for Reading Rule.** Source Serif 4 appears only in the white reading body and scene captions. Everything on the dark stage is sans.

## Layout

The gallery is a fixed full-viewport WebGL stage (`GalleryStage.vue`). The hub shows one hero line and three equal tiles; rooms and groups place cards in 3D (corridor, regression, or grid layouts) with depth fog [13, 22.6] and near fade [2.2, 3.8] (`TUNING`). Chrome pins to the corners at the `gutter` (1rem), `gutter-wide` from 640px up (rem is 17px here: the root font size): title top-left, close button top-right, hint bottom-left, a 1px travel bar on the right edge (16px in, 52px at sm+) when a corridor scrolls.

The explanation page (`pages/c/[slug].vue`) is a column at `max-w-[680px]`: sticky dark nav (3.25rem, max-w-5xl), a dark header (hero title, lead, meta line, DitherFigure bleeding 5rem past the measure at sm+), then the white `bg-paper` band holding the article. Scenes also bleed `sm:-mx-20`.

## Elevation & Depth

Depth comes from tonal steps and real 3D space, not shadows. Cards are flat planes in a perspective scene; parallax, fog and the step-in transition (1.2s, `power3.inOut`, peak blur 5px) carry depth. Shadows exist only where a light object floats or paper lifts:

### Shadow Vocabulary
- **Pointer tag** (`0 6px 20px rgb(0 0 0 / 0.35)`): the light pill over the dark stage.
- **Scene frame** (`0 0 0 1px rgb(0 0 0 / 0.07), 0 12px 40px rgb(0 0 0 / 0.06)`): white scenes on white paper.
- **Inset hairline** (`inset 0 0 0 1px rgb(255 255 255 / 0.1–0.12)`): close button, DitherFigure.

### Named Rules
**The Tone Before Shadow Rule.** On dark, separate surfaces with the grey ladder and a white hairline; never with a drop shadow.

## Shapes

Continuous rounded rectangles, one radius per size of thing: hub tiles `tile` (`tile-compact` under 640px, `hubCornerRadius` in `geometry.ts`), figures and scenes `card`, 3D cards `CARD_RADIUS = 0.035` of card width (fading to square as a card fills the screen). Every control is a pill. Halftone dots are always square, softened by one pixel.

## Components

### Halftone Card (signature)
Square-dot halftone of the concept figure on `picture`, rows fitted live by `fitDots` (`DOT_ROWS 56`, `MIN_DOT_ROWS 14`, `DOT_STEP 7`, `DOT_PX 2.2`). Hover lifts it (spring 0.45s, bounce 0.12) and resolves cell by cell in random order (spring 0.7s), each cell flashing 35% of its glow; bright pixels peel off and settle back. Stepping into a level scatters the other cards into pixels (`scatter.ts`).

### DitherFigure
The page-level twin in 2D canvas (`components/DitherFigure.vue`): 64 rows on `tile` with a 10% inset hairline, `card` radius. Resolves in 0.7s on hover, tap or keyboard focus; focus ring 2px white at 70%, offset 4px.

### Hub Tile
`tile` fill, `tile` radius, hairline 10% to 32% on hover. Holds the room's backdrop motif and its live 3D view, which eases closer on hover. Room name (headline, white) and course line at the foot; a chevron slides in on hover.

### Pointer Tag
Light pill trailing the pointer (`PointerTag.vue`): white at 92%, ink label, lead and trail parts at black 45% with tabular numbers, small chevron. The only place cards get names while browsing.

### Close Button
36px pill, white 10% fill, 12% inset hairline, scale 1.06 and 16% fill on hover, ease `cubic-bezier(0.22, 1, 0.36, 1)`.

### Travel Bar
1px track at white 16%, a 6px white pill thumb at 75% opacity that widens to 8px and goes opaque on hover, drag or focus.

### Page Nav
Sticky, `stage` at 80% with backdrop blur, bottom hairline white 10%. Back link in `link-on-dark` with a chevron and the group name; a 2rem white-10% pill close button. Esc goes back.

### Scene Frame and Buttons (paper)
White frame, `card` radius, scene-frame shadow, footer split by a black 5% rule. Step line in the room accent (small, 500); serif caption; progress bar of 6px pills (accent done, #e5e5ea to come). Buttons are 2rem pills: ghost on `fill` (#e8e8ed hover), primary on the room accent with `brightness(1.08)` hover. `.kit-btn` in `main.css` is the same pill at weight 600 for in-scene actions.

## Do's and Don'ts

### Do:
- **Do** put new dark surfaces on the stage / tile / picture ladder, each one step lighter than its parent, with a white hairline (10%, 32% on hover).
- **Do** draw figures on dark as square-dot halftone in the room glow, keeping cells at least 2.2 CSS px and rows in steps of 7.
- **Do** resolve dithered art on hover, tap and keyboard focus alike.
- **Do** open reading pages on the dark ground and switch to white paper in one hard band where the article starts.
- **Do** keep controls as pills and type in the `.t-*` scale.

### Don't:
- **Don't** set a black card on the black stage; owner feedback rejected cards that disappear into the ground.
- **Don't** drop three dark boxes onto a white page; owner feedback called that contrast too strong.
- **Don't** add captions, eyebrows or kickers to cards; names go in the pointer tag and at tile feet.
- **Don't** use a room's glow on paper or its paper accent on the stage.
- **Don't** use drop shadows to separate dark surfaces.
