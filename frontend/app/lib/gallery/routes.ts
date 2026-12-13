/**
 * The route is the gallery's state. These turn a URL into what the canvas
 * should show, and back, with no Vue or three.js involved:
 *
 *   /                          the hub
 *   /s/<room>[/<group>]        a room or a group
 *   /s/<room>/<group>?c=<slug> a group with one concept card open
 *   anything else              a page drawn over the gallery (explanations, /compose)
 */

export type View =
  | { kind: 'hub' }
  | { kind: 'space'; path: string[]; concept: string | null }
  | { kind: 'page' }

/** A segment as typed in the URL, decoded; null if it's malformed (a stray %). */
function decode(segment: string): string | null {
  try {
    return decodeURIComponent(segment)
  } catch {
    return null
  }
}

export function viewOf(path: string, query: Record<string, unknown>): View {
  if (path === '/' || path === '') return { kind: 'hub' }
  const m = /^\/s\/(.+?)\/?$/.exec(path)
  if (!m) return { kind: 'page' }
  const segments = m[1]!.split('/').map(decode)
  if (segments.some((s) => !s)) return { kind: 'hub' }
  return { kind: 'space', path: segments as string[], concept: typeof query.c === 'string' && query.c ? query.c : null }
}

export function urlOf(path: string[], concept: string | null = null): string {
  if (!path.length) return '/'
  const segments = path.map(encodeURIComponent).join('/')
  return `/s/${segments}${concept ? `?c=${encodeURIComponent(concept)}` : ''}`
}

/** The explanation page of a concept. */
export const explanationUrl = (slug: string) => `/c/${encodeURIComponent(slug)}`
