---
version: 1
slug: "frontend-app-components-gallery-gallerystage-vue"
primary_target: "frontend/app/components/gallery/GalleryStage.vue"
related_targets: ["frontend/app/pages/c/[slug].vue"]
---

# Gallery (hub, rooms, groups, concept pages)

Mode: Experience. Audience: the owner and their X followers. Job: wander the gallery, open an idea, work its animation.
Constraints: keep all current behaviour, motion and copy; Apple restraint; labels as hover tags.
Pinned by the owner (quoted): "the main thing of the design will be the digital art ... and the same time ... keep the simplistic Apple feeling"; card art "Dither at rest, sharp on hover"; reach "Everywhere".

## Direction contract

TRIAL (2026-12-08, owner: "it looks too greyish now, maybe just switch back to white theme, but add some dark components into it to make it more apple like. Black and bold things, try it out"): the gallery is now white paper (#fff stage, #f5f5f7 tiles and cards, ink-dot print halftone in each room's accent), with bold black accents: black Explore pills on hub tiles, black close buttons, black hover pill, black travel thumb, and a near-black DitherFigure panel on explanation pages. The dark-world notes below are the previous version; rewrite them if the owner keeps this.

THESIS: Statistics as luminous pixel art in a layered dark gallery, with white paper only where the reading starts. Refuses the category default of white cards with flat charts.

OWN-WORLD: A dark world in three layers, like a good dark UI. The stage and hub page are #101012. Hub tiles are #1c1c1e with a 10% white hairline (32% on hover). Pictures and concept cards are #262629 with a ~22% white edge hairline. Every figure is a halftone of square dots, dot size from brightness, tinted with a luminous version of its room colour (Inference #7d9bff, Relationships #3ad6c2, Foundations #b49bff), with white highlights. Halftone cells stay at least ~2.2 CSS px on screen (14–56 rows, in steps of 7). Each room has a faint dot motif behind its cards (bell / points around a line / wave). Explanation pages open on the same #101012 ground with a dark nav, then switch to white paper (#fff, ink #1d1d1f) for the reading body. System SF type, white on dark, ink on white. Hairlines; no glass decoration, no eyebrows, no captions (hover tags only).
Why dark, not white paper (owner feedback, 2026-12-08): "the cards … are not visible because the background is black and then the card is black as well … check out how to do good design on dark theme" and "for the main menu … the contrast is a bit too strong. You have a white background and immediately three black box".

STORY: The visitor sees three softly lit tiles of glowing pixel art on a dark page. They step into one, and every figure stays a dot grid until hovered, when it resolves into the crisp chart as pixels peel away. Opening it leads to a page that starts on the same dark ground and art (hover, tap or keyboard focus resolves it), then opens into white paper for reading.

FIRST VIEWPORT: Hub: one large white headline on #101012, three #1c1c1e tiles beneath at equal width, each showing its room's dot motif and its spiral or line of pixel-art cards, room name and course in white at the tile foot.

FORM: Pinned direction (no roll): layered dark screens of halftone pixel art with Apple restraint. seed: none (pinned) "the main thing of the design will be the digital art ... keep the simplistic Apple feeling"; experience pinned by the owner: "Dither at rest, sharp on hover". Signature interaction: hover resolves dither into the crisp figure, pixels peeling off; stepping in scatters the other cards into pixels.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
