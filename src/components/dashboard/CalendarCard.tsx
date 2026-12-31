import { useMemo, useState } from 'react'
import { useProgress } from '../../hooks/useProgress'
import { activeDays, currentStreak, dayKey } from './dates'

const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S']
const MONTH = new Intl.DateTimeFormat('en', { month: 'short', year: 'numeric' })

function Arrow({ back, onClick }: { back?: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={back ? 'Previous month' : 'Next month'}
      className="press grid h-7 w-7 place-items-center rounded-full text-muted outline-none hover:bg-surface-alt hover:text-ink focus-visible:ring-2 focus-visible:ring-brand"
    >
      <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" aria-hidden>
        <path
          d={back ? 'M10 3.5 5.5 8l4.5 4.5' : 'M6 3.5 10.5 8 6 12.5'}
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  )
}

export function CalendarCard() {
  const progress = useProgress()
  const today = new Date()
  const todayKey = dayKey(today)
  const [view, setView] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1))

  const active = useMemo(() => activeDays(progress), [progress])
  const streak = currentStreak(active, today)

  const year = view.getFullYear()
  const month = view.getMonth()
  const lead = new Date(year, month, 1).getDay()
  const length = new Date(year, month + 1, 0).getDate()
  const shift = (by: number) => setView(new Date(year, month + by, 1))
  const onThisMonth = year === today.getFullYear() && month === today.getMonth()

  return (
    <section className="card p-4" aria-label="Calendar">
      <header className="mb-3 flex items-center gap-2">
        <button
          type="button"
          onClick={() => setView(new Date(today.getFullYear(), today.getMonth(), 1))}
          disabled={onThisMonth}
          className="text-[15px] font-bold tracking-[-0.01em] text-ink disabled:cursor-default"
          title={onThisMonth ? undefined : 'Back to today'}
        >
          Day {today.getDate()}
        </button>
        <span className="text-[12px] font-medium text-muted">{MONTH.format(view)}</span>
        <span className="ml-auto flex items-center">
          <Arrow back onClick={() => shift(-1)} />
          <Arrow onClick={() => shift(1)} />
        </span>
      </header>

      <div className="grid grid-cols-7 text-center text-[11px] font-semibold text-muted">
        {WEEKDAYS.map((day, index) => (
          <span key={index} className="pb-1.5">
            {day}
          </span>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-y-0.5 text-center">
        {Array.from({ length: lead }, (_, index) => (
          <span key={`lead-${index}`} />
        ))}
        {Array.from({ length }, (_, index) => {
          const date = new Date(year, month, index + 1)
          const key = dayKey(date)
          const isToday = key === todayKey
          const future = key > todayKey
          const lit = active.has(key)
          return (
            <span key={key} className="flex flex-col items-center gap-[3px] py-0.5">
              <span
                className={`grid h-7 w-7 place-items-center rounded-full text-[13px] tabular-nums ${
                  isToday
                    ? 'bg-brand-soft font-bold text-brand-dark shadow-[inset_0_0_0_1px_var(--color-brand-ring)]'
                    : future
                      ? 'text-muted'
                      : lit
                        ? 'font-semibold text-ink'
                        : 'text-ink-soft'
                }`}
                aria-current={isToday ? 'date' : undefined}
              >
                {index + 1}
              </span>
              <span className={`h-1 w-1 rounded-full ${lit ? 'bg-brand' : 'bg-transparent'}`} />
              {lit && <span className="sr-only">active</span>}
            </span>
          )
        })}
      </div>

      <footer className="mt-3 flex items-center border-t border-line pt-3 text-[13px]">
        <span className="font-medium text-muted">Streak</span>
        <span
          className={`ml-auto flex h-7 items-center gap-1.5 rounded-full px-2.5 font-bold tabular-nums ${
            streak ? 'bg-brand-soft text-ink' : 'text-muted'
          }`}
        >
          <svg viewBox="0 0 16 16" className={`h-4 w-4 ${streak ? 'text-brand' : 'text-muted'}`} fill="currentColor" aria-hidden>
            <path d="M8.6 1.2c.3 2.3-1 3.4-2.1 4.6C5.4 7 4.2 8.3 4.2 10.3A3.9 3.9 0 0 0 8 14.5a4 4 0 0 0 3.8-4.2c0-1.6-.7-2.7-1.4-3.4.1 1.2-.4 2-1.1 2.3.4-2.6-.1-5.8-.7-8Z" />
          </svg>
          {streak} {streak === 1 ? 'day' : 'days'}
        </span>
      </footer>
    </section>
  )
}
