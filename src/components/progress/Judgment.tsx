import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getQueue } from '../../lib/queue/store'
import { listReplays } from '../../lib/replay/store'
import type { StoredReplay } from '../../lib/replay/store'
import type { CallMark, TakeTruth } from '../../lib/replay/verdict'
import { loadRook, truthsOf } from '../../lib/rook'
import { seenInQueue, seenInRound, spotsOf } from '../../lib/spots'
import type { Spot } from '../../lib/spots'
import { getCard } from '../../problems/catalog'
import { loadDiffs } from '../../problems/diffs'
import { MARKS, MarkBadge } from '../replay/marks'
import '../replay/replay.css'

interface Record {
  rounds: StoredReplay[]
  spots: Spot[]
  /** Pull requests answered in the queue. */
  answered: number
}

/** Rounds shown before "All rounds". */
const FIRST = 4
/** The marks worth counting in one line, the good news first. */
const COUNTED: CallMark[][] = [['brilliant', 'catch'], ['good'], ['mistake', 'blunder']]

async function load(): Promise<Record> {
  const rounds = (await listReplays()).filter(({ replay }) => replay.events.some(({ k }) => k === 'call' || k === 'submit'))
  const truths = new Map<string, (take: string) => TakeTruth | undefined>()
  await Promise.all(
    [...new Set(rounds.filter(({ replay }) => replay.agent === 'rook').map(({ slug }) => slug))].map(async (slug) => {
      const script = await loadRook(slug)
      if (script) truths.set(slug, truthsOf(script))
    }),
  )
  const { met } = getQueue()
  const answered = Object.keys(met).length
  const bank = answered ? await loadDiffs() : []
  const inRounds = rounds.flatMap(({ replay, slug }) => (truths.has(slug) ? seenInRound(replay, truths.get(slug)!) : []))
  return { rounds, answered, spots: spotsOf([...inRounds, ...seenInQueue(bank, met)]) }
}

const day = (at: number) => new Date(at).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })

function Round({ round: { id, open, replay, result, slug } }: { round: StoredReplay }) {
  const title = (getCard(slug)?.title ?? slug).replace(/^AI Round:\s*/, '')
  return (
    <li className="relative flex min-h-14 items-center gap-3.5 rounded-xl px-3 py-2 hover:bg-line/60 has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-brand">
      <span className="w-9 shrink-0 text-center font-display text-[20px] font-semibold tracking-[-0.04em] tabular-nums text-ink">{result?.score ?? '-'}</span>
      <span className="min-w-0 flex-1">
        <Link to={open ? `/problem/${slug}` : `/replay/${id}`} className="block truncate text-sm font-semibold text-ink outline-none after:absolute after:inset-0">
          {title}
        </Link>
        <span className="block truncate text-[12.5px] tabular-nums text-muted">
          {day(replay.startedAt)}
          {open ? ', still open' : result ? `, ${result.passed} of ${result.total} tests` : ', not reviewed yet'}
        </span>
      </span>
      {result && !open && (
        <span className="marks flex shrink-0 items-center gap-2.5 text-[13px] font-semibold tabular-nums text-ink-soft">
          {COUNTED.map((marks) => {
            const count = marks.reduce((sum, mark) => sum + (result.marks[mark] ?? 0), 0)
            return (
              count > 0 && (
                <span key={marks[0]} title={MARKS[marks[0]].label} className="flex items-center gap-1">
                  <MarkBadge mark={marks[0]} hollow={marks[0] === 'brilliant'} size={18} />
                  <span className="sr-only">{MARKS[marks[0]].label}: </span>
                  {count}
                </span>
              )
            )
          })}
        </span>
      )}
    </li>
  )
}

