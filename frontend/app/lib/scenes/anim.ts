/** Animation helpers for scenes: a frame callback and tweens that clean up on unmount. */
import gsap from 'gsap'

/** Run `fn(dt)` every frame while the scene is mounted (dt in seconds, capped). */
export function useTicker(fn: (dt: number) => void) {
  const cb = (_t: number, deltaMs: number) => fn(Math.min(deltaMs, 100) / 1000)
  onMounted(() => gsap.ticker.add(cb))
  onBeforeUnmount(() => gsap.ticker.remove(cb))
}

/** gsap.to that overwrites earlier tweens on the same target and dies with the scene. */
export function useTweens() {
  const targets = new Set<object>()
  onBeforeUnmount(() => targets.forEach((t) => gsap.killTweensOf(t)))
  return function to(target: object, vars: gsap.TweenVars) {
    targets.add(target)
    return gsap.to(target, { duration: 1, ease: 'power2.inOut', overwrite: 'auto', ...vars })
  }
}
