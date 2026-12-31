import type { ReactNode } from 'react'
import type { Review } from '../../lib/replay/useReview'
import type { CallVerdict, HandVerdict, Verdict } from '../../lib/replay/verdict'
import { highlightPython } from '../../lib/highlight'
import { basename, clockOf, storyOf } from '../../lib/replay/story'
import { Explain } from './Explain'
import { MarkBadge, isHollow, labelOf, markOf } from './marks'

type Graded = CallVerdict | HandVerdict

/** How much a moment has to teach, worst first. Zero is not worth going back to. */
function weight(verdict: Verdict | null): number {
  if (!verdict || verdict.kind === 'submit') return 0
  if (verdict.kind === 'hand') return verdict.lost.length && !verdict.broken ? 200 + verdict.lost.length : 0
  switch (verdict.mark) {
    case 'blunder':
      return 500 + verdict.lost.length
    case 'mistake':
      return 400 + verdict.failing.length
    case 'missed':
      return 100 + verdict.gained.length
    default:
      return 0
  }
}

/** The one to open with. A caught bug beats a good merge, and one the visible tests hid beats both. */
function merit(verdict: Verdict | null): number {
  if (!verdict || verdict.kind === 'submit') return 0
  if (verdict.kind === 'hand') return verdict.mark === 'fix' ? 10 + verdict.gained.length : 0
  if (verdict.mark === 'brilliant') return 1000 + verdict.failing.length
  if (verdict.mark === 'catch') return 500 + verdict.lost.length
  return verdict.mark === 'good' ? 1 + verdict.gained.length : 0
}

export function keyMoments(verdicts: readonly (Verdict | null)[]): { best: number | null; again: number[]; more: number } {
  const indexes = verdicts.map((_, index) => index)
  const best = indexes.filter((index) => merit(verdicts[index]) > 0).sort((a, b) => merit(verdicts[b]) - merit(verdicts[a]))[0] ?? null
  const all = indexes.filter((index) => weight(verdicts[index]) > 0).sort((a, b) => weight(verdicts[b]) - weight(verdicts[a]))
  return { best, again: all.slice(0, 3).sort((a, b) => a - b), more: Math.max(0, all.length - 3) }
}

function Section({ title, aside, children }: { title: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <section>
      <div className="mb-2.5 flex items-baseline justify-between gap-4">
        <h2 className="text-[15px] font-bold text-ink">{title}</h2>
        {aside && <span className="text-[12.5px] text-muted">{aside}</span>}
      </div>
      {children}
    </section>
  )
}

/** The line it turned on, so a key moment can be recognised without opening it. */
function lineOf(verdict: Graded): string {
  if (verdict.kind === 'hand') return ''
  return verdict.culprit ? (verdict.moment.offered.split('\n')[verdict.culprit - 1]?.trim() ?? '') : ''
}

function KeyMoment({ review, index, onOpen, hide = false }: { review: Review; index: number; onOpen: (index: number) => void; hide?: boolean }) {
  const verdict = review.verdicts![index] as Graded
  const mark = markOf(verdict)
  const line = hide ? '' : lineOf(verdict)
  const { moment } = verdict
  return (
    <button type="button" onClick={() => onOpen(index)} className="group press flex w-full items-start gap-3.5 px-4 py-3.5 text-left hover:bg-surface-alt">
      <MarkBadge mark={mark} hollow={isHollow(verdict)} size={30} />
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-baseline gap-x-2">
          <span className="text-[14px] font-bold text-ink">{labelOf(mark, review.voice)}</span>
          <span className="font-mono text-[11.5px] text-muted">{moment.kind === 'call' ? basename(moment.path) : moment.paths.map(basename).join(', ')}</span>
          <span className="ml-auto text-[11.5px] text-muted tabular-nums">{clockOf(moment.t)}</span>
        </span>
        <span className="mt-0.5 block text-[13.5px] leading-relaxed text-ink-soft">{storyOf(verdict, review.round.suite.visible, review.voice)}</span>
        {line && (
          <code className="mt-2 block truncate rounded-md bg-surface-alt px-2.5 py-1.5 font-mono text-[12px] text-ink group-hover:bg-surface" dangerouslySetInnerHTML={{ __html: highlightPython(line) }} />
        )}
      </span>
      <svg viewBox="0 0 16 16" className="mt-1.5 h-4 w-4 shrink-0 text-muted transition-transform group-hover:translate-x-0.5" fill="none" aria-hidden>
        <path d="M6 3.5 10.500 8 6 12.500" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  )
}

