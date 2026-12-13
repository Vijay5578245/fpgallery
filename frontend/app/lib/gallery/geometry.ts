/** Screen-space shapes for the windows: hub boxes, their corners, and growing a window to the screen. */

export interface Rect {
  x0: number
  y0: number
  x1: number
  y1: number
}

/** Space between the hub headline's baseline area and the boxes, CSS px. */
export const HUB_HEADLINE_GAP = 36

/**
 * Where the hub boxes go, as a pure function of the screen and the number of
 * rooms: a row under the headline, or a stack on phones. On desktop the
 * headline and boxes are one block, sat a little above the middle of the
 * screen, and the boxes stop a bit taller than wide so they don't stretch.
 */
export function hubBoxes(w: number, h: number, count: number): Rect[] {
  if (count <= 0) return []
  if (w < 640) {
    const top = 150
    const gap = 12
    const bh = (h - 16 - top - gap * (count - 1)) / count
    return Array.from({ length: count }, (_, i) => ({ x0: 16, x1: w - 16, y0: top + i * (bh + gap), y1: top + i * (bh + gap) + bh }))
  }
  const side = 40
  const gap = 20
  const bw = (w - side * 2 - gap * (count - 1)) / count
  const headline = Math.min(72, Math.max(40, w * 0.046)) * 1.05 // .t-hero's line
  const top = 48 + headline + HUB_HEADLINE_GAP
  const room = h - side - top
  const bh = Math.min(room, bw * 1.1)
  const y0 = top + (room - bh) * 0.4
  return Array.from({ length: count }, (_, i) => ({ x0: side + i * (bw + gap), x1: side + i * (bw + gap) + bw, y0, y1: y0 + bh }))
}

/** Corner radius of the hub boxes (matches --radius-tile on desktop). */
export const hubCornerRadius = (w: number) => (w < 640 ? 18 : 24)

const CORNER_STEPS = 6
/** Most vertices a window polygon can have (a rounded rectangle). */
export const MAX_WINDOW_VERTS = 4 * (CORNER_STEPS + 1)

/** A rounded rectangle as a convex polygon, clockwise on screen (y down), flat [x, y, …]. */
export function roundRectPoly(r: Rect, radius: number): number[] {
  const rad = Math.min(radius, (r.x1 - r.x0) / 2, (r.y1 - r.y0) / 2)
  // Square (full screen): exactly the rectangle, so the hand-off to direct drawing stays pixel-identical.
  if (rad < 0.5) return [r.x0, r.y0, r.x1, r.y0, r.x1, r.y1, r.x0, r.y1]
  const pts: number[] = []
  const corners = [
    [r.x1 - rad, r.y0 + rad, -90],
    [r.x1 - rad, r.y1 - rad, 0],
    [r.x0 + rad, r.y1 - rad, 90],
    [r.x0 + rad, r.y0 + rad, 180],
  ] as const
  for (const [cx, cy, start] of corners) {
    for (let i = 0; i <= CORNER_STEPS; i++) {
      const a = ((start + (90 * i) / CORNER_STEPS) * Math.PI) / 180
      pts.push(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad)
    }
  }
  return pts
}

/** A window at progress t: its rectangle grown toward the w × h screen, corners squaring off on the way. */
export function grownWindow(r: Rect, radius: number, t: number, w: number, h: number): number[] {
  const grown = { x0: r.x0 * (1 - t), y0: r.y0 * (1 - t), x1: r.x1 + (w - r.x1) * t, y1: r.y1 + (h - r.y1) * t }
  return roundRectPoly(grown, radius * (1 - t))
}

export const inRect = (x: number, y: number, r: Rect) => x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1
