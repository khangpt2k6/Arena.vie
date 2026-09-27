import { useMemo } from 'react'
import { marked } from 'marked'
import { codeBlock, escapeHtml, handleCodeCopy, highlightPython } from '../../lib/highlight'

const FENCE = /<pre><code(?: class="language-([\w-]+)")?>([\s\S]*?)<\/code><\/pre>/g

function unescape(html: string): string {
  return html
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&')
}

/**
 * A README rendered the way a repository host shows it.
 *
 * The files are written by this app, not by visitors, so the HTML marked
 * produces is trusted. Python blocks get the same colouring as the problem
 * statements; every other block stays plain, since a shell line coloured as
 * Python reads wrong.
 */
export function MarkdownView({ source }: { source: string }) {
  const html = useMemo(() => {
    const rendered = marked.parse(source, { async: false, gfm: true }) as string
    return rendered.replace(FENCE, (_full, language: string | undefined, body: string) => {
      const text = unescape(body).replace(/\n$/, '')
      return codeBlock(language === 'python' ? highlightPython(text) : escapeHtml(text))
    })
  }, [source])

  return (
    <div className="h-full min-h-0 overflow-y-auto px-6 py-5">
      <div
        className="prose-problem prose-readme mx-auto max-w-3xl"
        onClick={(event) => handleCodeCopy(event.target)}
        dangerouslySetInnerHTML={{ __html: html }}
      />
    </div>
  )
}
