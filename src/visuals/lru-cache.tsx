import type { CSSProperties } from 'react'
import type { TraceStep } from '../problems/types'
import type { VisualAdapter, VisualFold, VisualViewProps } from '../lib/visual/types'
import { asNumber, asText } from '../lib/visual/repr'

/**
 * The recency list is the whole problem, so the visual is the list itself:
 * cards slide left when a key is touched and fall off the right when the cache
 * runs out of room.
 *
 * The fold below re implements the cache rather than reading the recorded
 * return values, which is what makes `scripts/check_visuals.ts` worth running:
 * if this model disagrees with the reference solution, the check fails.
 */

interface Entry {
  key: string
  value: number
  /** Clock time the entry is gone at, or null when it never expires. */
  expiresAt: number | null
}

interface State {
  capacity: number
  /** The cache's own clock. Only tick moves it. */
  now: number
  /** Most recently used first, which is also the order `keys()` reports. */
  entries: Entry[]
  hits: number
  misses: number
  evictions: number
  /** Key the last command touched, so the view can flag it. */
  touched: string | null
  /** Set only on the command that evicted, so the card can fade out once. */
  evicted: Entry | null
  /** A read that found nothing. Drawn as a miss rather than silence. */
  missed: string | null
}

const CARD = 96
const GAP = 12

function empty(): State {
  return {
    capacity: 0,
    now: 0,
    entries: [],
    hits: 0,
    misses: 0,
    evictions: 0,
    touched: null,
    evicted: null,
    missed: null,
  }
}

function step(state: State, traceStep: TraceStep): VisualFold<State> {
  let next: State = { ...state, touched: null, evicted: null, missed: null }
  const out: string[] = []

  for (const call of traceStep.calls ?? []) {
    if (call.method === '__init__') {
      next = { ...empty(), capacity: asNumber(call.args[0]) }
      continue
    }

    if (call.method === 'put') {
      const key = asText(call.args[0])
      const value = asNumber(call.args[1])
      // A ttl is the third argument, and every put sets the expiry afresh.
      const ttl = call.args.length > 2 && call.args[2] !== 'None' ? asNumber(call.args[2]) : null
      const expiresAt = ttl === null ? null : next.now + ttl
      const rest = next.entries.filter((entry) => entry.key !== key)
      const entries = [{ key, value, expiresAt }, ...rest]

      // Over capacity by exactly one, because a put adds at most one entry.
      const evicted = entries.length > next.capacity ? (entries.pop() ?? null) : null
      next = {
        ...next,
        entries,
        touched: key,
        evicted,
        evictions: next.evictions + (evicted ? 1 : 0),
      }
      continue
    }

    if (call.method === 'tick') {
      // Expired entries leave without counting as evictions.
      const now = next.now + asNumber(call.args[0])
      const entries = next.entries.filter(
        (entry) => entry.expiresAt === null || entry.expiresAt > now,
      )
      next = { ...next, now, entries }
      continue
    }

    if (call.method === 'get') {
      const key = asText(call.args[0])
      const found = next.entries.find((entry) => entry.key === key)

      if (!found) {
        next = { ...next, misses: next.misses + 1, missed: key }
        out.push(`get ${key} -1`)
        continue
      }

      next = {
        ...next,
        entries: [found, ...next.entries.filter((entry) => entry.key !== key)],
        hits: next.hits + 1,
        touched: key,
      }
      out.push(`get ${key} ${found.value}`)
      continue
    }

    if (call.method === 'keys') {
      out.push(`keys ${next.entries.map((entry) => entry.key).join(',')}`)
      continue
    }

    if (call.method === 'size') {
      out.push(`size ${next.entries.length}`)
      continue
    }

    if (call.method === 'stats') {
      out.push(`stats hits=${next.hits} misses=${next.misses} evictions=${next.evictions}`)
      continue
    }
  }

  return { state: next, out }
}

function Counter({ label, value, tone }: { label: string; value: number; tone: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 ${tone}`}>
      {label}
      {/* Remounting on the value replays the pop, so a bumped counter is seen. */}
      <span key={value} className="animate-pop-in font-mono font-semibold tabular-nums">
        {value}
      </span>
    </span>
  )
}

function View({ state }: VisualViewProps<State>) {
  const slots = Math.max(state.capacity, state.entries.length)
  const width = slots > 0 ? slots * CARD + (slots - 1) * GAP : CARD

  return (
    <div className="flex flex-col items-center gap-4">
      {/* Labels share the card row's width so the ends line up with the ends
          of the list rather than with the panel. */}
      <div
        className="flex items-center justify-between text-[10px] font-semibold tracking-wide text-muted"
        style={{ width }}
      >
        <span>MOST RECENT</span>
        <span className="rounded-full bg-surface-alt px-2 py-0.5 text-ink-soft">
          capacity {state.capacity}
        </span>
        <span>LEAST RECENT</span>
      </div>

      <div className="w-full overflow-x-auto overflow-y-hidden pb-1">
        <div className="relative mx-auto h-[86px]" style={{ width }}>
          {/* Empty slots sit behind the cards so the cache size stays visible. */}
          {Array.from({ length: slots }, (_, index) => (
            <div
              key={`slot-${index}`}
              className="absolute top-0 h-[76px] rounded-xl border border-dashed border-line"
              style={{ width: CARD, transform: `translateX(${index * (CARD + GAP)}px)` }}
            />
          ))}

          {state.entries.map((entry, index) => (
            <div
              key={entry.key}
              className={`absolute top-0 flex h-[76px] flex-col items-center justify-center rounded-xl border shadow-sm transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                entry.key === state.touched
                  ? 'border-brand bg-brand-soft ring-2 ring-brand-ring'
                  : 'border-line bg-surface'
              }`}
              style={{ width: CARD, transform: `translateX(${index * (CARD + GAP)}px)` }}
            >
              <span className="font-mono text-lg font-semibold text-ink">{entry.key}</span>
              <span className="font-mono text-[12px] text-muted">{entry.value}</span>
            </div>
          ))}

          {state.evicted && (
            <div
              key={`evicted-${state.evicted.key}`}
              className="lru-evicted absolute top-0 flex h-[76px] flex-col items-center justify-center rounded-xl border border-hard bg-hard/10"
              // The fall out keyframes own `transform`, so the slot offset has
              // to reach them as a variable rather than an inline transform.
              style={
                {
                  width: CARD,
                  '--x': `${state.entries.length * (CARD + GAP)}px`,
                } as CSSProperties
              }
            >
              <span className="font-mono text-lg font-semibold text-hard">
                {state.evicted.key}
              </span>
              <span className="text-[10px] font-semibold tracking-wide text-hard">EVICTED</span>
            </div>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2 text-[11px] font-medium">
        <Counter label="hits" value={state.hits} tone="bg-easy/10 text-easy" />
        <Counter label="misses" value={state.misses} tone="bg-medium/10 text-medium" />
        <Counter label="evictions" value={state.evictions} tone="bg-hard/10 text-hard" />
        {state.missed && (
          <span className="animate-pop-in rounded-full bg-hard/10 px-2.5 py-1 font-mono text-hard">
            {state.missed} not here
          </span>
        )}
      </div>
    </div>
  )
}

export const adapter: VisualAdapter<State> = {
  empty,
  step,
  View,
  caption:
    'Every read pulls its key to the front. A write that overflows drops whatever sits at the back.',
}
