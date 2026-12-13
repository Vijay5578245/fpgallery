import { describe, expect, it } from 'vitest'
import { hexToRgb, withAlpha } from '~/lib/color'
import { chi2Cdf, integrate, normalCdf, normalPdf, normalQuantile, tCdf, tQuantile } from '~/lib/scenes/dist'
import { binomPmf, choose, fraction, linear, logGamma, rng } from '~/lib/scenes/math'

describe('distributions', () => {
  it('match textbook values', () => {
    expect(normalCdf(1.96)).toBeCloseTo(0.975, 4)
    expect(normalQuantile(0.975)).toBeCloseTo(1.96, 2)
    expect(tQuantile(0.975, 10)).toBeCloseTo(2.228, 2)
    expect(tCdf(0, 5)).toBeCloseTo(0.5, 6)
    expect(chi2Cdf(3.841, 1)).toBeCloseTo(0.95, 3) // the exact k = 1 form
    expect(chi2Cdf(5.991, 2)).toBeCloseTo(0.95, 3)
    expect(chi2Cdf(7.815, 3)).toBeCloseTo(0.95, 2)
  })

  it('densities integrate to 1', () => {
    expect(integrate((x) => normalPdf(x), -8, 8)).toBeCloseTo(1, 6)
    let total = 0
    for (let y = 0; y <= 1000; y++) total += binomPmf(y, 1000, 0.3)
    expect(total).toBeCloseTo(1, 6)
  })

  it('logGamma and choose agree with factorials', () => {
    expect(Math.exp(logGamma(6))).toBeCloseTo(120, 6)
    expect(choose(10, 3)).toBe(120)
  })
})

describe('helpers', () => {
  it('linear maps and inverts', () => {
    const f = linear([0, 10], [100, 200])
    expect(f(5)).toBe(150)
    expect(f.invert(150)).toBe(5)
  })

  it('rng is deterministic per seed', () => {
    const a = rng(7)
    const b = rng(7)
    const xs = Array.from({ length: 5 }, () => a())
    expect(xs).toEqual(Array.from({ length: 5 }, () => b()))
    expect(xs.every((x) => x >= 0 && x < 1)).toBe(true)
  })

  it('writes small fractions', () => {
    expect(fraction(-1 / 6)).toBe('−1/6')
    expect(fraction(5 / 6)).toBe('5/6')
    expect(fraction(2)).toBe('2')
    expect(fraction(Math.PI)).toBe('3.14')
  })

  it('reads hex colours', () => {
    expect(hexToRgb('#ff8000')).toEqual([1, 128 / 255, 0])
    expect(withAlpha('#1f3fae', 0.5)).toBe('rgba(31,63,174,0.5)')
    expect(() => hexToRgb('red')).toThrow()
  })
})
