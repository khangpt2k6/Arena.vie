import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { allDifficulties, problemsBySlug } from '../problems'
import { useVisibleProblems } from '../lib/scope'
import { useProgress } from '../hooks/useProgress'
import { useAuth } from '../lib/auth'
import { profileOf } from '../lib/profile'
import { fetchBoard, rank, selfEntrant, XP, type Entrant, type Range, type Standing } from '../lib/leaderboard'
import { seedRoster } from '../lib/leaderboardSeed'
import { ProfileAvatar } from '../components/ProfileAvatar'
import { PageHeader } from '../components/ui/PageHeader'
import { Segmented } from '../components/ui/Segmented'
import { Sparkle } from '../components/brand/Sparkle'
import type { Difficulty } from '../problems/types'

const RANGES = [
  { value: 'week', label: 'This week' },
  { value: 'all', label: 'All time' },
] as const

const MEDAL = ['#f5b301', '#b8c2d1', '#d58b52'] as const
const HUE: Record<Difficulty, string> = {
  Easy: 'var(--color-easy)',
  Medium: 'var(--color-medium)',
  Hard: 'var(--color-hard)',
  Advanced: 'var(--color-advanced)',
}

// Rank, solver, streak, difficulty split, solved, XP. Streak and split drop on a phone.
const ROW =
  'grid min-h-[56px] grid-cols-[36px_minmax(0,1fr)_64px] items-center gap-3 px-3 sm:grid-cols-[44px_minmax(0,1fr)_72px_132px_64px_84px] sm:px-4'

/** False for the first frame, so the podium and bars grow in from nothing. */
function useArrived(): boolean {
  const [arrived, setArrived] = useState(false)
  useEffect(() => {
    const frame = requestAnimationFrame(() => setArrived(true))
    return () => cancelAnimationFrame(frame)
  }, [])
  return arrived
}

