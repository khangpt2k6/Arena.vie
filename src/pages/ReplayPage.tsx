import { useCallback, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import '../components/replay/replay.css'
import { EvalGraph } from '../components/replay/EvalGraph'
import { MARKS, MarkBadge } from '../components/replay/marks'
import type { MarkKey } from '../components/replay/marks'
import { MomentView } from '../components/replay/MomentView'
import { MoveList } from '../components/replay/MoveList'
import { Overview } from '../components/replay/Overview'
import { ShareMenu } from '../components/replay/ShareMenu'
import { Owl } from '../components/Owl'
import { useCountUp } from '../hooks/useCountUp'
import { headlineOf } from '../lib/replay/story'
import { takeUpFrom } from '../lib/replay/resume'
import { useReview, useSampleRound, useSharedRound, useStoredRound } from '../lib/replay/useReview'
import type { Opened, Review, Round } from '../lib/replay/useReview'

function Notice({ title, children, href, action }: { title: string; children: ReactNode; href: string; action: string }) {
  return (
    <div className="grid h-full place-items-center px-6 text-center">
      <div className="flex max-w-sm flex-col items-center gap-3">
        <Owl mood="thinking" size={104} motion="bob" eager alt="" />
        <h1 className="font-display text-[20px] font-semibold tracking-[-0.02em] text-ink">{title}</h1>
        <p className="text-[14px] leading-relaxed text-ink-soft">{children}</p>
        <Link to={href} className="btn-brand press mt-1">
          {action}
        </Link>
      </div>
    </div>
  )
}

const COUNTED: MarkKey[] = ['brilliant', 'catch', 'good', 'missed', 'mistake', 'blunder']

/** The score and the round in a sentence, or how far the grading has got. */
function Result({ review }: { review: Review }) {
  const { judgment, verdicts, round, passed, done, positions } = review
  const known = passed.filter((value) => value !== undefined)
  const tests = known.at(-1) ?? 0
  const score = useCountUp(judgment?.score ?? 0)

  if (!judgment) {
    return (
      <div aria-live="polite">
        <p className="font-display text-[44px] leading-none font-semibold tracking-[-0.04em] tabular-nums sm:text-[56px]">
          {done}
          <span className="text-[0.42em] tracking-[-0.02em] text-night-muted">/{positions || '...'}</span>
        </p>
        <p className="mt-3 text-[14px] leading-snug text-night-muted">
          {positions ? `Running all ${round.total} tests on every version of the code.` : 'Starting Python.'}
        </p>
        <span className="mt-3 block h-1 overflow-hidden rounded-full bg-night-line">
          <span className="block h-full origin-left rounded-full bg-sky transition-transform duration-500" style={{ transform: `scaleX(${positions ? done / positions : 0})` }} />
        </span>
      </div>
    )
  }
  const counts = COUNTED.map((mark) => [mark, judgment.counts[mark as keyof typeof judgment.counts] ?? 0] as const).filter(([, count]) => count > 0)
  return (
    <div>
      <p className="flex items-baseline gap-2.5">
        <span className="font-display text-[56px] leading-none font-semibold tracking-[-0.05em] tabular-nums sm:text-[68px]">{judgment.score === null ? tests : score}</span>
        <span className="text-[13.5px] text-night-muted">{judgment.score === null ? `of ${round.total} tests` : 'judgment'}</span>
      </p>
      <h1 className="mt-2.5 text-[17px] leading-snug font-bold text-balance">{headlineOf(verdicts!, round.replay.agent, review.voice)}</h1>
      <div className="mt-2.5 flex flex-wrap items-center gap-x-3.5 gap-y-1.5 text-[12.5px] text-night-muted">
        {judgment.score !== null && (
          <span className="tabular-nums">
            {tests} of {round.total} tests
          </span>
        )}
        {counts.map(([mark, count]) => (
          <span key={mark} className="flex items-center gap-1.5 tabular-nums" title={MARKS[mark].label}>
            <MarkBadge mark={mark} hollow={mark === 'brilliant' || mark === 'catch' || mark === 'missed'} size={17} />
            {count}
            <span className="sr-only">{MARKS[mark].label}</span>
          </span>
        ))}
      </div>
    </div>
  )
}

function Arrow({ flip = false }: { flip?: boolean }) {
  return (
    <svg viewBox="0 0 16 16" className={`h-4 w-4 ${flip ? 'rotate-180' : ''}`} fill="none" aria-hidden>
      <path d="M6 3.5 10.5 8 6 12.500" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

/** Puts the round back to just before a moment. It asks twice, because it replaces the code on that page. */
function TakeUp({ round, index }: { round: Round; index: number }) {
  const [sure, setSure] = useState(false)
  const navigate = useNavigate()
  const moment = round.timeline.moments[index]
  const go = async () => {
    if (!sure) {
      setSure(true)
      window.setTimeout(() => setSure(false), 4000)
      return
    }
    await takeUpFrom(round.replay, round.timeline, moment, round.starter)
    navigate(`/problem/${round.problem.slug}`, { state: { carryOn: moment.kind === 'call' } })
  }
  return (
    <button type="button" onClick={() => void go()} className={`btn-outline press h-9 px-3.5 text-[13px] ${sure ? 'border-brand! text-brand-dark!' : ''}`}>
      {sure ? 'Replace your current code?' : 'Play on from here'}
    </button>
  )
}

function ReviewScreen({ round }: { round: Round }) {
  const review = useReview(round)
  const navigate = useNavigate()
  const { hash, search } = useLocation()
  const main = useRef<HTMLDivElement>(null)
  const count = round.timeline.moments.length
  const asked = new URLSearchParams(search).get('at')
  const at = asked === null ? null : Number(asked) - 1
  const selected = at !== null && Number.isInteger(at) && at >= 0 && at < count ? at : null

  const select = useCallback(
    (index: number | null) => {
      // The hash goes along, because a shared round lives in it.
      navigate({ search: index === null ? '' : `?at=${index + 1}`, hash }, { replace: true })
      const box = main.current
      if (!box) return
      // On a wide screen this half scrolls by itself. On a phone the page does, and the list is below it.
      if (box.scrollHeight > box.clientHeight) box.scrollTo({ top: 0 })
      else if (box.getBoundingClientRect().top < 0) box.scrollIntoView({ block: 'start' })
    },
    [hash, navigate],
  )
  const step = useCallback(
    (by: 1 | -1) => {
      const next = selected === null ? (by > 0 ? 0 : null) : selected + by
      if (next !== null && next >= count) return
      select(next !== null && next < 0 ? null : next)
    },
    [count, select, selected],
  )

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey) return
      const target = event.target as HTMLElement
      if (target.closest('input, textarea, select, [contenteditable=true]')) return
      if (event.key === 'ArrowRight') step(1)
      else if (event.key === 'ArrowLeft') step(-1)
      else if (event.key === 'Escape' && selected !== null) select(null)
      else return
      event.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [select, selected, step])

  const { problem } = round
  return (
    <div className="flex h-full flex-col overflow-y-auto lg:overflow-hidden">
      <header className="replay-band marks-night shrink-0 text-night-ink">
        <div className="mx-auto max-w-[88rem] px-4 pt-3 pb-4 sm:px-6">
          <div className="flex items-center gap-3">
            <Link to={`/problem/${problem.slug}`} className="press group flex min-w-0 items-center gap-1.5 text-[13px] font-semibold text-night-muted hover:text-night-ink">
              <Arrow flip />
              <span className="truncate">{problem.title}</span>
            </Link>
            {round.sample && <span className="shrink-0 rounded-full border border-night-line px-2.5 py-0.5 text-[12px] font-semibold text-night-muted">Sample round</span>}
            <span className="ml-auto" />
            {round.shared || round.sample ? (
              <Link to={`/problem/${problem.slug}`} className="btn-brand press h-8 shrink-0 px-4 py-0 text-[13px]">
                Play it yourself
              </Link>
            ) : (
              review.verdicts && <ShareMenu review={review} />
            )}
          </div>
          <div className="mt-3 grid items-center gap-x-10 gap-y-3 lg:grid-cols-[18rem_minmax(0,1fr)]">
            <Result review={review} />
            <div className="h-40 lg:h-44">
              <EvalGraph timeline={round.timeline} passed={review.passed} total={round.total} verdicts={review.verdicts} voice={review.voice} selected={selected} onSelect={select} />
            </div>
          </div>
        </div>
      </header>

      <div className="bg-surface lg:min-h-0 lg:flex-1">
      <div className="mx-auto grid w-full max-w-[88rem] lg:h-full lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div ref={main} className="marks flex min-w-0 flex-col lg:overflow-y-auto">
          <div className="sticky top-0 z-10 flex items-center gap-2 border-b border-line bg-surface/90 px-4 py-2 backdrop-blur sm:px-6">
            <button type="button" onClick={() => select(null)} aria-current={selected === null ? 'page' : undefined} className={`press h-8 rounded-lg px-3 text-[13px] font-semibold ${selected === null ? 'bg-brand-soft text-ink' : 'text-muted hover:bg-surface-alt hover:text-ink'}`}>
              Overview
            </button>
            <span className="ml-auto text-[12.5px] text-muted tabular-nums">{selected === null ? `${count} moves` : `Move ${selected + 1} of ${count}`}</span>
            <button type="button" onClick={() => step(-1)} disabled={selected === null} className="btn-icon h-8! min-w-8! disabled:opacity-40" aria-label="Previous move" title="Previous move (left arrow)">
              <Arrow flip />
            </button>
            <button type="button" onClick={() => step(1)} disabled={selected === count - 1 || count === 0} className="btn-icon h-8! min-w-8! disabled:opacity-40" aria-label="Next move" title="Next move (right arrow)">
              <Arrow />
            </button>
          </div>

          <div className="px-4 py-5 sm:px-6">
            {review.failure ? (
              <div className="rounded-xl border border-hard/25 bg-hard/[0.05] px-4 py-3.5" role="alert">
                <p className="text-[14px] font-bold text-ink">The tests could not run</p>
                <p className="mt-1 text-[13px] [overflow-wrap:anywhere] text-ink-soft">{review.failure}</p>
                <button type="button" onClick={review.retry} className="btn-outline press mt-3 h-9">
                  Try again
                </button>
              </div>
            ) : selected !== null ? (
              <div key={`${selected}-${review.verdicts ? 1 : 0}`} className="replay-swap flex flex-col gap-4">
                <MomentView review={review} index={selected} />
                {!round.shared && (
                  <div>
                    <TakeUp key={selected} round={round} index={selected} />
                  </div>
                )}
              </div>
            ) : review.verdicts ? (
              <div className="replay-swap">
                <Overview review={review} onOpen={select} />
              </div>
            ) : (
              <p className="py-10 text-center text-[14px] text-muted">Open any move while the tests run.</p>
            )}
          </div>
        </div>

        <aside className="border-line pt-3 lg:min-h-0 lg:overflow-y-auto lg:border-l">
          <MoveList review={review} selected={selected} onSelect={select} />
        </aside>
      </div>
      </div>
    </div>
  )
}

function StoredRound({ id }: { id: string }) {
  return <Opening opened={useStoredRound(id)} />
}

function SampleRound() {
  return <Opening opened={useSampleRound()} />
}

function SharedRound({ data }: { data: string }) {
  return <Opening opened={useSharedRound(data)} />
}

/** A recorded round, taken apart move by move: one from this browser, one that came in a link, or the sample. */
export default function ReplayPage() {
  const { id = '' } = useParams()
  const { hash } = useLocation()
  const data = hash.slice(1)
  if (id === 'sample') return <SampleRound />
  return id === 'shared' ? <SharedRound key={data} data={data} /> : <StoredRound key={id} id={id} />
}

function Opening({ opened }: { opened: Opened }) {
  if (opened.state === 'opening') return <div className="h-full" aria-busy="true" />
  if (opened.state === 'missing') {
    return (
      <Notice title="No round here" href="/problems" action="Pick a round">
        Rounds are kept in the browser they were played in, and this one is not in yours.
      </Notice>
    )
  }
  if (opened.state === 'broken') {
    return (
      <Notice title="This link is cut short" href="/problems" action="Pick a round">
        The round travels inside the link, and part of it is missing. Ask for it again, or play one yourself.
      </Notice>
    )
  }
  if (opened.state === 'outdated') {
    return (
      <Notice title="This round has changed" href={`/problem/${opened.problem.slug}`} action="Play the new one">
        {opened.problem.title} was edited after this was recorded, so the recording no longer fits the code.
      </Notice>
    )
  }
  if (opened.round.timeline.moments.length === 0) {
    return (
      <Notice title="Nothing to review yet" href={`/problem/${opened.round.problem.slug}`} action="Back to the round">
        Change some code or answer a diff, and it shows up here.
      </Notice>
    )
  }
  return <ReviewScreen round={opened.round} />
}
