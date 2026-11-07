import type { TraceStep } from '../problems/types'
import type { VisualAdapter, VisualFold, VisualViewProps } from '../lib/visual/types'
import { asNumber, asText } from '../lib/visual/repr'

/**
 * The lot drawn as it is described: one row per size, spots left to right.
 *
 * Two rules are invisible in the text and obvious here. A small vehicle
 * overflowing into a medium spot is a car landing on the wrong row, and being
 * billed by the spot rather than the vehicle is that same car paying the
 * medium rate on the way out.
 */

const SIZES = ['small', 'medium', 'large'] as const
type Size = (typeof SIZES)[number]

const RANK: Record<Size, number> = { small: 0, medium: 1, large: 2 }
const RATE: Record<Size, number> = { small: 5, medium: 10, large: 20 }
const INITIAL: Record<Size, string> = { small: 'S', medium: 'M', large: 'L' }

const TONE: Record<Size, { taken: string; free: string; row: string }> = {
  small: {
    taken: 'border-accent-1/60 bg-accent-1/20 text-accent-1',
    free: 'border-accent-1/30',
    row: 'text-accent-1',
  },
  medium: {
    taken: 'border-accent-2/60 bg-accent-2/20 text-accent-2',
    free: 'border-accent-2/30',
    row: 'text-accent-2',
  },
  large: {
    taken: 'border-brand bg-brand-soft text-brand-dark',
    free: 'border-brand-ring',
    row: 'text-brand-dark',
  },
}

interface Spot {
  label: string
  size: Size
  plate: string | null
}

interface State {
  /** Floor 1 first. Inside a floor, small then medium then large, each by number. */
  spots: Spot[]
  floors: number
  /** Plate to spot label, the index that keeps `find` off a scan. */
  parked: Record<string, string>
  /** Label the last command filled, so it can flash. */
  took: string | null
  /** Label the last command emptied. */
  freed: string | null
  /** A refusal or a fee, whatever the last command is worth saying. */
  note: string | null
}

function empty(): State {
  return { spots: [], floors: 0, parked: {}, took: null, freed: null, note: null }
}

/** One floor's spots. Numbers keep counting from the spots the lot already has. */
function build(counts: Record<Size, number>, existing: Spot[] = []): Spot[] {
  const spots: Spot[] = []
  for (const size of SIZES) {
    const made = existing.filter((spot) => spot.size === size).length
    for (let index = 0; index < counts[size]; index += 1) {
      spots.push({ label: `${INITIAL[size]}${made + index + 1}`, size, plate: null })
    }
  }
  return spots
}

/**
 * Lowest floor, then smallest spot that fits, then lowest index, which is the
 * order they are in.
 */
function chooseSpot(spots: Spot[], size: Size): Spot | null {
  return spots.find((spot) => spot.plate === null && RANK[spot.size] >= RANK[size]) ?? null
}

function occupancy(spots: Spot[]): string {
  return SIZES.map((size) => {
    const group = spots.filter((spot) => spot.size === size)
    const used = group.filter((spot) => spot.plate !== null).length
    return `${INITIAL[size]} ${used}/${group.length}`
  }).join(' ')
}

