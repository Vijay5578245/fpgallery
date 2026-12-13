/**
 * A damped spring toward a target, set up the way Apple describes springs:
 * by how long it takes to settle (`duration`, seconds) and how much it
 * overshoots (`bounce`, 0 = none, settles as fast as possible without
 * overshooting). Unlike a fixed tween, changing the target mid-flight keeps the
 * current velocity, so interrupted motion carries on smoothly instead of
 * restarting: the "interruptible and redirectable" part of fluid interfaces.
 *
 *   stiffness = (2π / duration)²,  damping = 4π (1 − bounce) / duration,  mass = 1
 */
export interface SpringOptions {
  duration?: number
  bounce?: number
}

export class Spring {
  value: number
  target: number
  velocity = 0
  private stiffness = 0
  private damping = 0

  constructor(value = 0, options: SpringOptions = {}) {
    this.value = this.target = value
    this.configure(options)
  }

  configure({ duration = 0.5, bounce = 0 }: SpringOptions) {
    this.stiffness = (2 * Math.PI / duration) ** 2
    this.damping = (4 * Math.PI * (1 - bounce)) / duration
  }

  /** Jump straight to a value, at rest (no animation). */
  snap(value: number) {
    this.value = this.target = value
    this.velocity = 0
  }

  /** Advance by dt seconds. Sub-stepped so a long frame can't make it unstable. */
  step(dt: number): number {
    if (this.settled) return this.value
    const n = Math.max(1, Math.ceil(dt * 240))
    const h = dt / n
    for (let i = 0; i < n; i++) {
      const accel = -this.stiffness * (this.value - this.target) - this.damping * this.velocity
      this.velocity += accel * h
      this.value += this.velocity * h
    }
    if (this.settled) this.snap(this.target)
    return this.value
  }

  get settled(): boolean {
    return Math.abs(this.value - this.target) < 1e-4 && Math.abs(this.velocity) < 1e-4
  }
}
