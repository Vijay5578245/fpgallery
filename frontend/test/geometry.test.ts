import { describe, expect, it } from 'vitest'
import { MAX_WINDOW_VERTS, grownWindow, hubBoxes, roundRectPoly } from '~/lib/gallery/geometry'

const SCREENS = [[1512, 803], [1920, 1080], [1024, 700], [390, 844], [640, 480]] as const

describe('hubBoxes', () => {
  it('fits every box on screen without overlapping', () => {
    for (const [w, h] of SCREENS) {
      const boxes = hubBoxes(w, h, 3)
      expect(boxes).toHaveLength(3)
      for (const b of boxes) {
        expect(b.x0).toBeGreaterThanOrEqual(0)
        expect(b.x1).toBeLessThanOrEqual(w)
        expect(b.y1).toBeLessThanOrEqual(h)
        expect(b.x1).toBeGreaterThan(b.x0)
        expect(b.y1).toBeGreaterThan(b.y0)
      }
      for (let i = 1; i < boxes.length; i++) {
        const a = boxes[i - 1]!
        const b = boxes[i]!
        expect(a.x1 <= b.x0 || a.y1 <= b.y0).toBe(true)
      }
    }
  })

  it('handles no rooms', () => {
    expect(hubBoxes(1000, 800, 0)).toEqual([])
  })
})

describe('window polygons', () => {
  it('a rounded rectangle never has more vertices than the portal buffer holds', () => {
    const poly = roundRectPoly({ x0: 0, y0: 0, x1: 300, y1: 200 }, 24)
    expect(poly.length / 2).toBeLessThanOrEqual(MAX_WINDOW_VERTS)
  })

  it('a square corner is exactly the rectangle', () => {
    expect(roundRectPoly({ x0: 1, y0: 2, x1: 3, y1: 4 }, 0)).toEqual([1, 2, 3, 2, 3, 4, 1, 4])
  })

  it('a fully grown window is the whole screen', () => {
    expect(grownWindow({ x0: 40, y0: 200, x1: 500, y1: 700 }, 24, 1, 1512, 803)).toEqual([0, 0, 1512, 0, 1512, 803, 0, 803])
  })
})
