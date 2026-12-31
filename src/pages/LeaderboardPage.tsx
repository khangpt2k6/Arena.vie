import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { allDifficulties, problemsBySlug } from '../problems/catalog'
import { useVisibleProblems } from '../lib/scope'
import { useBoard } from '../hooks/useBoard'
import { useProgress } from '../hooks/useProgress'
import { useAuth } from '../lib/auth'
import { profileOf } from '../lib/profile'
import { rank, selfEntrant, XP, type Range, type Standing } from '../lib/leaderboard'
import { seedRoster } from '../lib/leaderboardSeed'
import { openSignIn } from '../lib/signIn'
import { isSupabaseConfigured } from '../lib/supabase'
import { ProfileAvatar } from '../components/ProfileAvatar'
import { PageHeader } from '../components/ui/PageHeader'
import { Segmented } from '../components/ui/Segmented'
import type { Difficulty } from '../problems/types'

const RANGES = [
  { value: 'week', label: 'This week' },
  { value: 'all', label: 'All time' },
] as const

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
        fill={lit ? 'var(--color-brand)' : 'none'}
        stroke={lit ? 'var(--color-brand)' : 'currentColor'}
        strokeWidth="1.1"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function Crown() {
  return (
    <svg viewBox="0 0 28 20" className="h-5 w-7" fill="var(--color-sky)" aria-hidden="true">
      <path d="M3 16.5 1.6 5.2l6.2 4.6L14 2l6.2 7.8 6.2-4.6L25 16.5Z" />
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
        className="flex w-full flex-col items-center transition-[opacity,transform] duration-700 ease-out"
        style={{
          opacity: arrived ? 1 : 0,
          transform: arrived ? 'none' : 'translateY(14px)',
          transitionDelay: `${[420, 240, 120][place]}ms`,
        }}
      >
        <div className="h-6">{place === 0 && <Crown />}</div>
        <span
          className="mt-1 rounded-full"
          style={{ boxShadow: `0 0 0 3px ${place === 0 ? '#ffffff' : 'rgb(157 180 255 / 0.45)'}` }}
        >
          <ProfileAvatar profile={standing} size={size} />
        </span>
        <div className="mt-2.5 line-clamp-2 max-w-full text-center text-[13.5px] font-bold leading-[17px] text-white [overflow-wrap:anywhere] sm:text-[15px] sm:leading-5">
          {standing.name}
          {standing.me && <span className="ml-1.5 text-[11px] font-bold text-sky">You</span>}
        </div>
        <div className="mt-0.5 text-[12.5px] font-bold tabular-nums text-white/70">
          {count.toLocaleString()} <span className="font-semibold">XP</span>
        </div>
      </div>

      <div
        className="relative mt-4 w-full max-w-[150px] overflow-hidden rounded-t-2xl transition-[height] duration-[900ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
        style={{
          height: arrived ? height : 0,
          transitionDelay: `${[300, 160, 60][place]}ms`,
          background: `var(${place === 0 ? '--slab-open' : '--slab'})`,
          boxShadow: 'var(--slab-lip)',
        }}
      >
        <div className="pt-4 text-center font-display text-[30px] font-semibold leading-none text-white">{place + 1}</div>
      </div>
    </li>
  )
}