/** Counts up to `value` once, then follows it. */
function useCount(value: number, run: boolean): number {
  const [shown, setShown] = useState(0)
  useEffect(() => {
    if (!run) return
    let frame = 0
    const start = performance.now()
    const from = shown
    const tick = (at: number) => {
      const t = Math.min(1, (at - start) / 900)
      setShown(Math.round(from + (value - from) * (1 - (1 - t) ** 3)))
      if (t < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
    // `shown` is where the count starts from, not something to restart on.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, run])
  return shown
}

function Flame({ lit }: { lit: boolean }) {
  return (
    <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 shrink-0" aria-hidden="true">
      <path
        d="M8.2 1.6c.5 2.3 3.6 3.6 3.6 7.1A3.9 3.9 0 0 1 8 12.9a3.9 3.9 0 0 1-3.8-4.2c0-1.4.7-2.4 1.5-3.2.2 1 .7 1.6 1.3 1.9-.2-2 .2-4.2 1.2-5.8Z"
        fill={lit ? '#fb923c' : 'none'}
        stroke={lit ? '#ea580c' : 'currentColor'}
        strokeWidth="1.1"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function Crown() {
  return (
    <svg viewBox="0 0 28 20" className="h-5 w-7 drop-shadow-[0_2px_6px_rgb(245_179_1/0.55)]" aria-hidden="true">
      <path
        d="M3 16.5 1.6 5.2l6.2 4.6L14 2l6.2 7.8 6.2-4.6L25 16.5Z"
        fill="#f5b301"
        stroke="#fde68a"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <circle cx="14" cy="12.2" r="1.7" fill="#fff7d6" />
    </svg>
  )
}

function points(standing: Standing, range: Range): number {
  return range === 'week' ? standing.weekXp : standing.xp
}

function PodiumStep({
  standing,
  place,
  range,
  arrived,
}: {
  standing: Standing
  place: 0 | 1 | 2
  range: Range
  arrived: boolean
}) {
  const height = [148, 108, 84][place]
  const size = place === 0 ? 76 : 60
  const count = useCount(points(standing, range), arrived)

  return (
    <li
      className="flex min-w-0 flex-1 flex-col items-center"
      style={{ order: [2, 1, 3][place] }}
      aria-label={`Rank ${place + 1}: ${standing.name}, ${points(standing, range)} XP`}
    >
      <div
        className="flex flex-col items-center transition-[opacity,transform] duration-700 ease-out"
        style={{
          opacity: arrived ? 1 : 0,
          transform: arrived ? 'none' : 'translateY(14px)',
          transitionDelay: `${[420, 240, 120][place]}ms`,
        }}
      >
        <div className="h-6">{place === 0 && <Crown />}</div>
        <span
          className="mt-1 rounded-full p-[3px]"
          style={{ background: MEDAL[place], boxShadow: `0 0 0 4px ${MEDAL[place]}22, 0 10px 28px -8px ${MEDAL[place]}aa` }}
        >
          <ProfileAvatar profile={standing} size={size} />
        </span>
        <div className="mt-2.5 max-w-full truncate px-1 text-[13.5px] font-bold text-white sm:text-[15px]">
          {standing.name}
          {standing.me && <span className="ml-1.5 text-[11px] font-bold text-amber">You</span>}
        </div>
        <div className="mt-0.5 text-[12.5px] font-bold tabular-nums text-white/70">
          {count.toLocaleString()} <span className="font-semibold text-white/45">XP</span>
        </div>
      </div>

      <div
        className="relative mt-3 w-full max-w-[150px] overflow-hidden rounded-t-xl transition-[height] duration-[900ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
        style={{
          height: arrived ? height : 0,
          transitionDelay: `${[300, 160, 60][place]}ms`,
          background: `linear-gradient(180deg, ${MEDAL[place]}55 0%, ${MEDAL[place]}14 70%, transparent 100%)`,
          boxShadow: `inset 0 1px 0 ${MEDAL[place]}aa, inset 1px 0 0 rgb(255 255 255 / 0.06), inset -1px 0 0 rgb(255 255 255 / 0.06)`,
        }}
      >
        <div
          className="pt-3 text-center text-[34px] font-extrabold leading-none tracking-[-0.03em]"
          style={{ color: MEDAL[place] }}
        >
          {place + 1}
        </div>
      </div>
    </li>
  )
}

function YourStanding({
  me,
  ahead,
  total,
  range,
  arrived,
}: {
  me: Standing
  ahead: Standing | undefined
  total: number
  range: Range
  arrived: boolean
}) {
  const mine = points(me, range)
  const gap = ahead ? points(ahead, range) - mine : 0
  const share = !ahead ? 100 : points(ahead, range) > 0 ? Math.min(100, (mine / points(ahead, range)) * 100) : 0
  const count = useCount(mine, arrived)

  return (
    <aside
      aria-label="Your standing"
      className="flex w-full shrink-0 flex-col justify-between gap-5 rounded-2xl bg-white/[0.06] p-5 ring-1 ring-inset ring-white/10 backdrop-blur-sm lg:w-[300px]"
    >
      <div className="flex items-center gap-3">
        <ProfileAvatar profile={me} size={44} />
        <div className="min-w-0">
          <div className="truncate text-[15px] font-bold text-white">{me.name}</div>
          <div className="text-[12px] font-semibold text-white/55">
            {range === 'week' ? 'This week' : 'All time'}
          </div>
        </div>
      </div>

      <div className="flex items-end justify-between gap-3">
        <div>
          <div className="text-[11.5px] font-bold uppercase tracking-[0.1em] text-white/50">Rank</div>
          <div className="mt-1 text-[44px] font-extrabold leading-none tracking-[-0.03em] tabular-nums text-white">
            #{me.rank}
            <span className="ml-1 text-[15px] font-bold text-white/45">/ {total}</span>
          </div>
        </div>
        <div className="text-right">
          <div className="text-[22px] font-extrabold leading-none tabular-nums text-amber">{count.toLocaleString()}</div>
          <div className="mt-1 text-[11.5px] font-bold uppercase tracking-[0.1em] text-white/50">XP</div>
        </div>
      </div>

      <div>
        <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full rounded-full bg-[linear-gradient(90deg,#22d3ee,#7c5cff_55%,#f0abfc)] transition-[width] duration-1000 ease-out"
            style={{ width: arrived ? `${share}%` : 0 }}
          />
        </div>
        <div className="mt-2 text-[12.5px] font-semibold text-white/70">
          {mine === 0 ? (
            'Solve one problem to get on the board.'
          ) : ahead && gap === 0 ? (
            <>Level with {ahead.name}. One more solve passes them.</>
          ) : ahead ? (
            <>
              <span className="font-bold tabular-nums text-white">{gap.toLocaleString()} XP</span> to pass {ahead.name}
            </>
          ) : (
            'Top of the board. Hold it.'
          )}
        </div>
      </div>

      <Link to="/problems" className="btn-amber press h-9 justify-center text-[13px]">
        Solve to climb
      </Link>
    </aside>
  )
}

function Split({ standing, arrived }: { standing: Standing; arrived: boolean }) {
  const total = standing.solved || 1
  return (
    <div
      className="hidden h-1.5 overflow-hidden rounded-full bg-line sm:flex"
      title={allDifficulties.map((level) => `${level} ${standing.byDifficulty[level]}`).join(', ')}
    >
      {allDifficulties.map((level) => (
        <span
          key={level}
          className="h-full transition-[width] duration-700 ease-out"
          style={{ width: arrived ? `${(standing.byDifficulty[level] / total) * 100}%` : 0, background: HUE[level] }}
        />
      ))}
    </div>
  )
}

function Row({ standing, range, arrived, index }: { standing: Standing; range: Range; arrived: boolean; index: number }) {
  return (
    <li
      className={`${ROW} animate-fade-up border-t border-line first:border-t-0 ${
        standing.me ? 'bg-brand-soft shadow-[inset_3px_0_0_var(--color-brand)]' : ''
      }`}
      style={{ animationDelay: `${Math.min(index, 14) * 28}ms` }}
      aria-current={standing.me ? 'true' : undefined}
    >
      <span className="text-center text-[13.5px] font-bold tabular-nums text-muted">{standing.rank}</span>

      <span className="flex min-w-0 items-center gap-3">
        <ProfileAvatar profile={standing} size={34} />
        <span className="min-w-0">
          <span className="flex items-center gap-1.5">
            <span className="truncate text-[14px] font-bold text-ink">{standing.name}</span>
            {standing.me && <span className="chip h-5 shrink-0 bg-brand px-1.5 text-[10.5px] text-on-brand">You</span>}
          </span>
          <span className="block text-[11.5px] font-semibold text-muted sm:hidden">
            {standing.solved} solved
          </span>
        </span>
      </span>

      <span
        className={`hidden items-center gap-1 text-[13px] font-bold tabular-nums sm:inline-flex ${
          standing.streak ? 'text-ink' : 'text-muted'
        }`}
        title={standing.streak ? `${standing.streak} day streak` : 'No streak'}
      >
        <Flame lit={standing.streak > 0} />
        {standing.streak}
      </span>

      <Split standing={standing} arrived={arrived} />

      <span className="hidden text-right text-[13px] font-semibold tabular-nums text-ink-soft sm:block">
        {standing.solved}
      </span>

      <span className="text-right text-[14px] font-extrabold tabular-nums text-ink">
        {points(standing, range).toLocaleString()}
        <span className="ml-1 text-[11px] font-bold text-muted">XP</span>
      </span>
    </li>
  )
}

export function LeaderboardPage() {
  const progress = useProgress()
  const pool = useVisibleProblems()
  const { session } = useAuth()
  const [range, setRange] = useState<Range>('week')
  const [accounts, setAccounts] = useState<Entrant[]>([])
  const arrived = useArrived()

  // One reading of the clock for the page, so the board does not reshuffle mid look.
  const now = useMemo(() => Date.now(), [])

  const userId = session?.user.id
  useEffect(() => {
    let live = true
    void fetchBoard().then((rows) => {
      if (live) setAccounts(rows)
    })
    return () => {
      live = false
    }
  }, [userId])

  const standings = useMemo(() => {
    const me = selfEntrant(progress, session ? profileOf(session.user) : null)
    // The reader's own row comes from this browser, which is ahead of the server.
    const others = accounts.filter((entrant) => !entrant.me)
    return rank([...seedRoster(pool, now), ...others, me], problemsBySlug, range, now)
  }, [accounts, pool, now, progress, range, session])

  const me = standings.find((standing) => standing.me)
  const ahead = me ? standings[me.rank - 2] : undefined
  const podium = standings.slice(0, 3)
  const rest = standings.slice(3)

  return (
    <div className="mx-auto max-w-[1180px] px-4 pb-16 sm:px-6">
      <PageHeader
        owl="warrior"
        title="Leaderboard"
        count={standings.length}
        actions={<Segmented options={RANGES} value={range} onChange={setRange} label="Leaderboard range" />}
      />

      <section
        aria-label="Top three"
        className="relative overflow-hidden rounded-2xl bg-[linear-gradient(135deg,var(--color-night)_0%,var(--color-night-2)_58%,#2c1a63_100%)] p-5 shadow-pop ring-1 ring-inset ring-white/10 sm:p-6"
      >
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <div className="animate-drift absolute -left-16 -top-20 h-64 w-80 rounded-full bg-[radial-gradient(closest-side,rgb(124_92_255/0.34),transparent)] [--drift-dur:18s]" />
          <div className="animate-drift absolute -bottom-24 right-[18%] h-64 w-96 rounded-full bg-[radial-gradient(closest-side,rgb(34_211_238/0.16),transparent)] [--drift-delay:-7s] [--drift-dur:22s]" />
          <div className="animate-drift absolute left-[38%] top-0 h-40 w-64 rounded-full bg-[radial-gradient(closest-side,rgb(245_179_1/0.16),transparent)] [--drift-delay:-12s] [--drift-dur:25s]" />
          <Sparkle size={14} className="absolute left-[46%] top-5 text-amber" />
          <Sparkle size={9} delay={1.1} duration={3.2} className="absolute left-[24%] top-12 text-white/70" />
          <Sparkle size={10} delay={2} duration={3.8} className="absolute left-[63%] top-16 text-sky" />
        </div>

        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-stretch">
          {/* The range is the key, so a switch replays the rise instead of sliding numbers under it. */}
          <ol key={range} className="flex min-w-0 flex-1 items-end justify-center gap-3 pt-2 sm:gap-6">
            {podium.map((standing, index) => (
              <PodiumStep
                key={standing.id}
                standing={standing}
                place={index as 0 | 1 | 2}
                range={range}
                arrived={arrived}
              />
            ))}
          </ol>
          {me && <YourStanding me={me} ahead={ahead} total={standings.length} range={range} arrived={arrived} />}
        </div>
      </section>

      <section aria-label="Standings" className="card mt-5 overflow-hidden p-0">
        <div className={`${ROW} min-h-[40px] border-b border-line bg-surface-alt text-[11.5px] font-bold uppercase tracking-[0.08em] text-muted`}>
          <span className="text-center">#</span>
          <span>Solver</span>
          <span className="hidden sm:block">Streak</span>
          <span className="hidden sm:block">Easy / Med / Hard</span>
          <span className="hidden text-right sm:block">Solved</span>
          <span className="text-right">XP</span>
        </div>
        <ol key={range}>
          {rest.map((standing, index) => (
            <Row key={standing.id} standing={standing} range={range} arrived={arrived} index={index} />
          ))}
        </ol>
      </section>

      <p className="mt-4 text-[12.5px] font-medium text-muted">
        A solved problem is worth {XP.Easy} XP on Easy, {XP.Medium} on Medium, {XP.Hard} on Hard and {XP.Advanced} on
        Advanced. This week counts the last seven days.
      </p>
    </div>
  )
}
