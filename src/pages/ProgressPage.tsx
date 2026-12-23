import { useEffect, useId, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { allDifficulties } from '../problems'
import { useVisibleProblems } from '../lib/scope'
import { CATEGORY_LABEL } from '../problems/types'
import type { Category, Difficulty } from '../problems/types'
import {
  exportProgress,
  importProgress,
  resetEverything,
} from '../lib/storage'
import { useProgress } from '../hooks/useProgress'
import { DifficultyBadge, LevelPips, StatusDot } from '../components/badges'
import { scoreLabel } from '../lib/analysis'
import { formatDuration } from '../lib/clock'
import { PageHeader } from '../components/ui/PageHeader'
import { EmptyState } from '../components/ui/EmptyState'
import { Sparkle } from '../components/brand/Sparkle'
import { Owl, progressOwl } from '../components/Owl'

const CATEGORIES = ['algorithm', 'javascript', 'pattern', 'classic', 'icf', 'debug', 'integration', 'tutorial', 'codebase', 'review', 'ai', 'design'] as const

// A missing category here is invisible at runtime, so make it a build error.
export const _progressCategoriesExhaustive: Exclude<Category, (typeof CATEGORIES)[number]> extends never
  ? 1
  : never = 1

/*
 * The hero tile is a night sky in both themes, like the banners on the list
 * page, so its colours are fixed: the lifted difficulty hues and the aurora.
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
      <stop offset="0" stopColor="#7cc4ff" />
      <stop offset="0.45" stopColor="#22d3ee" />
      <stop offset="0.8" stopColor="#7c5cff" />
      <stop offset="1" stopColor="#f472b6" />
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
      className="relative col-span-2 overflow-hidden rounded-2xl bg-[linear-gradient(135deg,#030814_0%,#071430_55%,#0c2152_100%)] p-5 text-white shadow-pop ring-1 ring-inset ring-white/10 sm:p-6 lg:row-span-2"
    >
      {/* The glow: the owl's blues and a spark of its amber eye, drifting. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="animate-drift absolute -left-10 -top-16 h-56 w-72 rounded-full bg-[radial-gradient(closest-side,rgb(58_155_242/0.3),transparent)] [--drift-dur:18s]" />
        <div className="animate-drift absolute -bottom-20 right-[-40px] h-64 w-80 rounded-full bg-[radial-gradient(closest-side,rgb(31_85_208/0.34),transparent)] [--drift-delay:-6s] [--drift-dur:21s]" />
        <div className="animate-drift absolute bottom-6 left-1/3 h-40 w-56 rounded-full bg-[radial-gradient(closest-side,rgb(242_154_14/0.14),transparent)] [--drift-delay:-11s] [--drift-dur:24s]" />
        <Sparkle size={16} className="absolute right-6 top-6 text-owl-eye" />
        <Sparkle size={9} delay={1.3} duration={3.4} className="absolute right-16 top-14 text-white/70" />
      </div>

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
                style={{ filter: 'drop-shadow(0 0 6px rgb(34 211 238 / 0.5))' }}
              />
            )}
          </svg>
          <Owl mood={progressOwl(solved, total)} size={64} className="absolute -bottom-3 -right-4" />
          <div className="text-center">
            <div className="text-[40px] font-extrabold leading-none tracking-[-0.03em] tabular-nums">
              {solved}
              <span className="text-[18px] font-bold text-white/55">/{total}</span>
            </div>
            <div className="mt-1.5 text-[12px] font-bold uppercase tracking-[0.1em] text-white/60">Solved</div>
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
                  <span className="font-semibold text-white/50">/{of}</span>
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
      <div className="mt-3 text-[28px] font-extrabold leading-none tracking-[-0.02em] tabular-nums text-ink">
        {children}
      </div>
    </section>
  )
}

/** The average as a half dial. Empty track when nothing is scored yet. */
function ScoreTile({ score }: { score: number | null }) {
  const id = `dial${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  return (
    <section aria-label="Avg design score" className="card flex min-h-[120px] flex-col justify-between p-4 sm:p-5">
      <span className="flex h-8 items-center text-[12px] font-semibold text-muted">Avg design</span>
      <div className="mt-2 flex items-end justify-between gap-2">
        <span className="text-[28px] font-extrabold leading-none tracking-[-0.02em] tabular-nums text-ink">
          {score === null ? '-' : score}
        </span>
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

  const solved = entries.filter((row) => row.entry?.status === 'solved').length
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
    const rows = entries.filter((row) => row.problem.difficulty === level)
    return { level, of: rows.length, done: rows.filter((row) => row.entry?.status === 'solved').length }
  })

  const history = entries
    .flatMap((row) =>
      (row.entry?.history ?? []).map((record) => ({ title: row.problem.title, record })),
    )
    .sort((a, b) => b.record.at - a.record.at)
    .slice(0, 12)

  return (
    <div className="mx-auto max-w-[1180px] px-4 pb-16 sm:px-6">
      <PageHeader
        owl="flex"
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
        <SolvedHero solved={solved} total={visible.length} byDifficulty={byDifficulty} />
        <Tile
          label="Time spent"
          icon={
            <>
              <circle cx="8" cy="8.5" r="5.5" />
              <path d="M8 5.8v2.9l1.9 1.2M6.3 1.8h3.4" />
            </>
          }
        >
          {spentMs ? spentLabel(spentMs) : '-'}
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

      <div className="mt-8 grid items-start gap-6 lg:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
        <div className="stagger space-y-4">
          {CATEGORIES.map((category) => {
            const rows = entries.filter((row) => row.problem.category === category)
            if (rows.length === 0) return null
            const got = rows.filter((row) => row.entry?.status === 'solved').length
            return (
              <section key={category} aria-label={CATEGORY_LABEL[category]} className="card overflow-hidden p-1.5 sm:p-2">
                <header className="flex items-center gap-3 px-2.5 pb-2 pt-1.5">
                  <h2 className="min-w-0 flex-1 truncate text-[14px] font-bold tracking-[-0.01em] text-ink">
                    {CATEGORY_LABEL[category]}
                  </h2>
                  <span className="hidden h-1.5 w-20 overflow-hidden rounded-full bg-surface-alt sm:block" aria-hidden="true">
                    <span
                      className="animate-bar-grow block h-full rounded-full bg-brand"
                      style={{ width: `${(got / rows.length) * 100}%` }}
                    />
                  </span>
                  <span className="chip shrink-0 bg-surface-alt text-ink-soft shadow-[inset_0_0_0_1px_var(--color-line)]">
                    {got}/{rows.length}
                  </span>
                </header>
                <ul>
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
                        {typeof entry?.designScore === 'number' ? (
                          <span
                            title={scoreLabel(entry.designScore)}
                            className={`rounded-full px-2 text-[12px] font-bold leading-5 tabular-nums ${scoreTone(entry.designScore)}`}
                          >
                            {entry.designScore}
                          </span>
                        ) : (
                          <span className="text-[12px] text-muted">-</span>
                        )}
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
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
            <EmptyState
              title="No submissions"
              owl="coffee"
              className="py-6"
            />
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
