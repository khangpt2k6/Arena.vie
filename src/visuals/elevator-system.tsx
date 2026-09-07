import type { TraceStep } from '../problems/types'
import type { VisualAdapter, VisualFold, VisualViewProps } from '../lib/visual/types'

/**
 * Shafts side by side, cabins sliding between floors.
 *
 * The split the problem is really testing is visible here: dispatch picks a
 * cabin, and from then on the cabin decides how it gets there. A stop dot
 * appearing on a shaft is the system's half; the box climbing to it one floor
 * at a time is the cabin's.
 *
 * `Step n` advances n ticks in one command, so the cabin glides across the
 * floors it covered rather than showing each tick as its own frame.
 *
 * Folded from `cmd`: the elevator ids and floors are right there on the
 * command line, and a `Step 8` records eight separate cabin calls that are
 * easier to re run than to stitch back together.
 */

type Dir = 'idle' | 'up' | 'down'

interface Cabin {
  id: number
  floor: number
  direction: Dir
  stops: Set<number>
  inService: boolean
}

interface State {
  floors: number
  cabins: Cabin[]
  /** Lines the last command produced, so the view can flag what moved. */
  events: string[]
  message: string | null
  refused: boolean
  /** The external call the last command placed, drawn beside the shafts. */
  calling: { floor: number; direction: Dir; cabin: number } | null
}

const FLOOR_H = 26

function empty(): State {
  return { floors: 0, cabins: [], events: [], message: null, refused: false, calling: null }
}

/** Cabins are mutated freely inside a fold, so every fold starts on a copy. */
function clone(state: State): State {
  return {
    ...state,
    cabins: state.cabins.map((cabin) => ({ ...cabin, stops: new Set(cabin.stops) })),
    events: [],
    message: null,
    refused: false,
    calling: null,
  }
}

/** Keep sweeping while there is work ahead, otherwise turn or rest. */
function retarget(cabin: Cabin): void {
  let above = false
  let below = false
  for (const stop of cabin.stops) {
    if (stop > cabin.floor) above = true
    if (stop < cabin.floor) below = true
  }

  if (cabin.direction === 'up' && above) return
  if (cabin.direction === 'down' && below) return
  cabin.direction = above ? 'up' : below ? 'down' : 'idle'
}

function addStop(cabin: Cabin, floor: number): void {
  cabin.stops.add(floor)
  retarget(cabin)
}

function tick(cabin: Cabin): string | null {
  if (!cabin.inService) return null

  if (cabin.stops.has(cabin.floor)) {
    cabin.stops.delete(cabin.floor)
    retarget(cabin)
    return `E${cabin.id} open ${cabin.floor}`
  }
  if (cabin.stops.size === 0) {
    cabin.direction = 'idle'
    return null
  }

  retarget(cabin)
  cabin.floor += cabin.direction === 'up' ? 1 : -1
  return `E${cabin.id} move ${cabin.floor} ${cabin.direction}`
}

function label(cabin: Cabin): string {
  const stops = [...cabin.stops].sort((a, b) => a - b).join(',') || '-'
  return `E${cabin.id} ${cabin.floor} ${cabin.inService ? cabin.direction : 'oos'} ${stops}`
}

/**
 * How costly this call is for this cabin. A cabin already heading that way and
 * not yet past the floor is on its way; anything else pays a whole building.
 */
function score(state: State, cabin: Cabin, floor: number, direction: Dir): number {
  const distance = Math.abs(floor - cabin.floor)
  if (cabin.direction === 'idle') return distance
  if (cabin.direction === 'up' && direction === 'up' && floor >= cabin.floor) return distance
  if (cabin.direction === 'down' && direction === 'down' && floor <= cabin.floor) return distance
  return distance + state.floors
}

function pick(cabins: Cabin[], rank: (cabin: Cabin) => number): Cabin | null {
  let best: Cabin | null = null
  let bestRank = 0
  for (const cabin of cabins) {
    const value = rank(cabin)
    // Ties go to the lower id, which is the order we are already walking.
    if (best === null || value < bestRank) {
      best = cabin
      bestRank = value
    }
  }
  return best
}

