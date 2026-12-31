import { useMemo } from 'react'
import { handleCodeCopy } from '../../lib/highlight'
import { safeMarkdown } from '../coach/Markdown'

const render = safeMarkdown({ breaks: false })

/**
 * A README rendered the way a repository host shows it.
 *
 * The ones that come with a round are ours, but the agent can write to them
 * too, so they get the same renderer as its answers.
 */
export function MarkdownView({ source }: { source: string }) {
  const html = useMemo(() => render(source), [source])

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
