import { describe, expect, it } from 'vitest'
import { explanationUrl, urlOf, viewOf } from '~/lib/gallery/routes'

describe('viewOf', () => {
  it('reads the hub, rooms, groups and an opened concept', () => {
    expect(viewOf('/', {})).toEqual({ kind: 'hub' })
    expect(viewOf('/s/inference', {})).toEqual({ kind: 'space', path: ['inference'], concept: null })
    expect(viewOf('/s/inference/testing/', {})).toEqual({ kind: 'space', path: ['inference', 'testing'], concept: null })
    expect(viewOf('/s/inference/testing', { c: 'p-values' })).toEqual({ kind: 'space', path: ['inference', 'testing'], concept: 'p-values' })
  })

  it('treats everything else as a page', () => {
    expect(viewOf('/c/p-values', {})).toEqual({ kind: 'page' })
    expect(viewOf('/compose', {})).toEqual({ kind: 'page' })
  })

  it('never throws on a malformed URL', () => {
    expect(viewOf('/s/%E0%A4%A', {})).toEqual({ kind: 'hub' })
    expect(viewOf('/s/inference', { c: ['a', 'b'] })).toMatchObject({ concept: null })
    expect(viewOf('/s/inference', { c: '' })).toMatchObject({ concept: null })
  })
})

describe('urlOf', () => {
  it('round-trips through viewOf', () => {
    for (const [path, concept] of [[['inference'], null], [['inference', 'testing'], 'p-values'], [['a b', 'c/d'], 'x&y']] as const) {
      const url = new URL(urlOf([...path], concept), 'http://x')
      expect(viewOf(url.pathname, Object.fromEntries(url.searchParams))).toEqual({ kind: 'space', path: [...path], concept })
    }
    expect(urlOf([])).toBe('/')
  })

  it('encodes explanation links', () => {
    expect(explanationUrl('p-values')).toBe('/c/p-values')
    expect(explanationUrl('../x')).toBe('/c/..%2Fx')
  })
})