/** One lamp for every wrong change somebody was shown: blue when they stopped it, amber when it went in. Opens a drill of that kind. */
function Lamps({ spot: { label, stopped, theme, through } }: { spot: Spot }) {
  return (
    <li className="relative flex min-h-14 items-center gap-4 rounded-xl px-3 py-2 hover:bg-line/60 has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-brand">
      <span className="min-w-0 flex-1">
        <Link to={`/queue?theme=${theme}`} className="block truncate text-sm font-semibold text-ink outline-none after:absolute after:inset-0">
          {label}
        </Link>
        <span className="block text-[12.5px] tabular-nums text-muted">
          {through ? `${through} of ${stopped + through} got in` : stopped > 1 ? `All ${stopped} stopped` : 'Stopped'}
        </span>
      </span>
      <span aria-hidden="true" className="flex max-w-[50%] flex-wrap justify-end gap-1">
        {Array.from({ length: stopped + through }, (_, at) => (
          <i key={at} className={`h-2.5 w-2.5 rounded-full ${at < stopped ? 'bg-brand' : 'bg-[#f5a524]'}`} />
        ))}
      </span>
    </li>
  )
}

/**
 * What somebody does with an AI's work, over every round and pull request so
 * far. The solved counts above it say nothing about that.
 */
export function Judgment() {
  const [record, setRecord] = useState<Record | null>(null)
  const [all, setAll] = useState(false)
  useEffect(() => {
    let left = false
    void load().then((found) => !left && setRecord(found))
    return () => {
      left = true
    }
  }, [])
  if (!record) return null
  const { answered, rounds, spots } = record

  if (rounds.length + answered === 0) {
    return (
      <section aria-labelledby="judgment-title" className="card mt-4 flex flex-wrap items-center gap-x-6 gap-y-4 p-5 sm:p-6">
        <div className="min-w-0 flex-1 basis-72">
          <h2 id="judgment-title" className="font-display text-[19px] font-semibold tracking-[-0.03em] text-ink">
            Where do bugs get past you?
          </h2>
          <p className="mt-1.5 text-[14.5px] text-ink-soft">Judge a few of an AI's changes and this shows which kinds slip through.</p>
        </div>
        <span className="flex flex-wrap items-center gap-3">
          <Link to="/queue" className="btn-brand press h-10 px-5 text-[14px]">
            Open the merge queue
          </Link>
          <Link to="/replay/sample" className="btn-outline press h-10 px-4 text-[14px]">
            See a sample review
          </Link>
        </span>
      </section>
    )
  }

  const shown = all ? rounds : rounds.slice(0, FIRST)
  return (
    <div className="mt-4 grid items-start gap-4 lg:grid-cols-2">
      <section aria-labelledby="rounds-title" className="card p-2 sm:p-2.5">
        <header className="flex items-center px-3 pt-2 pb-1.5">
          <h2 id="rounds-title" className="flex-1 text-[14px] font-bold tracking-[-0.01em] text-ink">
            Rounds with an AI
          </h2>
          {rounds.length > FIRST && (
            <button type="button" aria-expanded={all} onClick={() => setAll(!all)} className="press rounded-md px-1.5 text-[13px] font-semibold text-brand-dark hover:underline">
              {all ? 'Fewer' : `All ${rounds.length}`}
            </button>
          )}
        </header>
        {rounds.length ? (
          <ul>
            {shown.map((round) => (
              <Round key={round.id} round={round} />
            ))}
          </ul>
        ) : (
          <p className="px-3 pt-1 pb-3 text-[14px] text-ink-soft">
            None yet.{' '}
            <Link to="/problem/ai-ride-fares" className="font-semibold text-brand-dark hover:underline">
              Play one with Rook
            </Link>
          </p>
        )}
      </section>
      <section aria-labelledby="spots-title" className="card p-2 sm:p-2.5">
        <header className="px-3 pt-2 pb-1">
          <h2 id="spots-title" className="text-[14px] font-bold tracking-[-0.01em] text-ink">
            Where bugs get past you
          </h2>
        </header>
        {spots.length ? (
          <ul>
            {spots.map((spot) => (
              <Lamps key={spot.theme} spot={spot} />
            ))}
          </ul>
        ) : (
          <p className="px-3 pt-1 pb-3 text-[14px] text-ink-soft">No wrong change has come up yet.</p>
        )}
        <p className="px-3 pt-1 pb-2.5 text-[13px]">
          <Link to="/queue" className="font-semibold text-brand-dark hover:underline">
            Practice in the merge queue
          </Link>
        </p>
      </section>
    </div>
  )
}
