import { describe, expect, it } from 'vitest'
import { Spring } from '~/lib/gallery/spring'

const run = (s: Spring, seconds: number, dt = 1 / 60) => {
  let peak = s.value
  for (let t = 0; t < seconds; t += dt) peak = Math.max(peak, s.step(dt))
  return peak
}

describe('Spring', () => {
  it('settles exactly on its target, without overshoot when bounce is 0', () => {
    const s = new Spring(0, { duration: 0.5 })
    s.target = 1
    const peak = run(s, 2) // `duration` is the perceived settle time; the last 0.01% takes a little longer
    expect(s.settled).toBe(true)
    expect(s.value).toBe(1)
    expect(peak).toBeLessThanOrEqual(1 + 1e-6)
  })

  it('overshoots a little with bounce', () => {
    const s = new Spring(0, { duration: 0.5, bounce: 0.3 })
    s.target = 1
    expect(run(s, 2)).toBeGreaterThan(1.01)
  })

  it('stays stable through a long frame (a tab switch)', () => {
    const s = new Spring(0, { duration: 0.2 })
    s.target = 1
    s.step(0.1)
    s.step(0.1)
    expect(Number.isFinite(s.value)).toBe(true)
    expect(Math.abs(s.value - 1)).toBeLessThan(0.2)
  })
})
