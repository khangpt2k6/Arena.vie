import type { MouseEvent, ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { problemsBySlug } from '../problems/catalog'
import { warmProblem } from '../lib/problemPages'
import type { Difficulty, ProblemCard } from '../problems/types'
import { useProgress } from '../hooks/useProgress'
import { isJudgedSolved, setMarkedDone } from '../lib/storage'
import type { ProblemProgress, ProblemStatus } from '../lib/storage'
import { toggleFavorite, useFavorites } from '../lib/favorites'
import { Sparkle } from './brand/Sparkle'
import { EmptyState } from './ui/EmptyState'
import { CompanyTagMark } from './companies/CompanyTagMark'
import { COMPANY_TAGS, companiesOf } from '../data/companyTags'
import type { CompanyTag } from '../problems/types'
import { coreLevelCount } from '../lib/pacing'
import { isFreeProblem, useVip } from '../lib/access'
import { VipChip } from './vip/Vip'

/**
 * The problem list, shared by the list page and the roadmap.
 *
 * Numbers come from the position in the full catalogue rather than from the
 * position in the slice being drawn, so problem 14 is problem 14 wherever it is
 * listed.
 *
 * Every cell has a fixed track and clips its own content, so a problem with
 * seven levels can never draw into the time column next to it. On a phone the
 * title takes a line to itself and the rest goes under it.
 */

const numberOf = new Map([...problemsBySlug.keys()].map((slug, index) => [slug, index]))

const GRID =
  'grid grid-cols-[20px_minmax(0,1fr)_28px] items-center gap-2 sm:grid-cols-[20px_minmax(0,1fr)_76px_44px_48px_28px] sm:gap-4'

const DIFFICULTY_SHORT: Record<Difficulty, string> = { Easy: 'Easy', Medium: 'Med.', Hard: 'Hard', Advanced: 'Adv.' }
const DIFFICULTY_TEXT: Record<Difficulty, string> = {
  Easy: 'text-easy',
  Medium: 'text-medium',
  Hard: 'text-hard',
  Advanced: 'text-advanced',
}

function minutes(value: number): string {
  if (value < 100) return `${value}m`
  const hours = value / 60
  return `${Number.isInteger(hours) ? hours : hours.toFixed(1)}h`
}

/**
 * The target until time has gone into it, then what has gone in against the
 * target. A problem nobody has opened shows what it is expected to cost.
 */
function timeLabel(problem: ProblemCard, entry: ProblemProgress | undefined): string {
  const target = entry?.targetMinutes ?? problem.budgetMinutes
  if (!entry?.spentMs) return minutes(target)
  const spent = entry.spentMs < 60_000 ? '<1m' : minutes(Math.round(entry.spentMs / 60_000))
  return `${spent}/${minutes(target)}`
}

function StatusMark({ value }: { value: ProblemStatus }) {
  if (value === 'solved') {
    return (
      <span title="Solved" className="animate-pop-in block text-easy">
        <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" aria-hidden>
          <path d="m3.2 8.4 3.1 3.1 6.5-7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <span className="sr-only">Solved</span>
      </span>
    )
  }
  if (value === 'attempted') {
    return (
      <span title="Attempted" className="block text-medium">
        <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" aria-hidden>
          <circle cx="8" cy="8" r="5.6" stroke="currentColor" strokeWidth="1.5" />
          <path d="M8 2.4a5.6 5.6 0 0 1 0 11.2Z" fill="currentColor" />
        </svg>
        <span className="sr-only">Attempted</span>
      </span>
    )
  }
  return <span className="block h-4 w-4" aria-hidden />
}

/**
 * The status cell, as a button. Ticks a problem done by hand, for one solved
 * somewhere else, and unticks a hand mark. A judged solve is a result, so it
 * stays put and the cell is not a button at all.
 */
function StatusToggle({ slug, entry }: { slug: string; entry: ProblemProgress | undefined }) {
  const status = entry?.status ?? 'todo'
  if (isJudgedSolved(entry)) return <StatusMark value="solved" />
  const done = status === 'solved'
  const label = done ? 'Marked done. Click to unmark' : 'Mark as done'
  const click = (event: MouseEvent) => {
    event.preventDefault()
    event.stopPropagation()
    setMarkedDone(slug, !done)
  }
  return (
    <button
      type="button"
      onClick={click}
      aria-pressed={done}
      aria-label={label}
      title={label}
      className="press group/tick relative z-10 -m-1.5 grid h-7 w-7 place-items-center rounded-full outline-none hover:bg-surface focus-visible:ring-2 focus-visible:ring-brand"
    >
      {done ? (
        <StatusMark value="solved" />
      ) : (
        <>
          <span className="group-hover/tick:hidden group-focus-visible/tick:hidden">
            <StatusMark value={status} />
          </span>
          <span className="hidden text-muted group-hover/tick:block group-focus-visible/tick:block" aria-hidden>
            <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none">
              <path d="m3.2 8.4 3.1 3.1 6.5-7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
        </>
      )}
    </button>
  )
}

function DailyMark() {
  return (
    <span title="Problem of the day" className="grid h-4 w-4 place-items-center text-brand">
      <Sparkle size={17} duration={3} />
      <span className="sr-only">Problem of the day</span>
    </span>
  )
}

/**
 * One segment per level, in a fixed total width. Stretch levels are drawn lighter, so a row whose core
 * is done reads as done even with the stretch still open.
 */
function LevelMeter({ cleared, total, core }: { cleared: number; total: number; core: number }) {
  const count = Math.max(1, total)
  // A single stage problem has no levels listed, and its one segment is core.
  const coreCount = total > 0 ? core : count
  const coreDone = coreCount < count && cleared >= coreCount
  const label = coreDone && cleared < count ? `Levels ${cleared}/${count}, core done` : `Levels ${cleared}/${count}`
  return (
    <span className="flex w-11 items-center gap-[2px] overflow-hidden" title={label}>
      {Array.from({ length: count }, (_, index) => {
        const stretch = index >= coreCount
        const done = index < cleared
        return (
          <span
            key={index}
            className={`min-w-0 flex-1 rounded-[1.5px] transition-colors duration-500 ${
              stretch ? 'h-[3px]' : 'h-[5px]'
            } ${done ? (stretch ? 'bg-brand/60' : 'bg-brand') : stretch ? 'bg-line' : 'bg-line-strong'}`}
          />
        )
      })}
      <span className="sr-only">
        {cleared} of {count} levels{coreDone ? ', core done' : ''}
      </span>
    </span>
  )
}

function StarButton({ slug, on }: { slug: string; on: boolean }) {
  const click = (event: MouseEvent) => {
    event.preventDefault()
    event.stopPropagation()
    toggleFavorite(slug)
  }
  return (
    <button
      type="button"
      onClick={click}
      aria-pressed={on}
      aria-label={on ? 'Unstar' : 'Star'}
      title={on ? 'Unstar' : 'Star'}
      className={`press relative z-10 grid h-7 w-7 place-items-center rounded-full outline-none hover:bg-surface focus-visible:ring-2 focus-visible:ring-brand ${
        on
          ? 'text-brand'
          : 'text-muted hover:text-ink focus-visible:opacity-100 group-hover:opacity-100 [@media(hover:hover)]:opacity-0'
      }`}
    >
      <svg viewBox="0 0 16 16" className="h-4 w-4" aria-hidden>
        <path
          d="m8 1.8 1.9 3.9 4.3.6-3.1 3 .7 4.3L8 11.6l-3.8 2 .7-4.3-3.1-3 4.3-.6L8 1.8Z"
          fill={on ? 'currentColor' : 'none'}
          stroke="currentColor"
          strokeWidth="1.3"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  )
}

function Row({
  problem,
  entry,
  striped,
  starred,
  daily = false,
  note,
  vip,
}: {
  problem: ProblemCard
  entry: ProblemProgress | undefined
  striped: boolean
  starred: boolean
  daily?: boolean
  note?: ReactNode
  /** Company tags are VIP, and a VIP reader sees no locks. */
  vip: boolean
}) {
  const number = (numberOf.get(problem.slug) ?? 0) + 1
  // A chunk is a few kB, so pointing at a row is enough to start it.
  const warm = () => warmProblem(problem.slug)

  return (
    <li
      className={`${GRID} row-hover group relative rounded-xl px-2.5 py-2 hover:bg-line/60 sm:h-11 sm:px-3 sm:py-0 has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-brand ${
        daily ? 'bg-brand-soft/70' : striped ? 'bg-surface-alt/80' : ''
      }`}
    >
      {daily ? <DailyMark /> : <StatusToggle slug={problem.slug} entry={entry} />}
      {/* The link's overlay covers the row, so the whole row opens the problem
          and the status and star buttons sit above it. */}
      <span className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1 sm:contents">
        <span className="contents min-w-0 items-center gap-2 sm:flex">
          <Link
            to={`/problem/${problem.slug}`}
            onPointerEnter={warm}
            onFocus={warm}
            className="min-w-0 truncate text-sm font-medium text-ink outline-none after:absolute after:inset-0 after:rounded-xl max-sm:basis-full"
          >
            {/* Its number would put 248 above 1. */}
            <span className="tabular-nums text-muted">{daily ? 'Today:' : `${number}.`}</span> {problem.title}
          </Link>
          <span className="flex shrink-0 items-center gap-2 empty:hidden max-sm:order-1">
            {problem.kind === 'quiz' && (
              <span
                title="Output quiz: what does this code log?"
                className="shrink-0 rounded-full bg-brand-soft px-1.5 py-px text-[10px] font-bold tracking-[0.04em] text-brand-dark uppercase ring-1 ring-inset ring-brand-ring/70"
              >
                Quiz
              </span>
            )}
            {problem.kind === 'design' && (
              <span
                title="System design round: requirements, a whiteboard and follow-ups"
                className="shrink-0 rounded-full bg-brand-soft px-1.5 py-px text-[10px] font-bold tracking-[0.04em] text-brand-dark uppercase ring-1 ring-inset ring-brand-ring/70"
              >
                Design
              </span>
            )}
            {!vip && !isFreeProblem(problem) && <VipChip />}
            {vip && <CompanyMarks ids={companiesOf(problem)} />}
            {note}
          </span>
        </span>
        <span className="min-w-0 truncate text-[12px] tabular-nums text-muted sm:text-[13px]">
          {timeLabel(problem, entry)}
        </span>
        <span className={`min-w-0 truncate text-[12px] font-medium sm:text-[13px] ${DIFFICULTY_TEXT[problem.difficulty]}`}>
          {DIFFICULTY_SHORT[problem.difficulty]}
        </span>
      </span>
      <span className="hidden min-w-0 overflow-hidden sm:block">
        <LevelMeter
          cleared={entry?.levelsCleared ?? 0}
          total={problem.levels.length}
          core={coreLevelCount(problem)}
        />
      </span>
      <StarButton slug={problem.slug} on={starred} />
    </li>
  )
}

/**
 * A problem's companies, two at most and then a count. A problem asked at nine
 * companies drew nine logos and pushed its own title out of the row; the
 * count's tooltip still names every one. A phone has no room for them.
 */
function CompanyMarks({ ids }: { ids: CompanyTag[] }) {
  if (ids.length === 0) return null
  const shown = ids.slice(0, 2)
  const rest = ids.slice(2)
  return (
    <span className="flex shrink-0 items-center gap-1 max-sm:hidden">
      {shown.map((id) => (
        <CompanyTagMark key={id} id={id} />
      ))}
      {rest.length > 0 && (
        <span
          title={`Also asked at ${rest.map((id) => COMPANY_TAGS[id].name).join(', ')}`}
          className="grid h-[18px] min-w-[22px] place-items-center rounded-full bg-surface-alt px-1 text-[10.5px] font-bold tabular-nums text-muted ring-1 ring-inset ring-line"
        >
          +{rest.length}
        </span>
      )}
    </span>
  )
}

export function ProblemRows({
  items,
  empty = 'No matches',
  pinned,
  bare = false,
  note,
}: {
  items: readonly ProblemCard[]
  empty?: string
  /** Held above the list, marked with a sparkle instead of a status. */
  pinned?: ProblemCard
  /** No frame, for a caller that already sits the list on a card. */
  bare?: boolean
  /** A small mark after a row's company tags, such as its intern odds. */
  note?: (problem: ProblemCard) => ReactNode
}) {
  const progress = useProgress()
  const favorites = useFavorites()
  const vip = useVip()
  // Nothing to pin above an empty result, or the empty state reads as a match.
  const daily = items.length > 0 ? pinned : undefined
  const offset = daily ? 1 : 0

  return (
    <div className={bare ? '' : 'card p-1.5'}>
      <ul className="stagger">
        {daily && (
          <Row
            daily
            problem={daily}
            entry={progress[daily.slug]}
            striped
            starred={favorites.has(daily.slug)}
            vip={vip}
          />
        )}
        {items.map((problem, index) => (
          <Row
            key={problem.slug}
            problem={problem}
            entry={progress[problem.slug]}
            striped={(index + offset) % 2 === 0}
            starred={favorites.has(problem.slug)}
            note={note?.(problem)}
            vip={vip}
          />
        ))}
      </ul>

      {items.length === 0 && <EmptyState title={empty} className="py-8" />}
    </div>
  )
}
