/**
 * A 2D plot in SVG units: scales plus path builders. Every 2D scene uses this
 * so axes, curves and shaded areas look the same everywhere.
 */
import { linear } from './math'

export interface Pad { l: number; r: number; t: number; b: number }

export function plot(W: number, H: number, xd: [number, number], yd: [number, number], pad: Partial<Pad> = {}) {
  const p: Pad = { l: 40, r: 24, t: 24, b: 40, ...pad }
  const sx = linear(xd, [p.l, W - p.r])
  const sy = linear(yd, [H - p.b, p.t])
  const yClamp = (v: number) => Math.max(p.t - 40, Math.min(H + 40, sy(v)))

  /** Path of y = f(x) from a to b. Non-finite values break the line. */
  function fn(f: (x: number) => number, a = xd[0], b = xd[1], n = 200): string {
    let d = ''
    let pen = false
    for (let i = 0; i <= n; i++) {
      const x = a + ((b - a) * i) / n
      const y = f(x)
      if (!Number.isFinite(y)) { pen = false; continue }
      d += `${pen ? 'L' : 'M'}${sx(x).toFixed(1)},${yClamp(y).toFixed(1)}`
      pen = true
    }
    return d
  }

  /** Filled area between y = f(x) and y = base, from a to b. */
  function area(f: (x: number) => number, a: number, b: number, n = 120, base = 0): string {
    if (b <= a) return ''
    let d = `M${sx(a).toFixed(1)},${sy(base).toFixed(1)}`
    for (let i = 0; i <= n; i++) {
      const x = a + ((b - a) * i) / n
      const y = f(x)
      d += `L${sx(x).toFixed(1)},${yClamp(Number.isFinite(y) ? y : base).toFixed(1)}`
    }
    return d + `L${sx(b).toFixed(1)},${sy(base).toFixed(1)}Z`
  }

  /** Path through points given in data units. */
  function poly(pts: [number, number][]): string {
    return pts.map(([x, y], i) => `${i ? 'L' : 'M'}${sx(x).toFixed(1)},${yClamp(y).toFixed(1)}`).join('')
  }

  return { W, H, pad: p, xd, yd, sx, sy, fn, area, poly }
}

export type Plot = ReturnType<typeof plot>

/** Pointer position → data x (and y) inside an SVG with this plot. */
export function pointerData(svg: SVGSVGElement, e: PointerEvent, P: Plot) {
  const r = svg.getBoundingClientRect()
  const px = ((e.clientX - r.left) / r.width) * P.W
  const py = ((e.clientY - r.top) / r.height) * P.H
  return { x: P.sx.invert(px), y: P.sy.invert(py) }
}
