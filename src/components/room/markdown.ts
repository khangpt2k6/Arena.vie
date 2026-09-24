import { escapeHtml, highlightCodeBlocks } from '../../lib/highlight'

/**
 * Light markdown for a statement an interviewer types during the interview.
 *
 * The built-in problems ship hand written HTML. An authored problem is typed
 * into a textarea mid interview, so it gets the few marks anybody reaches for
 * without thinking: headings, bold, italics, code, fences, lists, rules.
 *
 * Every character is escaped before a single tag is added, so the only HTML in
 * the output is the HTML this file wrote. A statement is content the candidate
 * reads, and it must never be a way to put script in their page.
 */

/** Inline marks, applied to text that has already been escaped. */
function inline(text: string): string {
  return (
    text
      // Code first: what is inside a span of backticks keeps its asterisks.
      .replace(/`([^`]+)`/g, (_all, body: string) => `<code>${body}</code>`)
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>')
  )
}

interface Block {
  kind: 'ul' | 'ol'
  items: string[]
}

export function renderStatement(source: string): string {
  const lines = escapeHtml(source.replace(/\r\n/g, '\n')).split('\n')
  const out: string[] = []
  let list: Block | null = null
  let fence: string[] | null = null
  let paragraph: string[] = []

  const closeList = () => {
    if (!list) return
    const tag = list.kind
    out.push(`<${tag}>${list.items.map((item) => `<li>${inline(item)}</li>`).join('')}</${tag}>`)
    list = null
  }

  const closeParagraph = () => {
    if (!paragraph.length) return
    out.push(`<p>${inline(paragraph.join(' '))}</p>`)
    paragraph = []
  }

  const flush = () => {
    closeParagraph()
    closeList()
  }

  for (const line of lines) {
    // A fence swallows everything until the closing one, verbatim.
    if (/^\s*```/.test(line)) {
      if (fence) {
        out.push(`<pre><code>${fence.join('\n')}</code></pre>`)
        fence = null
      } else {
        flush()
        fence = []
      }
      continue
    }
    if (fence) {
      fence.push(line)
      continue
    }

    if (!line.trim()) {
      flush()
      continue
    }

    const heading = /^(#{1,4})\s+(.*)$/.exec(line)
    if (heading) {
      flush()
      // h1 and h2 both land on h3, because the panel already has a title above
      // it and a second page level heading inside would read as a mistake.
      const level = Math.min(heading[1].length + 2, 4)
      out.push(`<h${level}>${inline(heading[2].trim())}</h${level}>`)
      continue
    }

    if (/^\s*(-{3,}|\*{3,})\s*$/.test(line)) {
      flush()
      out.push('<hr />')
      continue
    }

    const bullet = /^\s*[-*]\s+(.*)$/.exec(line)
    if (bullet) {
      closeParagraph()
      if (list?.kind !== 'ul') {
        closeList()
        list = { kind: 'ul', items: [] }
      }
      list.items.push(bullet[1])
      continue
    }

    const numbered = /^\s*\d+[.)]\s+(.*)$/.exec(line)
    if (numbered) {
      closeParagraph()
      if (list?.kind !== 'ol') {
        closeList()
        list = { kind: 'ol', items: [] }
      }
      list.items.push(numbered[1])
      continue
    }

    closeList()
    paragraph.push(line.trim())
  }

  // An unclosed fence is a statement still being typed, not an error.
  if (fence) out.push(`<pre><code>${fence.join('\n')}</code></pre>`)
  flush()
  // Colouring happens last, over the finished HTML, so a fence here gets the
  // same treatment as one in a built-in statement: one code path, one look.
  // It only ever rewrites the <pre><code> this file wrote, and it puts back
  // the escaping it undoes, so nothing typed into the textarea escapes.
  return highlightCodeBlocks(out.join(''))
}
