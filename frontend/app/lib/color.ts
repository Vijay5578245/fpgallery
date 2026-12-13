/** Colour helpers shared by the gallery shaders, the figure panel and the scenes. */

/** `#rrggbb` → [r, g, b] in 0..1, the sRGB numbers as written (no colour-space conversion). */
export function hexToRgb(hex: string): [number, number, number] {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim())
  if (!m) throw new Error(`Not a #rrggbb colour: ${hex}`)
  const n = parseInt(m[1]!, 16)
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]
}

/** `#rrggbb` → `rgba(r,g,b,a)`, for canvas fills. */
export function withAlpha(hex: string, a: number): string {
  const [r, g, b] = hexToRgb(hex).map((v) => Math.round(v * 255))
  return `rgba(${r},${g},${b},${a})`
}
