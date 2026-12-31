import { useEffect, useRef } from 'react'
import type { Review } from '../../lib/replay/useReview'
import type { Moment } from '../../lib/replay/timeline'
import { basename, clockOf } from '../../lib/replay/story'
import type { Voice } from '../../lib/replay/story'
import { MarkBadge, isHollow, labelOf, markOf } from './marks'

function where(moment: Moment): string {
  if (moment.kind === 'call') return basename(moment.path)
  if (moment.kind === 'hand') return moment.paths.map(basename).slice(0, 2).join(', ') + (moment.paths.length > 2 ? ` and ${moment.paths.length - 2} more` : '')
  return `${moment.passed} of ${moment.total} tests`
}

/** Before a moment is graded, all that can be said is what was done. */
function plainLabel(moment: Moment, voice: Voice): string {
  if (moment.kind === 'call') return moment.yes ? 'Merged' : 'Turned down'
  return labelOf(moment.kind === 'hand' ? 'plain' : 'submit', voice)
}

/** The round as a score sheet: every move in order, under the request it came from. */
export function MoveList({ review, selected, onSelect }: { review: Review; selected: number | null; onSelect: (index: number) => void }) {
  const { timeline } = review.round
  const list = useRef<HTMLOListElement>(null)

  useEffect(() => {
    if (selected === null) return
    // Scrolls the list alone. scrollIntoView would drag the whole page along on a phone.
    const box = list.current?.parentElement
    const row = list.current?.querySelector<HTMLElement>(`[data-move="${selected}"]`)
    if (!box || !row || box.scrollHeight <= box.clientHeight) return
    const top = row.offsetTop - box.offsetTop
    if (top < box.scrollTop || top + row.offsetHeight > box.scrollTop + box.clientHeight) box.scrollTo({ top: top - box.clientHeight / 2, behavior: 'smooth' })
  }, [selected])

  return (
    <ol ref={list} className="marks flex flex-col px-2 pb-28">
      {timeline.moments.map((moment, index) => {
        const verdict = review.verdicts?.[index]
        const mark = review.verdicts ? markOf(verdict) : moment.kind === 'submit' ? 'submit' : 'unknown'
        const newTurn = moment.turn !== (timeline.moments[index - 1]?.turn ?? 0) && timeline.asks[moment.turn]
        const now = review.passed[index + 1]
        const before = review.passed[index]
        const delta = now !== undefined && before !== undefined ? now - before : 0
        const on = selected === index
        return (
          <li key={index}>
            {newTurn && (
              <p className="mt-3 mb-1 line-clamp-2 border-t border-line px-2.5 pt-3 text-[12px] leading-snug text-muted first:border-0" title={timeline.asks[moment.turn]}>
                {timeline.asks[moment.turn]}
              </p>
            )}
            <button
              type="button"
              data-move={index}
              onClick={() => onSelect(index)}
              aria-current={on ? 'true' : undefined}
              className={`press flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left ${on ? 'bg-brand-soft' : 'hover:bg-surface-alt'}`}
            >
              <MarkBadge mark={mark} hollow={isHollow(verdict)} size={21} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13px] leading-tight font-semibold text-ink">{review.verdicts ? labelOf(mark, review.voice) : plainLabel(moment, review.voice)}</span>
                <span className="block truncate text-[11.5px] leading-snug text-muted">{where(moment)}</span>
              </span>
              <span className="shrink-0 text-right text-[11.5px] leading-snug tabular-nums">
                <span className={`block font-semibold ${delta > 0 ? 'text-easy' : 'text-hard'}`}>{delta !== 0 && `${delta > 0 ? '+' : '\u2212'}${Math.abs(delta)}`}&nbsp;</span>
                <span className="block text-muted">{clockOf(moment.t)}</span>
              </span>
            </button>
          </li>
        )
      })}
    </ol>
  )
}