function step(state: State, traceStep: TraceStep): VisualFold<State> {
  const next = clone(state)
  const out: string[] = []
  const [cmd, ...args] = traceStep.cmd.trim().split(/\s+/)

  const badFloor = (floor: number): boolean => floor < 1 || floor > next.floors

  switch (cmd) {
    case 'New': {
      const count = Number(args[0])
      next.floors = Number(args[1])
      next.cabins = Array.from({ length: count }, (_, id) => ({
        id,
        floor: 1,
        direction: 'idle' as Dir,
        stops: new Set<number>(),
        inService: true,
      }))
      break
    }

    case 'Ext':
    case 'TryExt': {
      const floor = Number(args[0])
      const direction = args[1] as Dir

      if (badFloor(floor)) {
        next.message = `bad floor: ${floor}`
        next.refused = true
        if (cmd === 'TryExt') out.push(`tryext error bad floor: ${floor}`)
        break
      }
      if (direction !== 'up' && direction !== 'down') {
        next.message = `bad direction: ${args[1]}`
        next.refused = true
        if (cmd === 'TryExt') out.push(`tryext error bad direction: ${args[1]}`)
        break
      }

      const available = next.cabins.filter((cabin) => cabin.inService)
      const best = pick(available, (cabin) => score(next, cabin, floor, direction))
      if (best) {
        addStop(best, floor)
        next.calling = { floor, direction, cabin: best.id }
      }

      const id = best ? best.id : -1
      if (cmd === 'Ext') out.push(`ext ${floor} ${direction} E${id}`)
      else out.push('tryext ok')
      break
    }

    case 'Int':
    case 'TryInt': {
      const id = Number(args[0])
      const floor = Number(args[1])

      if (badFloor(floor)) {
        next.message = `bad floor: ${floor}`
        next.refused = true
        if (cmd === 'TryInt') out.push(`tryint error bad floor: ${floor}`)
        break
      }

      const cabin = next.cabins[id]
      // A cabin button belongs to that cabin. Dispatch never sees it.
      if (cabin?.inService) addStop(cabin, floor)
      if (cmd === 'TryInt') out.push('tryint ok')
      break
    }

    case 'Oos':
    case 'Ins': {
      const cabin = next.cabins[Number(args[0])]
      const wanted = cmd === 'Ins'
      if (!cabin || cabin.inService === wanted) break

      cabin.inService = wanted
      if (wanted) {
        // Back in service with nothing owed.
        cabin.direction = 'idle'
        break
      }

      const orphans = [...cabin.stops].sort((a, b) => a - b)
      cabin.stops = new Set()
      cabin.direction = 'idle'
      const others = next.cabins.filter((entry) => entry.inService)

      for (const floor of orphans) {
        if (others.length === 0) break
        const best = pick(others, (entry) => Math.abs(floor - entry.floor))
        if (best) addStop(best, floor)
      }
      break
    }

    case 'Step': {
      const times = args.length > 0 ? Number(args[0]) : 1
      for (let round = 0; round < times; round += 1) {
        const events: string[] = []
        for (const cabin of next.cabins) {
          const event = tick(cabin)
          if (event !== null) events.push(event)
        }
        out.push(`step ${events.length > 0 ? events.join(' ') : '-'}`)
        next.events.push(...events)
      }
      break
    }

    case 'Status':
      out.push(`status ${next.cabins.map(label).join(' | ')}`)
      break
  }

  return { state: next, out }
}

/* ---------- view ---------- */

const DIR_MARK: Record<Dir, string> = { up: '▲', down: '▼', idle: '·' }

function View({ state }: VisualViewProps<State>) {
  if (state.cabins.length === 0) {
    return <p className="py-10 text-center text-[13px] text-muted">No building yet.</p>
  }

  const height = state.floors * FLOOR_H
  const moved = new Set(
    state.events.map((event) => Number(event.slice(1, event.indexOf(' ')))),
  )

  return (
    <div className="flex justify-center gap-3">
      <div className="relative shrink-0" style={{ height, width: 26 }}>
        {Array.from({ length: state.floors }, (_, index) => {
          const floor = index + 1
          const call = state.calling?.floor === floor ? state.calling : null
          return (
            <div
              key={floor}
              className="absolute right-0 flex items-center gap-1"
              style={{ bottom: index * FLOOR_H, height: FLOOR_H }}
            >
              {call && (
                <span className="animate-pop-in text-[10px] leading-none text-brand">
                  {DIR_MARK[call.direction]}
                </span>
              )}
              <span className="w-4 text-right font-mono text-[10px] tabular-nums text-muted">
                {floor}
              </span>
            </div>
          )
        })}
      </div>

      {state.cabins.map((cabin) => (
        <div key={cabin.id} className="flex flex-col items-center gap-1.5">
          <div
            className={`relative w-16 rounded-lg border ${
              cabin.inService ? 'border-line bg-surface' : 'border-dashed border-line bg-surface-alt'
            }`}
            style={{ height }}
          >
            {Array.from({ length: state.floors }, (_, index) => (
              <div
                key={index}
                className="absolute right-0 left-0 border-b border-line/50"
                style={{ bottom: index * FLOOR_H, height: FLOOR_H }}
              />
            ))}

            {[...cabin.stops].map((stop) => (
              <span
                key={stop}
                className="animate-pop-in absolute right-1.5 h-1.5 w-1.5 rounded-full bg-brand"
                style={{ bottom: (stop - 1) * FLOOR_H + FLOOR_H / 2 - 3 }}
              />
            ))}

            <div
              className={`absolute right-1 left-1 flex items-center justify-center rounded transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                !cabin.inService
                  ? 'bg-line text-muted'
                  : moved.has(cabin.id)
                    ? 'bg-brand text-white'
                    : cabin.direction === 'idle'
                      ? 'bg-surface-alt text-ink-soft ring-1 ring-line'
                      : 'bg-brand-soft text-brand-dark ring-1 ring-brand-ring'
              }`}
              style={{
                bottom: 3,
                height: FLOOR_H - 6,
                transform: `translateY(${-(cabin.floor - 1) * FLOOR_H}px)`,
              }}
            >
              <span className="font-mono text-[10px] font-semibold">
                E{cabin.id} {cabin.inService ? DIR_MARK[cabin.direction] : '×'}
              </span>
            </div>
          </div>

          <span className="font-mono text-[10px] text-muted">
            {cabin.inService ? `${cabin.direction}` : 'oos'}
          </span>
          <span className="font-mono text-[10px] text-brand-dark">
            {[...cabin.stops].sort((a, b) => a - b).join(',') || '-'}
          </span>
        </div>
      ))}

      {state.message && (
        <div className="self-start rounded-full bg-hard/10 px-2.5 py-1 text-[11px] font-medium text-hard">
          {state.message}
        </div>
      )}
    </div>
  )
}

export const adapter: VisualAdapter<State> = {
  empty,
  step,
  View,
  caption:
    'Dispatch only decides which cabin takes a call. How that cabin gets there, and what it picks up on the way, is the cabin’s own business.',
}
