import { Marked } from 'marked'
import type { Tokens } from 'marked'
import { codeBlock, escapeHtml, highlightPython } from '../../lib/highlight'

/**
 * Markdown for a statement an interviewer types or pastes during the interview.
 *
 * GitHub flavoured, because that is what a statement pasted from a doc, a
 * LeetCode page or a chat with a model is already written in: tables, links,
 * quotes and fences included. A line break is a line break, so an example
 * pasted without a fence still reads as the lines it was written as.
 *
 * The statement is content the candidate reads, written by someone else, so
 * it is treated like model output: raw HTML is shown as text, only http links
 * survive, and an image is reduced to its alt text so the page loads nothing.
 */
const statementMarked = new Marked({
  gfm: true,
  breaks: true,
  async: false,
  renderer: {
    html(token: Tokens.HTML | Tokens.Tag) {
      return escapeHtml(token.text)
    },
    link(token: Tokens.Link) {
      const inner = this.parser.parseInline(token.tokens)
      return /^https?:\/\//i.test(token.href)
        ? `<a href="${escapeHtml(token.href)}" target="_blank" rel="noreferrer noopener">${inner}</a>`
        : inner
    },
    image(token: Tokens.Image) {
      return escapeHtml(token.text)
    },
    // After a stray <code> or <pre> tag Marked takes the text for HTML of the
    // author's and would let it through as it is.
    text(token: Tokens.Text | Tokens.Escape) {
      if ('escaped' in token) token.escaped = false
      return false
    },
    // h1 and h2 both land on h3, because the panel already has a title above
    // it and a second page level heading inside would read as a mistake.
    heading(token: Tokens.Heading) {
      const level = Math.min(token.depth + 2, 4)
      return `<h${level}>${this.parser.parseInline(token.tokens)}</h${level}>`
    },
  },
})

const FENCE = /<pre><code(?: class="language-([\w-]+)")?>([\s\S]*?)<\/code><\/pre>/g

function unescape(html: string): string {
  return html
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&')
}

// The section names a statement copied off HackerRank or LeetCode arrives
// with, each alone on its line and with no markdown left on it.
const SECTION =
  /^(problem( description| statement)?|description|function description|input( format)?|output( format)?|constraints|examples?( \d+)?|sample (input|output|case)( \d+)?|explanation( \d+)?|notes?|returns|follow[- ]up)\s*:?$/i

/**
 * Makes a bare section line a heading.
 *
 * Pasted from a judge's page, "Input Format" is a line of plain text, and as a
 * paragraph it ran into the sentence after it: "Input Format A single line
 * containing...". Fences are left alone, since a line of code is never a title.
 */
function promoteSections(source: string): string {
  let fenced = false
  return source
    .split('\n')
    .map((line) => {
      if (/^\s*(```|~~~)/.test(line)) fenced = !fenced
      if (fenced) return line
      const title = line.trim()
      return SECTION.test(title) ? `### ${title.replace(/\s*:$/, '')}` : line
    })
    .join('\n')
}

export function renderStatement(source: string): string {
  const rendered = statementMarked.parse(promoteSections(source.replace(/\r\n/g, '\n'))) as string
  // Rooms are Python, so an unlabelled fence is coloured as Python. Any other
  // language stays plain, since a shell line coloured as Python reads wrong.
  return rendered.replace(FENCE, (_full, language: string | undefined, body: string) => {
    const text = unescape(body).replace(/\n$/, '')
    return codeBlock(!language || language === 'python' || language === 'py' ? highlightPython(text) : escapeHtml(text))
  })
}