function Parts({ review }: { review: Review }) {
  const { judgment, verdicts } = review
  const { answers } = review.quiz
  const calls = verdicts!.filter((entry): entry is CallVerdict => entry?.kind === 'call')
  const merges = calls.filter((call) => call.moment.yes)
  const right = calls.filter((call) => ['brilliant', 'catch', 'good', 'quiet'].includes(call.mark)).length
  const detail = {
    calls: `${right} of ${calls.length} right`,
    checking: merges.length ? `Checked ${merges.filter((call) => call.checked).length} of ${merges.length} before moving on` : 'Nothing merged',
    explaining: answers.length ? `${answers.filter((entry) => entry.picked === entry.answer).length} of ${answers.length} answered right` : review.voice === 'you' ? 'Not asked yet' : 'Not answered',
  }
  return (
    <div className="flex flex-col gap-3">
      {judgment!.parts.map((part) => (
        <div key={part.key} className="grid grid-cols-[6.5rem_minmax(0,1fr)] items-center gap-x-4 gap-y-1 sm:grid-cols-[6.5rem_minmax(0,1fr)_15rem]">
          <span className="text-[13px] font-semibold text-ink">
            {part.label} <span className="font-normal text-muted">{part.share}%</span>
          </span>
          <span className="h-2 overflow-hidden rounded-full bg-line" role="img" aria-label={part.score === null ? `${part.label}: not scored` : `${part.label}: ${Math.round(part.score * 100)} of 100`}>
            <span className="block h-full origin-left rounded-full bg-brand transition-transform duration-700 ease-out" style={{ transform: `scaleX(${part.score ?? 0})` }} />
          </span>
          <span className="col-start-2 text-[12.5px] text-muted sm:col-start-auto">{detail[part.key]}</span>
        </div>
      ))}
      <p className="mt-1 max-w-[70ch] text-[12.5px] leading-relaxed text-muted">
        Each call is checked by running the tests with the edit in and with it out. Time is shown and never scored.
      </p>
    </div>
  )
}

/** What to read first once a round is graded: the best call, then what to look at again. */
export function Overview({ review, onOpen }: { review: Review; onOpen: (index: number) => void }) {
  const { best, again, more } = keyMoments(review.verdicts!)
  const agent = review.judgment!.score !== null
  return (
    <div className="marks flex flex-col gap-9">
      {best !== null && (
        <Section title={`${review.voice === 'you' ? 'Your' : 'Their'} best ${agent ? 'call' : 'edit'}`}>
          <div className="overflow-hidden rounded-xl border border-line bg-surface">
            <KeyMoment review={review} index={best} onOpen={onOpen} />
          </div>
        </Section>
      )}
      {again.length > 0 && (
        <Section title="Look at these again" aside={more > 0 ? `${more} more in the list` : undefined}>
          <div className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
            {again.map((index) => (
              // The line stays hidden where the reader is about to be asked to find it.
              <KeyMoment key={index} review={review} index={index} onOpen={onOpen} hide={['mistake', 'blunder'].includes(markOf(review.verdicts![index]))} />
            ))}
          </div>
        </Section>
      )}
      {agent && <Explain review={review} />}
      {agent && (
        <Section title="Where the score comes from">
          <Parts review={review} />
        </Section>
      )}
    </div>
  )
}
