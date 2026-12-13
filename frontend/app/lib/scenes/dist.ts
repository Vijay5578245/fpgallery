/** Distributions and small numerics the scenes share. */
import { logGamma } from './math'

export const SQRT2PI = Math.sqrt(2 * Math.PI)

export const normalPdf = (x: number, mu = 0, sd = 1) => Math.exp(-0.5 * ((x - mu) / sd) ** 2) / (sd * SQRT2PI)

/** Abramowitz–Stegun 7.1.26, |error| < 1.5e-7. */
export function erf(x: number): number {
  const s = Math.sign(x)
  const a = Math.abs(x)
  const t = 1 / (1 + 0.3275911 * a)
  const y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-a * a)
  return s * y
}
export const normalCdf = (x: number, mu = 0, sd = 1) => 0.5 * (1 + erf((x - mu) / (sd * Math.SQRT2)))

export const gammaPdf = (x: number, shape: number, rate = 1) =>
  x <= 0 ? (x === 0 && shape === 1 ? rate : 0) : Math.exp(shape * Math.log(rate) + (shape - 1) * Math.log(x) - rate * x - logGamma(shape))
export const chi2Pdf = (x: number, k: number) => gammaPdf(x, k / 2, 0.5)
export const tPdf = (x: number, df: number) =>
  Math.exp(logGamma((df + 1) / 2) - logGamma(df / 2) - 0.5 * Math.log(df * Math.PI) - ((df + 1) / 2) * Math.log(1 + (x * x) / df))

export const poissonPmf = (k: number, mu: number) => Math.exp(k * Math.log(mu) - mu - logGamma(k + 1))

/** Simpson's rule (n even). */
export function integrate(f: (x: number) => number, a: number, b: number, n = 400): number {
  if (b <= a) return 0
  const h = (b - a) / n
  let s = f(a) + f(b)
  for (let i = 1; i < n; i++) s += (i % 2 ? 4 : 2) * f(a + i * h)
  return (s * h) / 3
}

/** Root of an increasing function g on [lo, hi] (bisection). */
export function solve(g: (x: number) => number, lo: number, hi: number, it = 60): number {
  for (let i = 0; i < it; i++) {
    const m = (lo + hi) / 2
    if (g(m) < 0) lo = m
    else hi = m
  }
  return (lo + hi) / 2
}

export const normalQuantile = (p: number) => solve((x) => normalCdf(x) - p, -10, 10)
export const tCdf = (x: number, df: number) =>
  x >= 0 ? 0.5 + integrate((u) => tPdf(u, df), 0, x, 400) : 0.5 - integrate((u) => tPdf(u, df), 0, -x, 400)
export const tQuantile = (p: number, df: number) => solve((x) => tCdf(x, df) - p, -60, 60, 50)
export function chi2Cdf(x: number, k: number): number {
  if (x <= 0) return 0
  // k = 1 has a spike at 0 that numeric integration can't handle: use the exact forms.
  if (k === 1) return erf(Math.sqrt(x / 2))
  if (k === 2) return 1 - Math.exp(-x / 2)
  return integrate((u) => chi2Pdf(u, k), 0, x, 600)
}

/** Standard normal draw from a uniform generator (Box–Muller). */
export function randn(rand: () => number): number {
  const u = Math.max(rand(), 1e-12)
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rand())
}

export const mean = (a: number[]) => a.reduce((s, v) => s + v, 0) / a.length
export const sum = (a: number[]) => a.reduce((s, v) => s + v, 0)
export const range = (n: number, start = 0) => Array.from({ length: n }, (_, i) => start + i)