function YourStanding({
  me,
  placed,
  ahead,
  total,
  range,
  arrived,
}: {
  me: Standing
  /** False at 0 XP, and while there is no board to be placed on. */
  placed: boolean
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
    <section
      aria-label="Your standing"
      className="flex w-full shrink-0 flex-col justify-between gap-5 rounded-2xl bg-white/[0.06] p-5 ring-1 ring-inset ring-night-line lg:w-[300px]"
    >
      <div className="flex items-center gap-3">
        <ProfileAvatar profile={me} size={44} />
        <div className="min-w-0">
          <div className="truncate text-[15px] font-bold text-white">{me.name}</div>
          <div className="text-[12px] font-semibold text-night-muted">
            {range === 'week' ? 'This week' : 'All time'}
          </div>
        </div>
      </div>

      <div className="flex items-end justify-between gap-3">
        <div>
          <div className="text-[12px] font-semibold text-night-muted">Rank</div>
          {placed ? (
            <div className="mt-1.5 font-display text-[36px] font-semibold leading-none tracking-[-0.04em] tabular-nums text-white">
              {me.rank}
              <span className="ml-1.5 font-sans text-[14px] font-semibold tracking-normal text-night-muted">of {total}</span>
            </div>
          ) : (
            <div className="mt-2 text-[17px] font-bold leading-none text-white">Not ranked yet</div>
          )}
        </div>
        <div className="text-right">
          <div className="font-display text-[20px] font-semibold leading-none tracking-[-0.04em] tabular-nums text-sky">
            {count.toLocaleString()}
          </div>
          <div className="mt-1.5 text-[12px] font-semibold text-night-muted">XP</div>
        </div>
      </div>

      <div>
        <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full rounded-full bg-linear-to-r from-royal to-sky transition-[width] duration-1000 ease-out"
            style={{ width: arrived && placed ? `${share}%` : 0 }}
          />
        </div>
        <div className="mt-2 text-[12.5px] font-semibold text-white/70">
          {mine === 0 ? (
            `Solve one problem${range === 'week' ? ' this week' : ''} to get on the board.`
          ) : !placed ? null : ahead && gap === 0 ? (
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

      <Link to="/problems" className="btn-brand press h-9 text-[13px]">
        Solve to climb
      </Link>
    </section>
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

      <span className="text-right text-[14px] font-bold tabular-nums text-ink">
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
  const { entrants, state, retry } = useBoard(session?.user.id)
  const [range, setRange] = useState<Range>('week')
  const arrived = useArrived()

  // One reading of the clock for the page, so the board does not reshuffle mid look.
  const now = useMemo(() => Date.now(), [])

  const everyone = useMemo(() => {
    const me = selfEntrant(progress, session ? profileOf(session.user) : null)
    // The reader's own row comes from this browser, which is ahead of the server.
    const others = entrants.filter((entrant) => !entrant.me)
    return rank([...seedRoster(pool, now), ...others, me], problemsBySlug, range, now)
  }, [entrants, pool, now, progress, range, session])

  // Nobody has a place on 0 XP. They sort last, so the ranks above them hold.
  const standings = everyone.filter((standing) => points(standing, range) > 0)
  const alone = !standings.some((standing) => !standing.me)
  const guest = isSupabaseConfigured && !session

  /** Said in place of a board that has nobody else on it. */
  const missing = !alone
    ? null
    : state === 'error'
      ? 'The board did not load'
      : state === 'loading'
        ? 'Loading the board'
        : guest
          ? 'Sign in to see the board'
          : standings.length === 0
            ? 'No solves yet'
            : null

  const me = everyone.find((standing) => standing.me)
  const placed = !missing && standings.some((standing) => standing.me)
  const ahead = me && placed ? standings[me.rank - 2] : undefined
  const podium = standings.slice(0, 3)
  const rest = standings.slice(3)

  return (
    <div className="mx-auto max-w-[1180px] px-4 pb-24 sm:px-6">
      <PageHeader
        title="Leaderboard"
        count={missing ? undefined : standings.length}
        actions={<Segmented options={RANGES} value={range} onChange={setRange} label="Leaderboard range" />}
      />

      <section
        aria-label="Top three"
        className="relative overflow-hidden rounded-2xl bg-[linear-gradient(135deg,var(--color-night),var(--color-night-2))] p-5 shadow-pop ring-1 ring-inset ring-night-line sm:p-6"
      >
        <div
          aria-hidden="true"
          className="animate-drift pointer-events-none absolute -top-40 left-[8%] h-96 w-[34rem] rounded-full bg-[radial-gradient(closest-side,rgb(47_91_255/0.38),transparent)] [--drift-dur:22s]"
        />

        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-stretch">
          {missing ? (
            <div className="flex min-w-0 flex-1 flex-col items-center justify-center gap-4 py-12 text-center">
              <p
                role={state === 'error' ? 'alert' : 'status'}
                className="font-display text-[18px] font-semibold tracking-[-0.04em] text-white"
              >
                {missing}
              </p>
              {state === 'error' ? (
                <button type="button" onClick={retry} className="btn-brand press h-9 px-4 text-[13px]">
                  Try again
                </button>
              ) : guest ? (
                <button
                  type="button"
                  onClick={() => openSignIn('Sign in to see the board')}
                  className="btn-brand press h-9 px-4 text-[13px]"
                >
                  Sign in
                </button>
              ) : null}
            </div>
          ) : (
            // The range is the key, so a switch replays the rise instead of sliding numbers under it.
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
          )}
          {me && (
            <YourStanding
              me={me}
              placed={placed}
              ahead={ahead}
              total={standings.length}
              range={range}
              arrived={arrived}
            />
          )}
        </div>
      </section>

      {state === 'error' && !missing && (
        <p role="alert" className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-2 text-[13px] font-semibold text-ink-soft">
          Some of the board did not load.
          <button type="button" onClick={retry} className="btn-outline press h-8 px-3 text-[12.5px]">
            Try again
          </button>
        </p>
      )}

      {rest.length > 0 && (
        <section aria-label="Standings" className="card mt-5 overflow-hidden p-0">
          <div className={`${ROW} min-h-[40px] border-b border-line bg-surface-alt text-[12px] font-semibold text-muted`}>
            <span className="text-center">#</span>
            <span>Solver</span>
            <span className="hidden sm:block">Streak</span>
            <span className="hidden sm:block">Difficulty</span>
            <span className="hidden text-right sm:block">Solved</span>
            <span className="text-right">XP</span>
          </div>
          <ol key={range}>
            {rest.map((standing, index) => (
              <Row key={standing.id} standing={standing} range={range} arrived={arrived} index={index} />
            ))}
          </ol>
        </section>
      )}

      <p className="mt-4 text-[12.5px] font-medium text-muted">
        A solved problem is worth {XP.Easy} XP on Easy, {XP.Medium} on Medium, {XP.Hard} on Hard and {XP.Advanced} on
        Advanced. This week counts the last seven days.
      </p>
    </div>
  )
}
