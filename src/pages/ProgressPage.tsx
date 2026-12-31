import { useEffect, useId, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { allDifficulties } from '../problems/catalog'
import { tally, useVisibleProblems } from '../lib/scope'
import { CATEGORY_LABEL } from '../problems/types'
import type { Category, Difficulty, ProblemCard } from '../problems/types'
import {
  exportProgress,
  importProgress,
  resetEverything,
} from '../lib/storage'
import type { ProblemProgress } from '../lib/storage'
import { useProgress } from '../hooks/useProgress'
import { DifficultyBadge, LevelPips, StatusDot } from '../components/badges'
import { scoreLabel } from '../lib/analysis'
import { formatDuration } from '../lib/clock'
import { PageHeader } from '../components/ui/PageHeader'
import { EmptyState } from '../components/ui/EmptyState'
import { Judgment } from '../components/progress/Judgment'

const CATEGORIES = ['algorithm', 'javascript', 'pattern', 'classic', 'icf', 'debug', 'integration', 'tutorial', 'codebase', 'review', 'ai', 'design'] as const

// A missing category here is invisible at runtime, so make it a build error.
export const _progressCategoriesExhaustive: Exclude<Category, (typeof CATEGORIES)[number]> extends never
  ? 1
  : never = 1

/*
 * The hero tile is navy in both themes, like the banners on the list page, so
 * its difficulty colours are fixed at the ones the dark theme uses.
 */
const NIGHT_HUE: Record<Difficulty, string> = {
  Easy: '#2dd4bf',
  Medium: '#fbbf24',
  Hard: '#f87171',
  Advanced: '#f472d0',
}

// Problem rows: status, title, difficulty, levels, time, score. Levels and time drop on a phone.
const ROW =
  'grid h-11 grid-cols-[20px_minmax(0,1fr)_68px_44px] items-center gap-3 px-3 sm:grid-cols-[20px_minmax(0,1fr)_72px_104px_96px_48px]'

function formatDate(value: number): string {
  return new Date(value).toLocaleString(undefined, {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })
}

/** Hours and minutes for a tile, where seconds are noise. */
function spentLabel(ms: number): string {
  const minutes = Math.round(ms / 60_000)
  if (minutes < 1) return '<1m'
  const hours = Math.floor(minutes / 60)
  return hours ? `${hours}h ${minutes % 60}m` : `${minutes}m`
}

function scoreTone(score: number): string {
  if (score >= 85) return 'bg-brand-soft text-brand-dark'
  if (score >= 65) return 'bg-easy/12 text-easy'
  if (score >= 40) return 'bg-medium/15 text-grade-part'
  return 'bg-hard/12 text-hard'
}

/** False for the first frame, so rings and bars grow in from nothing. */
function useArrived(): boolean {
  const [arrived, setArrived] = useState(false)
  useEffect(() => {
    const frame = requestAnimationFrame(() => setArrived(true))
    return () => cancelAnimationFrame(frame)
  }, [])
  return arrived
}

function AuroraGradient({ id }: { id: string }) {
  return (
    <linearGradient id={id} x1="1" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="var(--color-aurora-1)" />
      <stop offset="1" stopColor="var(--color-aurora-2)" />
    </linearGradient>
  )
}

function SolvedHero({
  solved,
  total,
  byDifficulty,
}: {
  solved: number
  total: number
  byDifficulty: { level: Difficulty; done: number; of: number }[]
}) {
  const id = `hero${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  const arrived = useArrived()
  const percent = total ? (solved / total) * 100 : 0

  return (
    <section
      aria-label="Solved"
      className="relative col-span-2 overflow-hidden rounded-2xl bg-[linear-gradient(135deg,var(--color-night),var(--color-night-2))] p-5 text-white shadow-pop ring-1 ring-inset ring-night-line sm:p-6 lg:row-span-2"
    >
      <div
        aria-hidden="true"
        className="animate-drift pointer-events-none absolute -left-24 -top-32 h-80 w-[28rem] rounded-full bg-[radial-gradient(closest-side,rgb(47_91_255/0.38),transparent)] [--drift-dur:22s]"
      />

      <div className="relative flex h-full flex-col gap-6 sm:flex-row sm:items-center sm:gap-8">
        <div className="relative mx-auto grid h-[168px] w-[168px] shrink-0 place-items-center sm:mx-0">
          <svg viewBox="0 0 120 120" className="absolute inset-0 h-full w-full -rotate-90" aria-hidden="true">
            <defs>
              <AuroraGradient id={id} />
            </defs>
            <circle cx="60" cy="60" r="50" fill="none" stroke="rgb(255 255 255 / 0.1)" strokeWidth="10" />
            {solved > 0 && (
              <circle
                cx="60"
                cy="60"
                r="50"
                fill="none"
                stroke={`url(#${id})`}
                strokeWidth="10"
                strokeLinecap="round"
                pathLength={100}
                strokeDasharray="100"
                strokeDashoffset={100 - percent}
                className="animate-ring-draw"
                style={{ filter: 'drop-shadow(0 0 6px rgb(143 176 255 / 0.45))' }}
              />
            )}
          </svg>
          <div className="text-center">
            <div className="font-display text-[36px] font-semibold leading-none tracking-[-0.04em] tabular-nums">{solved}</div>
            <div className="mt-2 text-[13px] font-semibold tabular-nums text-night-muted">of {total} solved</div>
          </div>
        </div>

        <ul className="flex min-w-0 flex-1 flex-col gap-4">
          {byDifficulty.map(({ level, done, of }) => (
            <li key={level}>
              <div className="flex items-baseline justify-between text-[13px]">
                <span className="font-bold" style={{ color: NIGHT_HUE[level] }}>
                  {level}
                </span>
                <span className="font-bold tabular-nums">
                  {done}
                  <span className="font-semibold text-night-muted">/{of}</span>
                </span>
              </div>
              <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full transition-[width] duration-1000 ease-out"
                  style={{
                    width: arrived && of ? `${(done / of) * 100}%` : 0,
                    background: NIGHT_HUE[level],
                    boxShadow: `0 0 10px ${NIGHT_HUE[level]}66`,
                  }}
                />
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

/** The one number on a tile. */
const FIGURE = 'font-display text-[24px] font-semibold leading-none tracking-[-0.04em] tabular-nums text-ink'

function Tile({ label, icon, children }: { label: string; icon: ReactNode; children: ReactNode }) {
  return (
    <section aria-label={label} className="card flex min-h-[120px] flex-col justify-between p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[12px] font-semibold text-muted">{label}</span>
        <span className="grid h-8 w-8 place-items-center rounded-xl bg-brand-soft text-brand-dark" aria-hidden="true">
          <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            {icon}
          </svg>
        </span>
      </div>
      <div className={`mt-3 ${FIGURE}`}>{children}</div>
    </section>
  )
}

/** The average as a half dial. Empty track when nothing is scored yet. */
function ScoreTile({ score }: { score: number | null }) {
  const id = `dial${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  return (
    <section aria-label="Design score" className="card flex min-h-[120px] flex-col justify-between p-4 sm:p-5">
      <span className="flex h-8 items-center text-[12px] font-semibold text-muted">Design score</span>
      <div className="mt-2 flex items-end justify-between gap-2">
        {score === null ? (
          <span className="text-[13px] leading-5 text-muted">None yet</span>
        ) : (
          <span className={FIGURE}>{score}</span>
        )}
        <svg viewBox="0 0 64 36" className="h-9 w-16 shrink-0" aria-hidden="true">
          <defs>
            <AuroraGradient id={id} />
          </defs>
          <path d="M6 32a26 26 0 0 1 52 0" fill="none" stroke="var(--color-line)" strokeWidth="6" strokeLinecap="round" />
          {score !== null && score > 0 && (
            <path
              d="M6 32a26 26 0 0 1 52 0"
              fill="none"
              stroke={`url(#${id})`}
              strokeWidth="6"
              strokeLinecap="round"
              pathLength={100}
              strokeDasharray="100"
              strokeDashoffset={100 - score}
              className="animate-ring-draw"
            />
          )}
        </svg>
      </div>
    </section>
  )
}

interface Entry {
  problem: ProblemCard
  entry: ProblemProgress | undefined
}

/** One track's count, and its problems once it is open. It starts open when there is work in it. */
function Track({ title, rows, solved }: { title: string; rows: Entry[]; solved: number }) {
  const [picked, setPicked] = useState<boolean | null>(null)
  const open = picked ?? rows.some(({ entry }) => entry && entry.status !== 'todo')
  const list = useId()

  return (
    <section className="py-1 first:pt-0 last:pb-0">
      <h2>
        <button
          type="button"
          onClick={() => setPicked(!open)}
          aria-expanded={open}
          aria-controls={open ? list : undefined}
          className="press flex h-11 w-full items-center gap-3 rounded-xl px-2.5 text-left outline-none transition-colors hover:bg-surface-alt focus-visible:ring-2 focus-visible:ring-brand"
        >
          <svg
            viewBox="0 0 16 16"
            className={`h-3.5 w-3.5 shrink-0 text-muted transition-transform duration-200 ${open ? '' : '-rotate-90'}`}
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="m4 6 4 4 4-4" />
          </svg>
          <span className="min-w-0 flex-1 truncate text-[14px] font-bold tracking-[-0.01em] text-ink">{title}</span>
          <span className="h-1.5 w-16 shrink-0 overflow-hidden rounded-full bg-line sm:w-28" aria-hidden="true">
            <span
              className="animate-bar-grow block h-full rounded-full bg-brand"
              style={{ width: `${(solved / rows.length) * 100}%` }}
            />
          </span>
          <span className="w-12 shrink-0 text-right text-[13px] font-semibold tabular-nums text-ink-soft">
            {solved}/{rows.length}
          </span>
        </button>
      </h2>
      {open && (
        <ul id={list} className="pb-1">
          {rows.map(({ problem, entry }, index) => (
            <li
              key={problem.slug}
              className={`${ROW} row-hover group relative rounded-xl hover:bg-line/60 has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-brand ${
                index % 2 === 0 ? 'bg-surface-alt/80' : ''
              }`}
            >
              <StatusDot value={entry?.status ?? 'todo'} />
              <Link
                to={`/problem/${problem.slug}`}
                className="min-w-0 truncate text-sm font-medium text-ink outline-none after:absolute after:inset-0 after:rounded-xl"
              >
                {problem.title}
              </Link>
              <DifficultyBadge value={problem.difficulty} />
              <span className="hidden min-w-0 overflow-hidden sm:block">
                <LevelPips cleared={entry?.levelsCleared ?? 0} total={problem.levels.length} />
              </span>
              <span className="hidden truncate text-right font-mono text-[12px] tabular-nums text-muted sm:block">
                {entry?.spentMs
                  ? `${formatDuration(entry.spentMs)} / ${entry.targetMinutes ?? problem.budgetMinutes}m`
                  : `${entry?.targetMinutes ?? problem.budgetMinutes} min`}
              </span>
              <span className="flex justify-end">
                {typeof entry?.designScore === 'number' && (
                  <span
                    title={scoreLabel(entry.designScore)}
                    className={`rounded-full px-2 text-[12px] font-bold leading-5 tabular-nums ${scoreTone(entry.designScore)}`}
                  >
                    {entry.designScore}
                  </span>
                )}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

export function ProgressPage() {
  const progress = useProgress()
  const fileInput = useRef<HTMLInputElement>(null)
  const [notice, setNotice] = useState('')

  const download = () => {
    const blob = new Blob([exportProgress()], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `arena-vie-backup-${new Date().toISOString().slice(0, 10)}.json`
    link.click()
    URL.revokeObjectURL(url)
    setNotice('Backup downloaded.')
  }

  const upload = async (file: File) => {
    const outcome = importProgress(await file.text(), 'merge')
    setNotice(outcome.message)
  }
  const visible = useVisibleProblems()
  const entries = visible.map((problem) => ({ problem, entry: progress[problem.slug] }))
  const spentMs = entries.reduce((total, row) => total + (row.entry?.spentMs ?? 0), 0)

  const { solved, total } = tally(visible, progress)
  const attempted = entries.filter((row) => row.entry?.status === 'attempted').length
  const submissions = entries.reduce((total, row) => total + (row.entry?.attempts ?? 0), 0)
  const scored = entries.filter((row) => typeof row.entry?.designScore === 'number')
  const averageScore =
    scored.length > 0
      ? Math.round(
          scored.reduce((total, row) => total + (row.entry?.designScore ?? 0), 0) / scored.length,
        )
      : null

  const byDifficulty = allDifficulties.map((level) => {
    const part = tally(visible.filter((problem) => problem.difficulty === level), progress)
    return { level, of: part.total, done: part.solved }
  })

  const history = entries
    .flatMap((row) =>
      (row.entry?.history ?? []).map((record) => ({ title: row.problem.title, record })),
    )
    .sort((a, b) => b.record.at - a.record.at)
    .slice(0, 12)

  return (
    <div className="mx-auto max-w-[1180px] px-4 pb-24 sm:px-6">
      <PageHeader
        title="Progress"
        actions={
          <>
            <button type="button" onClick={download} className="btn-outline press h-9 px-3 text-[13px]">
              <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M8 2.5v8M4.8 7.5 8 10.7l3.2-3.2M3 13.5h10" />
              </svg>
              Export
            </button>
            <button
              type="button"
              onClick={() => fileInput.current?.click()}
              className="btn-outline press h-9 px-3 text-[13px]"
            >
              <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M8 10.5v-8M4.8 5.7 8 2.5l3.2 3.2M3 13.5h10" />
              </svg>
              Import
            </button>
            <input
              ref={fileInput}
              type="file"
              accept="application/json,.json"
              hidden
              onChange={(event) => {
                const file = event.target.files?.[0]
                if (file) void upload(file)
                event.target.value = ''
              }}
            />
            <button
              type="button"
              onClick={() => {
                if (window.confirm('Erase all progress and saved code?')) {
                  resetEverything()
                  setNotice('Cleared.')
                }
              }}
              className="btn-ghost press h-9 px-3 text-[13px] hover:text-hard"
            >
              Reset
            </button>
          </>
        }
      />

      {notice && (
        <p
          role="status"
          className="animate-slide-in mb-4 inline-flex items-center gap-2 rounded-full border border-brand-ring bg-brand-soft px-3.5 py-1.5 text-[13px] font-semibold text-ink"
        >
          <span className="h-1.5 w-1.5 rounded-full bg-brand" aria-hidden="true" />
          {notice}
        </p>
      )}

      <div className="stagger grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <SolvedHero solved={solved} total={total} byDifficulty={byDifficulty} />
        <Tile
          label="Time spent"
          icon={
            <>
              <circle cx="8" cy="8.5" r="5.5" />
              <path d="M8 5.8v2.9l1.9 1.2M6.3 1.8h3.4" />
            </>
          }
        >
          {spentMs ? spentLabel(spentMs) : '0m'}
        </Tile>
        <ScoreTile score={averageScore} />
        <Tile
          label="In progress"
          icon={
            <>
              <circle cx="8" cy="8" r="5.6" />
              <path d="M8 2.4a5.6 5.6 0 0 1 0 11.2Z" fill="currentColor" stroke="none" />
            </>
          }
        >
          {attempted}
        </Tile>
        <Tile label="Submissions" icon={<path d="M2.5 13.5h11M4.5 11V8M8 11V4.5M11.5 11V6.5" />}>
          {submissions}
        </Tile>
      </div>

      <Judgment />

      <div className="mt-8 grid items-start gap-6 lg:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
        <div className="card animate-fade-up divide-y divide-line p-1.5 sm:p-2">
          {CATEGORIES.map((category) => {
            const rows = entries.filter((row) => row.problem.category === category)
            if (rows.length === 0) return null
            return (
              <Track
                key={category}
                title={CATEGORY_LABEL[category]}
                rows={rows}
                solved={tally(rows.map((row) => row.problem), progress).solved}
              />
            )
          })}
        </div>

        <section
          aria-label="Recent submissions"
          className="card animate-fade-up overflow-hidden lg:sticky lg:top-[calc(var(--nav-h)+16px)]"
        >
          <header className="flex items-center gap-2 border-b border-line px-4 py-3">
            <h2 className="flex-1 text-[14px] font-bold tracking-[-0.01em] text-ink">Recent submissions</h2>
            {history.length > 0 && (
              <span className="chip bg-surface-alt text-ink-soft shadow-[inset_0_0_0_1px_var(--color-line)]">
                {history.length}
              </span>
            )}
          </header>
          {history.length === 0 ? (
            <EmptyState title="No submissions" className="py-6" />
          ) : (
            <ol className="relative px-4 py-2">
              <span aria-hidden="true" className="absolute bottom-6 left-[21.5px] top-6 w-px bg-line" />
              {history.map(({ title, record }) => {
                const ok = record.status === 'accepted'
                return (
                  <li key={`${title}-${record.at}`} className="relative flex gap-3 py-2.5">
                    <span
                      aria-hidden="true"
                      className={`relative mt-1 h-3 w-3 shrink-0 rounded-full ring-4 ${
                        ok ? 'bg-easy ring-easy/15' : 'bg-hard ring-hard/15'
                      }`}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="truncate text-[13px] font-semibold text-ink">{title}</span>
                        <span
                          className={`shrink-0 font-mono text-[12px] font-semibold tabular-nums ${
                            ok ? 'text-easy' : 'text-hard'
                          }`}
                        >
                          {record.passed}/{record.total}
                        </span>
                      </div>
                      <div className="mt-0.5 text-[11.5px] tabular-nums text-muted">
                        {formatDate(record.at)} · {record.timeMs} ms
                      </div>
                    </div>
                  </li>
                )
              })}
            </ol>
          )}
        </section>
      </div>
    </div>
  )
}