function step(state: State, traceStep: TraceStep): VisualFold<State> {
  let next: State = { ...state, took: null, freed: null, note: null }
  const out: string[] = []

  for (const call of traceStep.calls ?? []) {
    if (call.method === '__init__') {
      const counts = {
        small: asNumber(call.args[0]),
        medium: asNumber(call.args[1]),
        large: asNumber(call.args[2]),
      }
      next = { ...empty(), spots: build(counts), floors: 1 }
      continue
    }

    if (call.method === 'add_floor') {
      const counts = {
        small: asNumber(call.args[0]),
        medium: asNumber(call.args[1]),
        large: asNumber(call.args[2]),
      }
      next = {
        ...next,
        spots: [...next.spots, ...build(counts, next.spots)],
        floors: next.floors + 1,
      }
      out.push(`floor ${next.floors}`)
      continue
    }

    if (call.method === 'park') {
      const plate = asText(call.args[0])
      const size = asText(call.args[1]) as Size

      if (next.parked[plate]) {
        next = { ...next, note: 'already parked' }
        out.push(`park ${plate} already parked`)
        continue
      }

      const chosen = chooseSpot(next.spots, size)
      if (!chosen) {
        next = { ...next, note: 'full' }
        out.push(`park ${plate} full`)
        continue
      }

      next = {
        ...next,
        spots: next.spots.map((spot) =>
          spot.label === chosen.label ? { ...spot, plate } : spot,
        ),
        parked: { ...next.parked, [plate]: chosen.label },
        took: chosen.label,
        note:
          chosen.size === size
            ? null
            : `${size} vehicle in a ${chosen.size} spot, billed at ${RATE[chosen.size]}/h`,
      }
      out.push(`park ${plate} ${chosen.label}`)
      continue
    }

    if (call.method === 'leave') {
      const plate = asText(call.args[0])
      const hours = asNumber(call.args[1])
      const label = next.parked[plate]

      if (!label) {
        next = { ...next, note: 'not found' }
        out.push(`leave ${plate} not found`)
        continue
      }

      const spot = next.spots.find((entry) => entry.label === label)
      if (!spot) continue

      // Priced by the spot the vehicle actually used, never by the vehicle.
      const fee = RATE[spot.size] * Math.max(1, hours)
      const parked = { ...next.parked }
      delete parked[plate]

      next = {
        ...next,
        spots: next.spots.map((entry) =>
          entry.label === label ? { ...entry, plate: null } : entry,
        ),
        parked,
        freed: label,
        note: `${label} at ${RATE[spot.size]}/h for ${Math.max(1, hours)}h = ${fee}`,
      }
      out.push(`leave ${plate} ${label} ${fee}`)
      continue
    }

    if (call.method === 'find') {
      const plate = asText(call.args[0])
      const label = next.parked[plate]
      next = { ...next, took: label ?? null }
      out.push(`find ${plate} ${label ?? 'not found'}`)
      continue
    }

    if (call.method === 'available') {
      const size = asText(call.args[0]) as Size
      const free = next.spots.filter(
        (spot) => spot.plate === null && RANK[spot.size] >= RANK[size],
      ).length
      out.push(`avail ${size} ${free}`)
      continue
    }

    if (call.method === 'occupancy') {
      out.push(`occ ${occupancy(next.spots)}`)
      continue
    }
  }

  return { state: next, out }
}

function View({ state }: VisualViewProps<State>) {
  if (state.spots.length === 0) {
    return <p className="py-10 text-center text-[13px] text-muted">The lot is not built yet.</p>
  }

  return (
    <div className="flex flex-col gap-3">
      {SIZES.map((size) => {
        const group = state.spots.filter((spot) => spot.size === size)
        const free = group.filter((spot) => spot.plate === null).length
        const tone = TONE[size]

        return (
          <div key={size} className="flex items-center gap-3">
            <div className={`w-16 shrink-0 text-right text-[11px] font-semibold ${tone.row}`}>
              {size}
            </div>

            <div className="flex flex-1 flex-wrap gap-2">
              {group.length === 0 ? (
                <span className="text-[11px] text-muted">no spots</span>
              ) : (
                group.map((spot) => {
                  const taken = spot.plate !== null
                  const flash =
                    spot.label === state.took
                      ? 'cell-fill ring-2 ring-brand'
                      : spot.label === state.freed
                        ? 'pulse-once'
                        : ''

                  return (
                    <div
                      key={spot.label}
                      className={`flex h-14 w-16 flex-col items-center justify-center rounded-lg border transition-colors duration-300 ${
                        taken ? tone.taken : `border-dashed ${tone.free} bg-surface`
                      } ${flash}`}
                    >
                      <span className="font-mono text-[10px] font-semibold opacity-70">
                        {spot.label}
                      </span>
                      <span className="font-mono text-[12px] font-semibold">
                        {spot.plate ?? <span className="text-muted opacity-50">free</span>}
                      </span>
                    </div>
                  )
                })
              )}
            </div>

            <div className="w-14 shrink-0 text-[11px] tabular-nums text-muted">
              {free} free
            </div>
          </div>
        )
      })}

      <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px]">
        <span className="rounded-full bg-surface-alt px-2.5 py-1 font-mono text-ink-soft">
          {occupancy(state.spots)}
        </span>
        {state.note && (
          <span
            key={state.note}
            className={`animate-pop-in rounded-full px-2.5 py-1 font-medium ${
              state.note === 'full' || state.note === 'not found' || state.note === 'already parked'
                ? 'bg-hard/10 text-hard'
                : 'bg-brand-soft text-brand-dark'
            }`}
          >
            {state.note}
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
    'Watch a small car overflow into a medium spot, then pay the medium rate on the way out. That is the whole trap in this problem.',
}
