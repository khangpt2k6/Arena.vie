import { useMemo } from 'react'
import { Marked } from 'marked'
import { codeBlock, escapeHtml, highlightSource } from '../../lib/highlight'

const LANGUAGE: Record<string, string> = { py: 'python', python: 'python', js: 'javascript', javascript: 'javascript', ts: 'typescript', typescript: 'typescript' }

/**
 * Markdown from a model, or from a file one may have written, is not trusted
 * the way an authored statement is. So raw HTML is shown as text, an image as
 * its alt text, which also means nothing is loaded, and a link only goes to an
 * http(s) address.
 */
export function safeMarkdown({
  breaks = true,
  fence = '',
  inApp = false,
}: {
  /** Whether a line break in the source is one on the page. */
  breaks?: boolean
  /** The language of a fence that does not name one. */
  fence?: string
  /**
   * Whether links to pages of this site work too. They carry a data attribute
   * so a click routes instead of reloading, which the page has to listen for.
   */
  inApp?: boolean
}): (source: string) => string {
  const md = new Marked({
    gfm: true,
    breaks,
    renderer: {
      html({ text }) {
        return escapeHtml(text)
      },
      image({ text }) {
        return escapeHtml(text)
      },
      // After a stray <code> or <pre> tag Marked takes the text for HTML of the
      // author's and would let it through as it is.
      text(token) {
        if ('escaped' in token) token.escaped = false
        return false
      },
      code({ text, lang }) {
        const [name] = (lang || fence).split(/\s/)
        return codeBlock(highlightSource(text, LANGUAGE[name.toLowerCase()] ?? ''))
      },
      link({ href, tokens }) {
        const label = this.parser.parseInline(tokens)
        if (inApp && href.startsWith('/') && !href.startsWith('//')) {
          return `<a href="${escapeHtml(href)}" data-coach-link>${label}</a>`
        }
        if (/^https?:\/\//i.test(href)) {
          return `<a href="${escapeHtml(href)}" target="_blank" rel="noreferrer noopener">${label}</a>`
        }
        return label
      },
    },
  })
  return (source) => md.parse(source, { async: false })
}

const render = safeMarkdown({ inApp: true })

/** Shared by Ask Owl in the app and the welcome chat on the landing page. */
export function Markdown({ source }: { source: string }) {
  const html = useMemo(() => render(source), [source])
  return <div className="coach-md" dangerouslySetInnerHTML={{ __html: html }} />
}
