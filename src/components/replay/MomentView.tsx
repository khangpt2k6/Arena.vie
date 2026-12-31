import { useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import type { Review } from '../../lib/replay/useReview'
import type { Moment } from '../../lib/replay/timeline'
import { stageOf, testLabel } from '../../lib/replay/timeline'
import type { CallVerdict, HandVerdict } from '../../lib/replay/verdict'
import { clockOf, habitStory, storyOf } from '../../lib/replay/story'
import { gradeAfter } from '../../lib/replay/verdict'
import { DiffCount, DiffView } from '../diff/DiffView'
import type { LineNote } from '../diff/DiffView'
import { Coded } from './Coded'
import { MarkBadge, isHollow, labelOf, markOf } from './marks'

export function FileDiff({
  path,
  before,
  after,
  notes,
  picked,
  onPick,
  focus,
}: {
  path: string
  before: string
  after: string
  notes?: LineNote[]
  picked?: number | null
  onPick?: (line: number) => void
  focus?: number
}) {
  return (
    <section className="overflow-hidden rounded-xl border border-line bg-surface">
      <header className="flex items-center gap-3 border-b border-line bg-surface-alt/60 px-3.5 py-2">
        <span className="min-w-0 flex-1 truncate font-mono text-[12px] font-semibold text-ink">{path}</span>
        <DiffCount before={before} after={after} />
      </header>
      <DiffView path={path} before={before} after={after} notes={notes} picked={picked} onPick={onPick} focus={focus} />
    </section>
  )
}

/** One test, and the line of its failure that says why. */
function Failure({ test, message, visible }: { test: string; message: string; visible: ReadonlySet<string> }) {
  return (
    <div>
      <p className="text-[12.5px] text-ink-soft">
        <span className="font-semibold text-hard">{visible.has(test) ? 'Fails' : 'Hidden test fails'}:</span> {testLabel(test)}
      </p>
      {message && <p className="mt-0.5 font-mono text-[11.5px] leading-relaxed [overflow-wrap:anywhere] text-muted">{message}</p>}
    </div>
  )
}

function Heading({ review, index, story }: { review: Review; index: number; story: ReactNode }) {
  const verdict = review.verdicts?.[index]
  const moment = review.round.timeline.moments[index]
  const mark = markOf(verdict)
  return (
    <div className="flex items-start gap-3.5">
      <MarkBadge mark={mark} hollow={isHollow(verdict)} size={40} />
      <div className="min-w-0 flex-1">
        <h2 className="font-display text-[19px] leading-tight font-semibold tracking-[-0.02em] text-ink">{verdict ? labelOf(mark, review.voice) : moment.kind === 'call' ? (moment.yes ? 'Merged' : 'Turned down') : labelOf(moment.kind === 'hand' ? 'plain' : 'submit', review.voice)}</h2>
        <p className="mt-1 max-w-[62ch] text-[14px] leading-relaxed text-ink-soft">{story}</p>
      </div>
      <span className="shrink-0 pt-1 text-[12px] text-muted tabular-nums">{clockOf(moment.t)}</span>
    </div>
  )
}

/** How a merged bug is shown: first to be found, then with the line named. */
type Hunt = { state: 'looking'; wrong: number | null } | { state: 'over'; found: boolean }

function CallMomentView({ review, index, verdict }: { review: Review; index: number; verdict: CallVerdict }) {
  const { moment, culprit, proof, mark } = verdict
  const { visible } = review.round.suite
  const truth = moment.take ? review.round.truthOf(moment.take) : undefined
  // A bug that got through is worth finding before it is pointed out.
  const huntable = culprit !== undefined && (mark === 'mistake' || mark === 'blunder') && moment.changed > 3
  const [hunt, setHunt] = useState<Hunt>(huntable ? { state: 'looking', wrong: null } : { state: 'over', found: false })
  const hunting = hunt.state === 'looking'
  const bad = mark !== 'good' && mark !== 'missed' && mark !== 'quiet'

  const why = (
    <>
      {truth && (
        <p className="max-w-[78ch] text-[13px] leading-relaxed text-ink">
          <Coded text={truth.note} />
        </p>
      )}
      {proof && <Failure test={proof.test} message={proof.message} visible={visible} />}
    </>
  )
  const notes: LineNote[] =
    bad && culprit && !hunting
      ? [{ line: culprit, tone: 'bad', body: <div className="flex flex-col gap-2 border-y border-hard/20 bg-hard/[0.05] px-4 py-3">{why}</div> }]
      : []

  return (
    <>
      <Heading review={review} index={index} story={storyOf(verdict, visible, review.voice)} />

      {!bad && truth && (
        <p className="max-w-[78ch] text-[13.5px] leading-relaxed text-ink-soft">
          <Coded text={truth.note} />
        </p>
      )}
      {bad && !culprit && (truth || proof) && <div className="flex flex-col gap-2 rounded-xl border border-hard/20 bg-hard/[0.05] px-4 py-3">{why}</div>}

      {huntable && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl bg-brand-soft px-4 py-3" role="status">
          <p className="min-w-0 flex-1 basis-64 text-[13.5px] text-ink">
            {hunt.state === 'looking' ? (
              <>
                <span className="font-bold">Find it now.</span> {hunt.wrong === null ? 'One line below is the bug. Click it.' : `Line ${hunt.wrong} is fine. Try another.`}
              </>
            ) : hunt.found ? (
              <span className="font-bold">That is the line.</span>
            ) : (
              <>It is on line {culprit}.</>
            )}
          </p>
          {hunt.state === 'looking' && (
            <button type="button" onClick={() => setHunt({ state: 'over', found: false })} className="btn-outline press h-8 px-3 text-[12.5px]">
              Show me
            </button>
          )}
        </div>
      )}

      <FileDiff
        path={moment.path}
        before={moment.was}
        after={moment.offered}
        notes={notes}
        focus={huntable && !hunting ? culprit : undefined}
        {...(hunt.state === 'looking'
          ? {
              picked: hunt.wrong,
              onPick: (line: number) => setHunt(line === culprit ? { state: 'over', found: true } : { state: 'looking', wrong: line }),
            }
          : {})}
      />

      <div className="flex flex-col gap-1 text-[13px] text-muted">
        {moment.why && (
          <p>
            <span className="font-semibold text-ink-soft">{review.round.replay.agent === 'live' ? 'The agent' : 'Rook'} said:</span> <Coded text={moment.why} />
          </p>
        )}
        <p>{habitStory(verdict, review.voice)}</p>
      </div>
    </>
  )
}

