import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { AuthoredCase, AuthoredProblem } from '../../lib/room/problem'
import { renderStatement } from './markdown'
import { handleCodeCopy } from '../../lib/highlight'

/**
 * The interviewer's problem, as the candidate reads it.
 *
 * The same component draws the candidate's panel and the interviewer's
 * preview, so a preview cannot drift from the thing it previews. It sits in
 * the statement column the built-in problems use, with the same scroll region
 * and the same bottom fade, because a problem written in the room is not a
 * second class problem.
 */

interface Props {
  problem: AuthoredProblem | null
  /** Only what this seat may read: a candidate never gets the hidden rows. */
  cases: AuthoredCase[]
  counts: { visible: number; hidden: number }
  ready: boolean
  /** Set on the interviewer's preview, so the empty states read differently. */
  preview?: boolean
  /** Set on the interviewer's own panel: they hold the hidden cases too. */
  owner?: boolean
  /** A failed read, said out loud rather than shown as an empty statement. */
  error?: string | null
}

export function AuthoredStatement({
  problem,
  cases,
  counts,
  ready,
  preview,
  owner,
  error,
}: Props) {
  const ref = useRef<HTMLDivElement>(null)
  const [atEnd, setAtEnd] = useState(true)

  const body = useMemo(
    () => (problem?.statement ? renderStatement(problem.statement) : ''),
    [problem?.statement],
  )

  const read = useCallback(() => {
    const node = ref.current
    if (!node) return
    setAtEnd(node.scrollTop + node.clientHeight >= node.scrollHeight - 4)
  }, [])

  useEffect(() => {
    const node = ref.current
    if (!node) return
    read()
    const observer = new ResizeObserver(read)
    observer.observe(node)
    return () => observer.disconnect()
  }, [read, body])

  const visible = cases.filter((entry) => !entry.hidden)

  return (
    <div className="relative h-full min-h-0 bg-surface">
      <div
        ref={ref}
        onScroll={read}
        // The copy button rides inside the highlighted block, which arrives
        // through dangerouslySetInnerHTML, so there is no React node on it to
        // hang a handler. One delegated click covers every block.
        onClick={(event) => handleCodeCopy(event.target)}
        className="h-full overflow-y-auto px-4 pt-3 pb-6"
      >
        {error && (
          <div className="mb-3 rounded-lg border-l-2 border-hard/60 bg-hard/5 px-3 py-2">
            <p className="text-[12px] font-semibold text-grade-fail">
              Could not read the problem
            </p>
            <p className="mt-0.5 font-mono text-[11px] leading-5 break-words text-ink-soft">
              {error}
            </p>
          </div>
        )}
        {!ready ? (
          <div className="space-y-2" aria-hidden>
            <span className="room-skel block h-3 w-2/3" />
            <span className="room-skel block h-3 w-full" style={{ animationDelay: '70ms' }} />
            <span className="room-skel block h-3 w-4/5" style={{ animationDelay: '140ms' }} />
          </div>
        ) : body ? (
          <div className="prose-problem" dangerouslySetInnerHTML={{ __html: body }} />
        ) : (
          <div className="rounded-lg border border-dashed border-line px-3 py-4">
            <p className="text-[13px] font-medium text-ink">
              {preview ? 'The statement is empty' : 'The statement is on its way'}
            </p>
            <p className="mt-1 text-[12px] leading-5 text-muted">
              {preview
                ? 'Type in the statement box and this is what the candidate reads, live, while you are still typing.'
                : 'The interviewer is writing this problem now. It appears here as they type, so there is nothing to reload.'}
            </p>
          </div>
        )}

        {/* What is being graded, said plainly on the statement rather than
            buried in the console. A candidate is owed the count even for the
            cases they cannot read. */}
        {(counts.visible > 0 || counts.hidden > 0) && (
          <section className="mt-5 border-t border-line pt-3">
            <h3 className="room-eyebrow text-muted">Cases</h3>
            <p className="mt-1 text-[12px] leading-5 text-muted">
              <span className="font-semibold text-ink">{counts.visible}</span> shown
              {counts.hidden > 0 && (
                <>
                  {', '}
                  <span className="font-semibold text-ink">{counts.hidden}</span> hidden
                </>
              )}
              . Each case is stdin in and stdout out: read the input, print the answer.
            </p>

            <div className="mt-2.5 space-y-2">
              {visible.map((entry) => (
                <div key={entry.id} className="rounded-lg border border-line">
                  <div className="border-b border-line bg-surface-alt px-2.5 py-1 text-[11px] font-medium text-ink-soft">
                    {entry.name || `Case ${entry.ordinal}`}
                  </div>
                  <dl className="grid grid-cols-1 gap-px bg-line sm:grid-cols-2">
                    <div className="bg-surface px-2.5 py-1.5">
                      <dt className="text-[10px] font-medium tracking-wide text-muted uppercase">
                        Input
                      </dt>
                      <dd className="mt-0.5 overflow-x-auto font-mono text-[11px] leading-5 whitespace-pre-wrap text-ink">
                        {entry.input.length ? entry.input : '(empty)'}
                      </dd>
                    </div>
                    <div className="bg-surface px-2.5 py-1.5">
                      <dt className="text-[10px] font-medium tracking-wide text-muted uppercase">
                        Expected
                      </dt>
                      <dd className="mt-0.5 overflow-x-auto font-mono text-[11px] leading-5 whitespace-pre-wrap text-ink">
                        {entry.expected.length ? entry.expected : '(empty)'}
                      </dd>
                    </div>
                  </dl>
                </div>
              ))}
            </div>

            {counts.hidden > 0 && (
              <p className="mt-2.5 rounded-lg bg-surface-alt px-2.5 py-2 text-[11px] leading-5 text-muted">
                {owner && !preview
                  ? 'You hold the hidden cases, so your Submit grades every one of them. The candidate cannot read them, so theirs reports them as not run.'
                  : 'The hidden cases are not readable from this seat, so pressing Submit here cannot run them. They are reported as not run, never as passed. The interviewer runs them from their own seat.'}
              </p>
            )}
          </section>
        )}
      </div>
      {!atEnd && <div className="room-fade-b pointer-events-none absolute inset-x-0 bottom-0 h-8" />}
    </div>
  )
}
