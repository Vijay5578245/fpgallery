/** Small numeric helpers the scenes share. */

/** Linear map from a domain to a range (like d3.scaleLinear, without the dependency). */
export function linear([d0, d1]: [number, number], [r0, r1]: [number, number]) {
  const k = (r1 - r0) / (d1 - d0)
  const f = (v: number) => r0 + (v - d0) * k
  f.invert = (p: number) => d0 + (p - r0) / k
  return f as ((v: number) => number) & { invert: (p: number) => number }
}

export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t

export function choose(n: number, k: number): number {
  let r = 1
  for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i
  return r
}

export function binomPmf(y: number, n: number, p: number): number {
  if (y < 0 || y > n) return 0
  if (p <= 0) return y === 0 ? 1 : 0
  if (p >= 1) return y === n ? 1 : 0
  // log space, so n = 1000 doesn't overflow
  return Math.exp(logGamma(n + 1) - logGamma(y + 1) - logGamma(n - y + 1) + y * Math.log(p) + (n - y) * Math.log(1 - p))
}

/** Beta function via log-gamma (Lanczos), good enough for drawing. */
export function logGamma(z: number): number {
  const g = 7
  const c = [
    0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059,
    12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7,
  ]
  if (z < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * z)) - logGamma(1 - z)
  z -= 1
  let x = c[0]!
  for (let i = 1; i < g + 2; i++) x += c[i]! / (z + i)
  const t = z + g + 0.5
  return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(x)
}

export function betaPdf(x: number, a: number, b: number): number {
  if (x <= 0 || x >= 1) return 0
  const logB = logGamma(a) + logGamma(b) - logGamma(a + b)
  return Math.exp((a - 1) * Math.log(x) + (b - 1) * Math.log(1 - x) - logB)
}

/** Deterministic random numbers, so a scene looks the same every visit until "run again". */
export function rng(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = s
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Fraction with a small denominator, for labels like −1/6. */
export function fraction(v: number, maxDen = 12): string {
  for (let d = 1; d <= maxDen; d++) {
    const n = Math.round(v * d)
    if (Math.abs(n / d - v) < 1e-6) {
      if (d === 1) return String(n).replace('-', '−')
      return `${n < 0 ? '−' : ''}${Math.abs(n)}/${d}`
    }
  }
  return v.toFixed(2).replace('-', '−')
}
