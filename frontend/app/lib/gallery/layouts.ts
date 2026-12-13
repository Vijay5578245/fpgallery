/**
 * Where a space puts its cards and its camera: the corridor / regression line
 * a room's group pictures hang along, and the flat grid of a group's concept
 * cards.
 *
 * Every layout looks down -z. Corridor and regression are tuned so cards don't
 * hide behind each other from the inside camera at any scroll position.
 */
import * as THREE from 'three'
import { hexToRgb } from '../color'
import type { LayoutKind } from './config'
import { lineFragment, lineVertex } from './shaders'

export const FOV = 35
const TAN = Math.tan(THREE.MathUtils.degToRad(FOV / 2))

export interface Placement {
  position: THREE.Vector3
  /** Rotation about the vertical axis, radians. Positive turns the card to face +x. */
  yaw: number
}

export interface SpaceLayout {
  /** Card height in world units. */
  cardHeight: number
  place(count: number): Placement[]
  /** Camera when seen through a window that is PEEK_REF_FRACTION of the screen. */
  peek: THREE.Vector3
  /** Camera once inside. */
  inside: THREE.Vector3
  /** z of the nearest cards; camera depth is eased relative to it. */
  front: number
  /**
   * Depth fog fades cards far down a path. A layout that's all in view at
   * once turns it off: on a narrow screen its camera backs far away to fit,
   * and fog would hide every card.
   */
  fog?: boolean
  /** Direction scrolling moves the camera (unit vector) and how far it can go. */
  travelDir: THREE.Vector3
  travel(count: number): number
  /** Parallax amplitude (world units) for a hovered preview and once inside. */
  parallaxPeek: THREE.Vector2
  parallaxInside: THREE.Vector2
  /** Optional: move the camera poses so `count` cards fit a screen of this aspect. */
  fit?(aspect: number, count: number): void
  /** Optional scenery; returns a per-frame update taking each card's opacity and the overall reveal. */
  decorate?(scene: THREE.Scene, placements: Placement[], accent: string): (alpha: number[], reveal: number) => void
}

/** Peek distances are tuned for a window this fraction of the screen. */
export const PEEK_REF_FRACTION = 0.3
const CONCEPT_CARD_HEIGHT = 1.45

/**
 * A helix down a corridor. Each card sits 70° further round an ellipse than
 * the last and one step deeper, so neighbours land on opposite sides.
 */
const CORRIDOR_GAP = 3.2
function corridor(): SpaceLayout {
  return {
    cardHeight: CONCEPT_CARD_HEIGHT,
    place: (count) =>
      Array.from({ length: count }, (_, i) => {
        const a = THREE.MathUtils.degToRad(195 - i * 70)
        const c = Math.cos(a)
        return {
          position: new THREE.Vector3(c * 2.8, Math.sin(a) * 1.4, -i * CORRIDOR_GAP),
          yaw: -Math.sign(c) * 0.35 * Math.abs(c), // turned toward the middle of the corridor
        }
      }),
    peek: new THREE.Vector3(0, 0.2, 23),
    inside: new THREE.Vector3(0, 0, 7.5),
    front: 0,
    travelDir: new THREE.Vector3(0, 0, -1),
    travel: (count) => Math.max(0, (count - 1) * CORRIDOR_GAP - 1.5),
    parallaxPeek: new THREE.Vector2(0.45, 0.28), // a hovered preview drifts gently, it doesn't swing
    parallaxInside: new THREE.Vector2(0.9, 0.5),
  }
}

/**
 * Cards strung along a tilted line, each pushed off it a little (alternating
 * above/below) like data around a regression line, with the fit drawn faintly.
 */
