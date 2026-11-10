import { useMemo } from 'react'
import { Marked } from 'marked'
import { codeBlock, escapeHtml, highlightSource } from '../../lib/highlight'

const LANGUAGE: Record<string, string> = { py: 'python', python: 'python', js: 'javascript', javascript: 'javascript', ts: 'typescript', typescript: 'typescript' }

/**
 * Markdown from a model is not trusted the way an authored statement is, so
 * raw HTML is shown as text, images as their alt text, and a link only goes to
 * a page of this site or an http(s) address. Links into the app carry a data
 * attribute so a click routes instead of reloading.
 */
const md = new Marked({
  gfm: true,
  breaks: true,
  renderer: {
    html({ text }) {
      return escapeHtml(text)
    },
    image({ text }) {
      return escapeHtml(text)
    },
    code({ text, lang }) {
      return codeBlock(highlightSource(text, LANGUAGE[(lang ?? '').toLowerCase()] ?? ''))
    },
    link({ href, tokens }) {
      const label = this.parser.parseInline(tokens)
      if (href.startsWith('/') && !href.startsWith('//')) {
        return `<a href="${escapeHtml(href)}" data-coach-link>${label}</a>`
      }
      if (/^https?:\/\//i.test(href)) {
        return `<a href="${escapeHtml(href)}" target="_blank" rel="noreferrer noopener">${label}</a>`
      }
      return label
    },
  },
})

/** Shared by Ask Owl in the app and the welcome chat on the landing page. */
export function Markdown({ source }: { source: string }) {
  const html = useMemo(() => md.parse(source, { async: false }) as string, [source])
  return <div className="coach-md" dangerouslySetInnerHTML={{ __html: html }} />
}
