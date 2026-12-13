import { describe, expect, it } from 'vitest'
import { isSafeHref, renderConceptBody, renderMarkdown } from '~/utils/markdown'

describe('renderMarkdown', () => {
  it('renders inline and display math with KaTeX, leaving _ inside math alone', () => {
    const html = renderMarkdown('Mean $\\bar x_n$ and\n\n$$a_1 + a_2$$')
    expect(html).toContain('class="katex"')
    expect(html).toContain('katex-display')
    expect(html).not.toContain('<em>')
  })

  it('shows raw HTML as text instead of running it', () => {
    const html = renderMarkdown('Hi <script>alert(1)</script> <img src=x onerror=alert(1)>')
    expect(html).not.toContain('<script')
    expect(html).not.toContain('<img')
    expect(html).toContain('&lt;script&gt;')
  })

  it('keeps safe links and drops dangerous ones', () => {
    expect(renderMarkdown('[a](/c/x)')).toContain('<a href="/c/x">a</a>')
    expect(renderMarkdown('[a](https://example.com)')).toContain('rel="noopener noreferrer"')
    const bad = renderMarkdown('[click](javascript:alert(1)) [d](data:text/html,x) [v](vbscript:x) [p](//evil.example)')
    expect(bad).not.toContain('href')
    expect(bad).toContain('click')
  })

  it("doesn't let KaTeX make links or HTML", () => {
    const html = renderMarkdown('$\\href{javascript:alert(1)}{x}$')
    expect(html).not.toContain('<a ')
    expect(html).not.toContain('href="javascript')
  })
})

describe('isSafeHref', () => {
  it.each([['/c/x', true], ['#top', true], ['./a', true], ['https://x.y', true], ['mailto:a@b.c', true], ['javascript:x', false], ['JaVaScRiPt:x', false], ['//evil', false], [' data:x', false]])(
    '%s → %s',
    (href, safe) => expect(isSafeHref(href)).toBe(safe),
  )
})

describe('renderConceptBody', () => {
  it('splits text and scenes in order', () => {
    const parts = renderConceptBody('Intro.\n\n::scene least-squares\n\nOutro.')
    expect(parts.map((p) => p.kind)).toEqual(['html', 'scene', 'html'])
    expect(parts[1]).toEqual({ kind: 'scene', name: 'least-squares' })
  })

  it('ignores ::scene that is not on its own line', () => {
    expect(renderConceptBody('see ::scene x here').map((p) => p.kind)).toEqual(['html'])
  })
})