const REG = { dx: 2.5, dy: 0.85, gap: 2.0, res: 0.85 }
/** Point t steps along the line, centred on the first three cards. */
function regLine(t: number, count: number) {
  const c = Math.min(Math.max(count - 1, 0), 2) / 2
  return new THREE.Vector3((t - c) * REG.dx, (t - c) * REG.dy, -t * REG.gap)
}
function regression(): SpaceLayout {
  return {
    cardHeight: CONCEPT_CARD_HEIGHT,
    place: (count) =>
      Array.from({ length: count }, (_, i) => {
        const p = regLine(i, count)
        p.y += (i % 2 ? 1 : -1) * REG.res * (0.6 + 0.4 * Math.abs(Math.sin(i * 2.3)))
        return { position: p, yaw: -0.18 }
      }),
    peek: new THREE.Vector3(-0.2, 0.3, 24),
    inside: new THREE.Vector3(0.3, -0.45, 8.5), // a touch back and low, so the first picture's caption clears the hint
    front: 0,
    travelDir: new THREE.Vector3(REG.dx, REG.dy, -REG.gap).normalize(),
    travel: (count) => Math.max(0, (count - 1) * Math.hypot(REG.dx, REG.dy, REG.gap) - 2),
    parallaxPeek: new THREE.Vector2(0.45, 0.28), // a hovered preview drifts gently, it doesn't swing
    parallaxInside: new THREE.Vector2(0.9, 0.5),
    decorate(scene, placements, accent) {
      const n = Math.max(placements.length, 1)
      const lineMat = rawLine(accent)
      const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([regLine(-3, n), regLine(n + 3, n)]), lineMat)
      line.renderOrder = -1 // under the cards
      scene.add(line)
      const ticks = placements.map((p, i) => {
        const mat = rawLine(accent)
        const onLine = regLine(i, n)
        const geo = new THREE.BufferGeometry().setFromPoints([onLine, new THREE.Vector3(onLine.x, p.position.y, onLine.z)])
        const tick = new THREE.Line(geo, mat)
        tick.renderOrder = -1
        scene.add(tick)
        return mat
      })
      return (alpha, reveal) => {
        lineMat.uniforms.uOpacity!.value = 0.45 * reveal
        ticks.forEach((m, i) => (m.uniforms.uOpacity!.value = 0.55 * (alpha[i] ?? 0)))
      }
    },
  }
}

/** A line material that writes its sRGB colour straight out (see lineFragment). */
function rawLine(hex: string) {
  return new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Vector3(...hexToRgb(hex)) }, uOpacity: { value: 0 } },
    vertexShader: lineVertex,
    fragmentShader: lineFragment,
    transparent: true,
    depthWrite: false,
  })
}

/**
 * A group's concept cards: one tidy grid (a row of up to 3, else two rows,
 * the second centred; on a tall phone screen, two to a row), all in view at
 * once, nothing to scroll. The camera backs off just far enough for the grid
 * to fit the screen. fit() picks the columns, so call it before place().
 */
export const PICTURE_ASPECT = 1.6
const GRID = { dx: 3.05, dy: 2.5, h: 1.6 }
function grid(): SpaceLayout {
  let narrow = false
  const colsOf = (n: number) => (narrow ? Math.min(2, n) : n <= 3 ? n : Math.ceil(n / 2))
  return {
    cardHeight: GRID.h,
    fog: false,
    place(count) {
      const cols = colsOf(count)
      const rows = Math.ceil(count / cols)
      return Array.from({ length: count }, (_, i) => {
        const r = Math.floor(i / cols)
        const inRow = r < rows - 1 ? cols : count - cols * (rows - 1) // the last row may be short, and is centred
        const x = ((i % cols) - (inRow - 1) / 2) * GRID.dx
        // A little below centre, clear of the title.
        const y = ((rows - 1) / 2 - r) * GRID.dy - 0.3
        return { position: new THREE.Vector3(x, y, 0), yaw: -x * 0.035 }
      })
    },
    peek: new THREE.Vector3(0, -0.2, 30),
    inside: new THREE.Vector3(0, 0, 10),
    front: 0,
    travelDir: new THREE.Vector3(0, 0, -1),
    travel: () => 0,
    parallaxPeek: new THREE.Vector2(0.4, 0.25),
    parallaxInside: new THREE.Vector2(0.45, 0.28),
    fit(aspect, count) {
      narrow = aspect < 0.8
      const cols = colsOf(count)
      const rows = Math.ceil(count / cols)
      const gw = (cols - 1) * GRID.dx + GRID.h * PICTURE_ASPECT
      const gh = (rows - 1) * GRID.dy + GRID.h + 0.9
      const d = Math.max((gw + 1.6) / (2 * TAN * aspect), (gh + 2.6) / (2 * TAN), 6)
      this.inside.set(0, 0, d)
      // Hub boxes are narrower than the screen, so a single wide row needs to sit further back.
      this.peek.set(0, -0.2, d * (rows === 1 ? 3.5 : 2.9))
    },
  }
}

const LAYOUTS: Record<LayoutKind, () => SpaceLayout> = { corridor, regression, grid }

/** A fresh layout (some keep per-space state, like the grid's fitted camera). */
export const makeLayout = (kind: LayoutKind) => LAYOUTS[kind]()
