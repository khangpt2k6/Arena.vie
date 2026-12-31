import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { CompanyTagMark } from '../components/companies/CompanyTagMark'
import { TONES } from '../components/loops/kinds'
import { MiniTrack } from '../components/loops/Track'
import { PageHeader } from '../components/ui/PageHeader'
import { COMPANY_TAGS } from '../data/companyTags'
import { LOOPS } from '../data/loops'
import type { CompanyLoop, RoundKind } from '../data/loops/types'
import { useProgress } from '../hooks/useProgress'
import { lengthOf, spellMinutes } from '../lib/loops/length'
import { standing } from '../lib/loops/play'
import { dayOf, daysBetween } from '../lib/loops/state'
import { useLoops } from '../lib/loops/store'

const has = (...kinds: RoundKind[]) => (loop: CompanyLoop) => loop.rounds.some(({ kind }) => kinds.includes(kind))

const FILTERS: { id: string; label: string; keep: (loop: CompanyLoop) => boolean }[] = [
  { id: 'all', label: 'All', keep: () => true },
  { id: 'ai', label: 'An AI in the round', keep: has('ai') },
  { id: 'review', label: 'Code review', keep: has('review') },
  { id: 'test', label: 'Timed test', keep: has('assessment') },
  { id: 'practical', label: 'Practical coding', keep: has('practical') },
  { id: 'design', label: 'Design', keep: has('design') },
]

const nameOf = ({ company }: CompanyLoop) => COMPANY_TAGS[company].name
const LONGEST = Math.max(...LOOPS.map((loop) => lengthOf(loop).minutes))
const HOURS = Array.from({ length: Math.floor(LONGEST / 60) + 1 }, (_, hour) => hour)

/** `/loops`: how every company here interviews, on one scale. */
export default function LoopsPage() {
  const [params, setParams] = useSearchParams()
  const progress = useProgress()
  const { dates } = useLoops()
  const [today] = useState(() => dayOf(new Date()))
  const filter = FILTERS.find(({ id }) => id === params.get('with')) ?? FILTERS[0]
  const daysTo = ({ company }: CompanyLoop) => {
    const days = dates[company] ? daysBetween(today, dates[company]) : -1
    return days < 0 ? Infinity : days
  }
  // The ones somebody has a day for come first, and then the alphabet.
  const shown = LOOPS.filter(filter.keep).sort((a, b) => {
    const [first, second] = [daysTo(a), daysTo(b)]
    return first === second ? nameOf(a).localeCompare(nameOf(b)) : first - second
  })

  return (
    <div className="mx-auto max-w-[1160px] px-4 pb-24">
      <PageHeader title="Interview loops" count={shown.length} />
      <p className="-mt-2 max-w-[62ch] text-[16px] leading-6 text-ink-soft sm:-mt-3">
        How {LOOPS.length} companies interview a software engineering intern, drawn to scale. Pick yours, then play it round by round.
      </p>

      <div className="scroll-strip -mx-4 mt-5 flex gap-1.5 overflow-x-auto px-4 pb-1">
        {FILTERS.map(({ id, label, keep }) => (
          <button
            key={id}
            type="button"
            aria-pressed={filter.id === id}
            onClick={() => setParams(id === 'all' ? {} : { with: id }, { replace: true })}
            className={`press flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[13.5px] font-semibold whitespace-nowrap outline-none focus-visible:ring-2 focus-visible:ring-brand ${
              filter.id === id ? 'bg-brand-soft text-brand-dark shadow-[inset_0_0_0_1px_var(--color-brand-ring)]' : 'text-ink-soft hover:bg-surface hover:text-ink'
            }`}
          >
            {label}
            <span className="text-[12px] tabular-nums opacity-80">{LOOPS.filter(keep).length}</span>
          </button>
        ))}
      </div>

      <div className="card mt-4 overflow-clip">
        <div className="loop-legend">
          <ul className="flex flex-wrap gap-x-5 gap-y-1.5">
            {TONES.map(({ tone, label }) => (
              <li key={tone} className="flex items-center gap-2 text-[13px] text-ink-soft">
                <i className="loop-key" data-tone={tone} aria-hidden="true" />
                {label}
              </li>
            ))}
          </ul>
          <div className="loop-hours" aria-hidden="true">
            {HOURS.map((hour) => (
              <span key={hour} style={{ left: `${(hour * 60 * 100) / LONGEST}%` }}>
                {hour ? `${hour} h` : '0'}
              </span>
            ))}
          </div>
        </div>
        <ul>
          {shown.map((loop) => {
            const { minutes, guessed } = lengthOf(loop)
            const solved = standing(loop, progress).reduce((sum, entry) => sum + entry.solved, 0)
            const days = daysTo(loop)
            return (
              <li key={loop.company} className="loop-row">
                <CompanyTagMark id={loop.company} size={36} />
                <span className="min-w-0">
                  <Link to={`/loop/${loop.company}`} className="block truncate text-[15px] font-bold text-ink outline-none after:absolute after:inset-0">
                    {nameOf(loop)}
                  </Link>
                  <span className="block truncate text-[13px] text-muted">
                    {days === Infinity ? '' : days === 0 ? 'Today. ' : `In ${days} ${days === 1 ? 'day' : 'days'}. `}
                    {loop.rounds.length} rounds, {guessed ? 'about ' : ''}
                    {spellMinutes(minutes)}
                    {solved > 0 && `, ${solved} solved`}
                  </span>
                </span>
                <MiniTrack rounds={loop.rounds} longest={LONGEST} />
              </li>
            )
          })}
        </ul>
      </div>
      <p className="mt-4 max-w-[75ch] text-[13.5px] leading-6 text-muted">
        Put together from public candidate reports and the companies' own pages. A round whose length nobody reports is drawn as 45 minutes. Arena is not affiliated with these companies.
      </p>
    </div>
  )
}
