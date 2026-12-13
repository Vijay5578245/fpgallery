import katex from 'katex'
import { Marked, type Tokens } from 'marked'

/**
 * Markdown with $inline$ and $$display$$ math, rendered to HTML for v-html.
 *
 * The output is safe to inject even if a concept file were hostile: raw HTML
 * in the Markdown is shown as text, links keep only safe destinations
 * (relative, http(s), mailto), and KaTeX runs untrusted (no \href, \url or
 * raw HTML commands). Math is pulled out before Markdown runs, so `_` and `*`
 * inside formulas aren't treated as emphasis, then put back.
 */

/** Relative (/x, ./x, ../x, #x; not //host, which leaves the site), http(s) or mailto. */
const SAFE_HREF = /^(?:\/(?!\/)|#|\.\.?\/|https?:\/\/|mailto:)/i

const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

export function isSafeHref(href: string): boolean {
  return SAFE_HREF.test(href.trim())
}

const md = new Marked({
  gfm: true,
  renderer: {
    // Raw HTML blocks and inline tags print as text.
    html({ text }: Tokens.HTML | Tokens.Tag) {
      return escapeHtml(text)
    },
    link({ href, title, tokens }: Tokens.Link) {
      const label = this.parser.parseInline(tokens)
      if (!isSafeHref(href)) return label
      const external = /^https?:\/\//i.test(href)
      const attrs = [
        `href="${escapeHtml(href)}"`,
        title ? `title="${escapeHtml(title)}"` : '',
        external ? 'target="_blank" rel="noopener noreferrer"' : '',
      ]
      return `<a ${attrs.filter(Boolean).join(' ')}>${label}</a>`
    },
    image({ href, title, text }: Tokens.Image) {
      if (!isSafeHref(href)) return escapeHtml(text)
      return `<img src="${escapeHtml(href)}" alt="${escapeHtml(text)}"${title ? ` title="${escapeHtml(title)}"` : ''} loading="lazy">`
    },
  },
})

const MATH_TOKEN = /MATHTOKEN(\d+)END/g

export function renderMarkdown(src: string): string {
  const rendered: string[] = []
  const stash = (tex: string, displayMode: boolean) => {
    rendered.push(katex.renderToString(tex.trim(), { displayMode, throwOnError: false, trust: false }))
    return `MATHTOKEN${rendered.length - 1}END`
  }

  let text = src.replace(/\$\$([\s\S]+?)\$\$/g, (_, tex: string) => stash(tex, true))
  text = text.replace(/(?<![\\$])\$([^\n$]+?)\$/g, (_, tex: string) => stash(tex, false))

  const html = md.parse(text, { async: false })
  return html.replace(MATH_TOKEN, (_, i: string) => rendered[Number(i)] ?? '')
}

export type BodyPart = { kind: 'html'; html: string } | { kind: 'scene'; name: string }

/** The line that places an animation: `::scene <name>`. */
export const SCENE_LINE = /^::scene[ \t]+([\w-]+)[ \t]*$/m

/**
 * Split a concept body at `::scene <name>` lines, so animations can sit
 * between paragraphs. Text parts are rendered as Markdown.
 */
export function renderConceptBody(src: string): BodyPart[] {
  const parts: BodyPart[] = []
  const chunks = src.split(new RegExp(SCENE_LINE.source, 'm'))
  chunks.forEach((chunk, i) => {
    if (i % 2 === 1) parts.push({ kind: 'scene', name: chunk })
    else if (chunk.trim()) parts.push({ kind: 'html', html: renderMarkdown(chunk) })
  })
  return parts
}
