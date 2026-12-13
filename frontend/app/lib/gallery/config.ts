/**
 * What the gallery contains, and the knobs for how it moves.
 *
 * The gallery is a tree: the hub shows one box per room, a room shows one
 * picture per group, and a group shows its concept cards. Add a concept by
 * putting its slug in a group; add a group or a room by adding an entry here.
 * Nothing else needs to change: the engine walks whatever tree this describes.
 */

export const TUNING = {
  /** Stepping into a level (hub → room, room → group) and, reversed, back out. Seconds. */
  enterSeconds: 1.2,
  /** One ease for the window growing AND the camera moving, so they read as one motion. */
  enterEase: 'power3.inOut',
  /** Hub labels fade out over this long at the start of entering a room. */
  chromeOutSeconds: 0.35,
  /** The room's title and close button fade in over this long at the end. */
  chromeInSeconds: 0.45,
  /** The entered box's outline fades over this last fraction of the enter (it shows the window growing). */
  outlineFadeFraction: 0.3,
  /** Peak blur (CSS px) on a window mid-transition; 0 turns it off. */
  blurPx: 5,
  /** Hovering a hub box or a group picture: the view inside wakes up (eases closer, follows the pointer). */
  liveInSeconds: 0.6,
  liveOutSeconds: 0.5,
  /** Seconds for the mouse parallax to cover ~63% of the way to the pointer (inside, and while peeking). */
  parallaxSeconds: 0.2,
  peekParallaxSeconds: 0.6,
  /** A hovered preview eases this fraction closer. */
  peekDolly: 0.05,
  /** Seconds for scroll travel down a corridor to settle. */
  travelSeconds: 0.35,
  /**
   * Depth fog, as view distances from the camera once inside [fully visible, gone].
   * Cards past the midpoint can't be clicked until you scroll closer, which keeps
   * long corridors from stacking cards behind each other.
   */
  fog: [13, 22.6] as [number, number],
  /** Cards dissolve as the camera passes them: [gone, fully visible]. */
  nearFade: [2.2, 3.8] as [number, number],
}

/** The idea a room's backdrop draws in dots (see backdrop.ts). */
export type Motif = 'bell' | 'scatter' | 'wave'

/** How a room lays out its group pictures. */
export type RoomLayoutKind = 'corridor' | 'regression'

export interface GroupDef {
  id: string
  label: string
  /** Concept slugs (content/concepts/<slug>.md), in order. */
  concepts: string[]
}

export interface RoomDef {
  id: string
  label: string
  course: string
  tagline: string
  /** The room's colour: its figures, scenes and lines on white paper. */
  accent: string
  /** The same colour lit up for dark surfaces (the black figure panel on explanation pages). */
  glow: string
  /** What its backdrop draws. */
  motif: Motif
  /** Letter in card numbers: I-01, R-01 … */
  prefix: string
  /** How its group pictures are arranged (a group's concept cards always sit in a flat grid). */
  layout: RoomLayoutKind
  groups: GroupDef[]
}

