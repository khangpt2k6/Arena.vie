import { useEffect, useRef, useState } from 'react'
import type { ReactNode, RefObject } from 'react'
import { allDifficulties, allGroupIds } from '../../problems/catalog'
import { TOPIC_GROUP_LABEL } from '../../problems/types'
import type { Difficulty, TopicGroupId } from '../../problems/types'
import type { ProblemStatus } from '../../lib/storage'
import { Picker } from '../ui/Picker'
import { rareCount, setShowRare, useShowRare } from '../../lib/scope'

export type StatusFilter = 'all' | ProblemStatus
export type SortKey = 'default' | 'intern' | 'difficulty' | 'time' | 'title'
export interface SortState {
  key: SortKey
  dir: 'asc' | 'desc'
}
export interface Filters {
  difficulty: 'all' | Difficulty
  status: StatusFilter
  group: 'all' | TopicGroupId
}

const SORT_LABEL: Record<SortKey, string> = {
  default: 'Default',
  intern: 'Intern odds',
  difficulty: 'Difficulty',
  time: 'Time',
  title: 'Title',
}

const STATUS_LABEL: Record<ProblemStatus, string> = {
  todo: 'Todo',
  attempted: 'Attempted',
  solved: 'Solved',
}

const DIFFICULTY_SHORT: Record<Difficulty, string> = { Easy: 'Easy', Medium: 'Med.', Hard: 'Hard', Advanced: 'Adv.' }
const DIFFICULTY_TEXT: Record<Difficulty, string> = {
  Easy: 'text-easy',
  Medium: 'text-medium',
  Hard: 'text-hard',
  Advanced: 'text-advanced',
}

const ROUND = 'btn-icon press relative w-9 shrink-0'
const ROUND_IDLE = ''
const ROUND_ON = 'border-brand-ring bg-brand-soft text-ink hover:border-brand hover:bg-brand-soft'

const CHIP =
  'press h-7 rounded-full border px-3 text-[13px] font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-brand'
const CHIP_ON = 'border-brand-ring bg-brand-soft text-brand-dark'
const CHIP_OFF = 'border-line bg-surface-alt/70 hover:border-line-strong hover:bg-surface-alt'

