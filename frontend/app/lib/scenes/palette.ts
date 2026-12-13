/**
 * Same colour = same thing, on every page (Animation Plan, "rules").
 * The space accent is passed in per page; everything else is fixed.
 */
export const INK = '#1d1d1f' // data we actually saw
export const AMBER = '#d97706' // the unknown truth: π, β, μ
export const ROSE = '#e11d48' // error, leftover, what's wrong
export const GREY = '#a1a1a6' // what could have happened
export const SOFT = '#d2d2d7' // hairlines, axes
export const MUTE = '#6e6e73' // labels

export const DEFAULT_ACCENT = '#1f3fae'

/** `#rrggbb` → `rgba(r,g,b,a)`, for canvas fills. */
export { withAlpha as alpha } from '../color'