export const ROOMS: RoomDef[] = [
  {
    id: 'inference',
    label: 'Inference',
    course: 'STAT 305',
    tagline: 'Working backwards from data to the model that made it.',
    accent: '#1f3fae',
    glow: '#7d9bff',
    motif: 'bell',
    prefix: 'I',
    layout: 'corridor',
    groups: [
      { id: 'long-run', label: 'The Long Run', concepts: ['expected-value', 'law-of-large-numbers', 'central-limit-theorem'] },
      { id: 'likelihood', label: 'Likelihood', concepts: ['likelihood', 'maximum-likelihood', 'information'] },
      {
        id: 'estimates',
        label: 'Estimates & Intervals',
        concepts: ['unbiased-but-unlucky', 'bessel-correction', 'standard-error', 'confidence-intervals', 't-distribution'],
      },
      { id: 'bayes', label: 'Bayes', concepts: ['bayes-theorem', 'bayes-as-filtering', 'credible-vs-confidence'] },
      {
        id: 'testing',
        label: 'Testing',
        concepts: ['p-values', 'type-errors-and-power', 'gap-vs-rate', 'neyman-pearson', 'wilks-wald-score'],
      },
    ],
  },
  {
    id: 'relationships',
    label: 'Relationships',
    course: 'STAT 306',
    tagline: 'How one quantity moves with others, and how sure we can be.',
    accent: '#0f766e',
    glow: '#3ad6c2',
    motif: 'scatter',
    prefix: 'R',
    layout: 'regression',
    groups: [
      { id: 'fitting', label: 'Fitting a Line', concepts: ['covariance', 'least-squares', 'line-is-random'] },
      { id: 'how-sure', label: 'How Sure?', concepts: ['error-vs-residual', 'ci-vs-pi', 'f-test'] },
      { id: 'checking', label: 'Building & Checking', concepts: ['dummy-variables', 'leverage-seesaw', 'vif-overlap'] },
    ],
  },
  {
    id: 'foundations',
    label: 'Foundations',
    course: 'Toolbox',
    tagline: 'The probability and math tools the other rooms are built from.',
    accent: '#6b4fbb',
    glow: '#b49bff',
    motif: 'wave',
    prefix: 'F',
    layout: 'corridor',
    groups: [
      {
        id: 'distributions',
        label: 'Distributions',
        concepts: ['seen-vs-not-yet-seen', 'height-vs-area', 'stretching-a-distribution', 'distribution-family', 'waiting-and-streaks'],
      },
      {
        id: 'combining',
        label: 'Combining Chances',
        concepts: ['joint-and-conditional', 'adding-random-variables', 'two-kinds-of-average', 'moment-generating-function'],
      },
      {
        id: 'toolbox',
        label: 'Math Toolbox',
        concepts: ['taylor-series', 'limits-that-sneak-up', 'surfaces-and-derivatives', 'matrices-for-regression'],
      },
    ],
  },
]

export const findRoom = (id: string | undefined) => ROOMS.find((r) => r.id === id) ?? null

/**
 * Where a concept lives, and its number: numbers run through the whole room in
 * group order, so I-04 is the 4th concept in Inference. The gallery cards and
 * the article page both read this, so they can't disagree.
 */
export function placeOfConcept(slug: string): { room: RoomDef; group: GroupDef; number: number } | null {
  for (const room of ROOMS) {
    let n = 0
    for (const group of room.groups) {
      const i = group.concepts.indexOf(slug)
      if (i >= 0) return { room, group, number: n + i + 1 }
      n += group.concepts.length
    }
  }
  return null
}

export const conceptCount = (room: RoomDef) => room.groups.reduce((n, g) => n + g.concepts.length, 0)
export const ideas = (n: number) => `${n} ${n === 1 ? 'idea' : 'ideas'}`

// ---- The tree the engine walks ---------------------------------------------

export type LayoutKind = RoomLayoutKind | 'grid'

export interface GalleryNode {
  /** Route segments: ['inference'] or ['inference', 'testing']. */
  path: string[]
  /** path.join('/'): unique, used as a key. */
  key: string
  label: string
  /** The room's colour: its pixel-art ink, lines and backdrop on the white gallery. */
  accent: string
  motif: Motif
  /** How strongly its backdrop shows (a room's is the boldest). */
  backdrop: number
  /** Cards that lead deeper (shown as live pictures), or else concept cards. */
  children: GalleryNode[]
  concepts: string[]
  layout: LayoutKind
}

/** Rooms → groups → concepts as a uniform tree. Rooms use their own layout; groups lay concepts out as a grid. */
export function galleryTree(): GalleryNode[] {
  return ROOMS.map((room) => ({
    path: [room.id],
    key: room.id,
    label: room.label,
    accent: room.accent,
    motif: room.motif,
    backdrop: 1,
    layout: room.layout,
    concepts: [],
    children: room.groups.map((g) => ({
      path: [room.id, g.id],
      key: `${room.id}/${g.id}`,
      label: g.label,
      accent: room.accent,
      motif: room.motif,
      backdrop: 0.55,
      layout: 'grid',
      concepts: g.concepts,
      children: [],
    })),
  }))
}