/** Closes on a click outside the box, or on Escape, which puts the focus back on the box's own button. */
function useDismiss(box: RefObject<HTMLElement | null>, open: boolean, close: () => void) {
  useEffect(() => {
    if (!open) return
    const onDown = (event: MouseEvent) => {
      if (box.current && !box.current.contains(event.target as Node)) close()
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      box.current?.querySelector('button')?.focus()
      close()
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [box, open, close])
}

function Check({ on }: { on: boolean }) {
  return (
    <svg viewBox="0 0 16 16" className={`h-3.5 w-3.5 text-brand ${on ? '' : 'invisible'}`} fill="none" aria-hidden>
      <path d="m3.5 8.4 3 3 6-6.6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function Popover({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={`animate-fade-up absolute left-0 top-full z-30 mt-2 rounded-2xl border border-line bg-surface shadow-float ${className}`}
    >
      {children}
    </div>
  )
}

function SortMenu({
  sort,
  onSort,
  internRanked,
}: {
  sort: SortState
  onSort: (next: SortState) => void
  /** Only a company with an intern ranking can sort by it. */
  internRanked: boolean
}) {
  const box = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  useDismiss(box, open, () => setOpen(false))
  const custom = sort.key !== 'default'

  const item = 'flex w-full items-center justify-between gap-3 rounded-lg px-2.5 py-1.5 text-left text-[13px] font-medium text-ink transition-colors hover:bg-surface-alt disabled:cursor-not-allowed disabled:text-muted disabled:hover:bg-transparent'

  return (
    <div ref={box} className="relative">
      <button
        type="button"
        onClick={() => setOpen((was) => !was)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label="Sort"
        title="Sort"
        className={`${ROUND} ${custom ? ROUND_ON : ROUND_IDLE}`}
      >
        <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M5 13V3M2.5 5.5 5 3l2.5 2.5M11 3v10M8.5 10.5 11 13l2.5-2.5" />
        </svg>
      </button>
      {open && (
        <Popover className="w-44 p-1.5 max-sm:left-auto max-sm:right-0">
          <div role="menu" aria-label="Sort">
            {(Object.keys(SORT_LABEL) as SortKey[]).map((key) => (
              <button
                key={key}
                type="button"
                role="menuitemradio"
                aria-checked={sort.key === key}
                disabled={key === 'intern' && !internRanked}
                title={key === 'intern' && !internRanked ? 'Pick a company with an intern ranking (Rippling)' : undefined}
                onClick={() => onSort({ key, dir: sort.dir })}
                className={item}
              >
                {SORT_LABEL[key]}
                <Check on={sort.key === key} />
              </button>
            ))}
            <div className="-mx-1.5 my-1.5 border-t border-line" />
            {(['asc', 'desc'] as const).map((dir) => (
              <button
                key={dir}
                type="button"
                role="menuitemradio"
                aria-checked={custom && sort.dir === dir}
                disabled={!custom}
                onClick={() => onSort({ key: sort.key, dir })}
                className={item}
              >
                {dir === 'asc' ? 'Ascending' : 'Descending'}
                <Check on={custom && sort.dir === dir} />
              </button>
            ))}
          </div>
        </Popover>
      )}
    </div>
  )
}

function FilterMenu({
  filters,
  onFilters,
  onClear,
}: {
  filters: Filters
  onFilters: (patch: Partial<Filters>) => void
  onClear: () => void
}) {
  const box = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  useDismiss(box, open, () => setOpen(false))
  const active = filters.difficulty !== 'all' || filters.status !== 'all' || filters.group !== 'all'

  const heading = 'mb-2 text-[12px] font-semibold text-muted'

  return (
    <div ref={box} className="relative">
      <button
        type="button"
        onClick={() => setOpen((was) => !was)}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={active ? 'Filters, some on' : 'Filters'}
        title="Filter"
        className={`${ROUND} ${open ? 'border-line-strong bg-surface-alt text-ink' : ROUND_IDLE}`}
      >
        <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" aria-hidden>
          <path d="M2.2 3h11.6L9.4 8.4v4.4l-2.8 1.4V8.4L2.2 3Z" />
        </svg>
        {active && (
          <span className="animate-pop-in absolute right-[6px] top-[6px] h-2 w-2 rounded-full bg-brand ring-2 ring-surface" />
        )}
      </button>
      {open && (
        <Popover className="w-[280px] p-4 max-sm:left-auto max-sm:right-0">
          <div role="dialog" aria-label="Filters" className="flex flex-col gap-4">
            <div>
              <div className={heading}>Difficulty</div>
              <div className="flex flex-wrap gap-1.5">
                {allDifficulties.map((level) => {
                  const on = filters.difficulty === level
                  return (
                    <button
                      key={level}
                      type="button"
                      aria-pressed={on}
                      onClick={() => onFilters({ difficulty: on ? 'all' : level })}
                      className={`${CHIP} ${on ? CHIP_ON : `${CHIP_OFF} ${DIFFICULTY_TEXT[level]}`}`}
                    >
                      {DIFFICULTY_SHORT[level]}
                    </button>
                  )
                })}
              </div>
            </div>

            <div>
              <div className={heading}>Status</div>
              <div className="flex flex-wrap gap-1.5">
                {(Object.keys(STATUS_LABEL) as ProblemStatus[]).map((value) => {
                  const on = filters.status === value
                  return (
                    <button
                      key={value}
                      type="button"
                      aria-pressed={on}
                      onClick={() => onFilters({ status: on ? 'all' : value })}
                      className={`${CHIP} ${on ? CHIP_ON : `${CHIP_OFF} text-ink-soft hover:text-ink`}`}
                    >
                      {STATUS_LABEL[value]}
                    </button>
                  )
                })}
              </div>
            </div>

            <div>
              <label htmlFor="filter-topic-group" className={`block ${heading}`}>
                Topic group
              </label>
              <Picker
                id="filter-topic-group"
                label="Topic group"
                size="sm"
                value={filters.group}
                onChange={(next) => onFilters({ group: next })}
                groups={[
                  {
                    options: [
                      { value: 'all' as Filters['group'], label: 'Any' },
                      ...allGroupIds.map((id) => ({ value: id as Filters['group'], label: TOPIC_GROUP_LABEL[id] })),
                    ],
                  },
                ]}
              />
            </div>

            <div className="flex justify-end border-t border-line pt-3">
              <button
                type="button"
                onClick={onClear}
                disabled={!active}
                className="btn-ghost press px-3 py-1 text-[13px]"
              >
                Clear
              </button>
            </div>
          </div>
        </Popover>
      )}
    </div>
  )
}

function SolvedRing({ solved, total }: { solved: number; total: number }) {
  const r = 7
  const length = 2 * Math.PI * r
  const share = total ? solved / total : 0
  return (
    <svg viewBox="0 0 18 18" className="h-[18px] w-[18px] -rotate-90" aria-hidden>
      <circle cx="9" cy="9" r={r} fill="none" stroke="currentColor" strokeWidth="2" className="text-line" />
      {/* A round cap draws a dot even at nothing. */}
      {solved > 0 && (
        <circle
          cx="9"
          cy="9"
          r={r}
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeDasharray={`${share * length} ${length}`}
          className="text-brand transition-[stroke-dasharray] duration-700"
        />
      )}
    </svg>
  )
}

function RareToggle() {
  const show = useShowRare()
  return (
    <button
      type="button"
      onClick={() => setShowRare(!show)}
      aria-pressed={show}
      title={show ? 'Hide problems intern loops rarely ask' : 'Show problems intern loops rarely ask'}
      className={`${CHIP} flex items-center gap-1.5 ${show ? CHIP_ON : CHIP_OFF}`}
    >
      Rarely asked
      <span className={`rounded-full px-1.5 text-[11px] font-bold leading-[18px] tabular-nums ${show ? 'bg-surface text-brand-dark' : 'bg-surface text-muted'}`}>
        {rareCount}
      </span>
    </button>
  )
}

export function ListToolbar({
  query,
  onQuery,
  sort,
  onSort,
  filters,
  onFilters,
  onClearFilters,
  solved,
  total,
  onShuffle,
  favoritesOnly,
  onFavorites,
  internRanked = false,
}: {
  query: string
  onQuery: (value: string) => void
  sort: SortState
  onSort: (next: SortState) => void
  internRanked?: boolean
  filters: Filters
  onFilters: (patch: Partial<Filters>) => void
  onClearFilters: () => void
  solved: number
  total: number
  onShuffle: () => void
  favoritesOnly: boolean
  onFavorites: () => void
}) {
  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-3">
      <label className="relative flex min-w-[160px] flex-1 items-center sm:w-64 sm:flex-none">
        <span className="sr-only">Search questions</span>
        <svg viewBox="0 0 16 16" className="pointer-events-none absolute left-3 h-4 w-4 text-muted" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden>
          <circle cx="7" cy="7" r="4.6" />
          <path d="m10.5 10.5 3 3" />
        </svg>
        <input
          type="search"
          value={query}
          onChange={(event) => onQuery(event.target.value)}
          placeholder="Search questions"
          className="input h-9 rounded-full pl-9 pr-3 text-[14px] [&::-webkit-search-cancel-button]:cursor-pointer"
        />
      </label>

      <SortMenu sort={sort} onSort={onSort} internRanked={internRanked} />
      <FilterMenu filters={filters} onFilters={onFilters} onClear={onClearFilters} />

      {/* The sidebar holds this on a wide screen. */}
      <button
        type="button"
        onClick={onFavorites}
        aria-pressed={favoritesOnly}
        aria-label="Favorites"
        title="Favorites"
        className={`${ROUND} lg:hidden ${favoritesOnly ? ROUND_ON : ROUND_IDLE}`}
      >
        <svg viewBox="0 0 16 16" className="h-4 w-4" aria-hidden>
          <path
            d="m8 1.8 1.9 3.9 4.3.6-3.1 3 .7 4.3L8 11.6l-3.8 2 .7-4.3-3.1-3 4.3-.6L8 1.8Z"
            fill={favoritesOnly ? 'currentColor' : 'none'}
            stroke="currentColor"
            strokeWidth="1.3"
            strokeLinejoin="round"
          />
        </svg>
      </button>

      {/* Off by default: the list is the intern set. On adds the problems
          intern loops rarely ask. See src/problems/tiers.ts. */}
      <RareToggle />

      <div className="ml-auto flex items-center gap-2">
        {/* The progress card holds this on a wide screen. */}
        <span className="flex items-center gap-2 text-[13px] font-semibold tabular-nums text-ink-soft xl:hidden">
          <SolvedRing solved={solved} total={total} />
          <span>
            <span className="text-ink">{solved}</span>/{total} Solved
          </span>
        </span>
        <button
          type="button"
          onClick={onShuffle}
          aria-label="Random unsolved problem"
          title="Random"
          className={ROUND}
        >
          <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M1.8 4.2h2.4c3.6 0 4 7.6 7.6 7.6h2.4M1.8 11.8h2.4c1.4 0 2.2-1.1 2.9-2.4M14.2 4.2h-2.4c-1.4 0-2.2 1.1-2.9 2.4M12.4 2.4l1.8 1.8-1.8 1.8M12.4 10l1.8 1.8-1.8 1.8" />
          </svg>
        </button>
      </div>
    </div>
  )
}