function Tests({ title, tests, tone }: { title: string; tests: string[]; tone: 'good' | 'bad' }) {
  if (tests.length === 0) return null
  return (
    <div>
      <h3 className={`text-[12.5px] font-bold ${tone === 'good' ? 'text-easy' : 'text-hard'}`}>{title}</h3>
      <ul className="mt-1 flex flex-col gap-0.5 text-[13px] text-ink-soft">
        {tests.map((test) => (
          <li key={test}>{testLabel(test)}</li>
        ))}
      </ul>
    </div>
  )
}

function HandMomentView({ review, index, verdict }: { review: Review; index: number; verdict: HandVerdict | null }) {
  const moment = review.round.timeline.moments[index] as HandVerdict['moment']
  return (
    <>
      <Heading review={review} index={index} story={verdict ? storyOf(verdict, review.round.suite.visible, review.voice) : 'Typed by hand.'} />
      {verdict && (verdict.gained.length > 0 || verdict.lost.length > 0) && (
        <div className="flex flex-wrap gap-x-12 gap-y-4">
          <Tests title="Passing now" tests={verdict.gained} tone="good" />
          <Tests title="Failing now" tests={verdict.lost} tone="bad" />
        </div>
      )}
      {moment.paths.map((path) => (
        <FileDiff key={path} path={path} before={moment.before[path] ?? ''} after={moment.after[path] ?? ''} />
      ))}
    </>
  )
}

function SubmitMomentView({ review, index }: { review: Review; index: number }) {
  const { timeline, suite, total } = review.round
  const moment = timeline.moments[index] as Extract<Moment, { kind: 'submit' }>
  const failed = useMemo(() => Object.entries(gradeAfter(review.grades, timeline, index)?.failed ?? {}), [index, review.grades, timeline])
  const stages = [...new Set(failed.map(([test]) => stageOf(test)))].sort((a, b) => a - b)
  return (
    <>
      <Heading review={review} index={index} story={failed.length ? `${total - failed.length} of ${total} tests pass. ${failed.length} did not:` : `All ${moment.total} tests pass, hidden ones included.`} />
      {stages.map((stage) => (
        <section key={stage} className="rounded-xl border border-line bg-surface px-4 py-3">
          <h3 className="mb-2 text-[13px] font-bold text-ink">{stage ? `Stage ${stage}` : 'Every stage'}</h3>
          <div className="flex flex-col gap-3">
            {failed
              .filter(([test]) => stageOf(test) === stage)
              .map(([test, message]) => (
                <Failure key={test} test={test} message={message} visible={suite.visible} />
              ))}
          </div>
        </section>
      ))}
    </>
  )
}

/** One move, up close: what it was, what the tests say about it, and where. */
export function MomentView({ review, index }: { review: Review; index: number }) {
  const moment = review.round.timeline.moments[index]
  const verdict = review.verdicts?.[index]
  if (moment.kind === 'submit') return <SubmitMomentView review={review} index={index} />
  if (moment.kind === 'hand') return <HandMomentView review={review} index={index} verdict={verdict?.kind === 'hand' ? verdict : null} />
  if (verdict?.kind === 'call') return <CallMomentView review={review} index={index} verdict={verdict} />
  return (
    <>
      <Heading review={review} index={index} story={review.verdicts ? 'This version of the code could not be graded, so there is no verdict.' : 'The tests are still running.'} />
      <FileDiff path={moment.path} before={moment.was} after={moment.offered} />
    </>
  )
}
