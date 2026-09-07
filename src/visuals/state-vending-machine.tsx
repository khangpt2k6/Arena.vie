import type { TraceStep } from '../problems/types'
import type { VisualAdapter, VisualFold, VisualViewProps } from '../lib/visual/types'
import { asNumber, asText } from '../lib/visual/repr'

/**
 * A State pattern drill, so the state machine is the picture.
 *
 * The three states sit in a row with the current one lit. What the drill is
 * really teaching shows up as the same command landing differently depending
 * on which box is lit: `select` refuses in idle and works in has_money, and
 * `dispense` only ever works in ready.
 */

const NAMES = ['idle', 'has_money', 'ready'] as const
type Name = (typeof NAMES)[number]

interface Slot {
  item: string
  count: number
  price: number
}

interface State {
  slots: Slot[]
  name: Name
  balance: number
  selection: string | null
  /** What the machine said, drawn as its little display. */
  message: string | null
  /** Whether the last command refused. Refusals are the interesting half. */
  refused: boolean
  /** The state we came from, so the arrow between them can light. */
  from: Name | null
}

function empty(): State {
  return {
    slots: [],
    name: 'idle',
    balance: 0,
    selection: null,
    message: null,
    refused: false,
    from: null,
  }
}

function slotOf(state: State, item: string): Slot | undefined {
  return state.slots.find((slot) => slot.item === item)
}

function say(state: State, message: string, refused = false): State {
  return { ...state, message, refused }
}

function step(state: State, traceStep: TraceStep): VisualFold<State> {
  let next: State = { ...state, message: null, refused: false, from: null }
  const out: string[] = []

  for (const call of traceStep.calls ?? []) {
    const was = next.name

    if (call.method === '__init__') {
      next = empty()
      continue
    }

    if (call.method === 'restock') {
      const item = asText(call.args[0])
      const count = asNumber(call.args[1])
      const price = asNumber(call.args[2])
      const existing = slotOf(next, item)

      const slots = existing
        ? next.slots.map((slot) =>
            slot.item === item ? { ...slot, count: slot.count + count, price } : slot,
          )
        : [...next.slots, { item, count, price }]

      next = say({ ...next, slots }, '')
      const now = slots.find((slot) => slot.item === item)
      const line = `stocked ${item} ${now?.count ?? 0} @ ${now?.price ?? 0}`
      next = say(next, line)
      out.push(line)
      continue
    }

    if (call.method === 'insert_coin') {
      const amount = asNumber(call.args[0])
      if (amount <= 0) {
        next = say(next, 'rejected', true)
        out.push('rejected')
        continue
      }
      // Idle is the only state that has to move; has_money and ready just add.
      const balance = next.balance + amount
      next = say(
        { ...next, balance, name: next.name === 'idle' ? 'has_money' : next.name, from: was },
        `balance ${balance}`,
      )
      out.push(`balance ${balance}`)
      continue
    }

    if (call.method === 'select') {
      const item = asText(call.args[0])

      if (next.name === 'idle') {
        next = say(next, 'insert coin first', true)
        out.push('insert coin first')
        continue
      }

      const slot = slotOf(next, item)
      if (!slot) {
        next = say(next, 'unknown item', true)
        out.push('unknown item')
        continue
      }
      if (slot.count === 0) {
        next = say(next, 'sold out', true)
        out.push('sold out')
        continue
      }
      if (next.balance < slot.price) {
        const line = `need ${slot.price - next.balance} more`
        next = say(next, line, true)
        out.push(line)
        continue
      }

      next = say({ ...next, selection: item, name: 'ready', from: was }, `ready ${item}`)
      out.push(`ready ${item}`)
      continue
    }

    if (call.method === 'dispense') {
      if (next.name !== 'ready' || !next.selection) {
        next = say(next, 'nothing selected', true)
        out.push('nothing selected')
        continue
      }

      const slot = slotOf(next, next.selection)
      if (!slot) continue
      const change = next.balance - slot.price
      const line = `dispensed ${slot.item} change ${change}`

      next = say(
        {
          ...next,
          slots: next.slots.map((entry) =>
            entry.item === slot.item ? { ...entry, count: entry.count - 1 } : entry,
          ),
          balance: 0,
          selection: null,
          name: 'idle',
          from: was,
        },
        line,
      )
      out.push(line)
      continue
    }

    if (call.method === 'refund') {
      // Refund lives on the base state, so it works from anywhere.
      const line = `refunded ${next.balance}`
      next = say({ ...next, balance: 0, selection: null, name: 'idle', from: was }, line)
      out.push(line)
      continue
    }

    if (call.method === 'state_name') {
      out.push(`state ${next.name}`)
      continue
    }

    if (call.method === 'stock') {
      const item = asText(call.args[0])
      out.push(`stock ${item} ${slotOf(next, item)?.count ?? 0}`)
      continue
    }
  }

  return { state: next, out }
}

function View({ state }: VisualViewProps<State>) {
  return (
    <div className="flex flex-col items-center gap-5">
      <div className="flex items-center gap-1.5">
        {NAMES.map((name, index) => (
          <div key={name} className="flex items-center gap-1.5">
            {index > 0 && (
              <span
                className={`h-px w-6 transition-colors duration-300 ${
                  state.name === name && state.from ? 'bg-brand' : 'bg-line'
                }`}
              />
            )}
            <span
              className={`rounded-full px-3 py-1.5 font-mono text-[12px] font-semibold transition-all duration-300 ${
                state.name === name
                  ? 'bg-brand text-white shadow-sm ring-4 ring-brand-ring/50'
                  : 'bg-surface-alt text-muted'
              }`}
            >
              {name}
            </span>
          </div>
        ))}
      </div>

      <div className="flex items-center gap-3">
        <div className="flex w-32 flex-col items-center rounded-xl border border-line bg-surface px-3 py-2">
          <span className="text-[10px] font-semibold tracking-wide text-muted">BALANCE</span>
          <span
            key={state.balance}
            className="animate-pop-in font-mono text-2xl font-semibold text-ink"
          >
            {state.balance}
          </span>
        </div>
        <div className="flex w-32 flex-col items-center rounded-xl border border-line bg-surface px-3 py-2">
          <span className="text-[10px] font-semibold tracking-wide text-muted">SELECTED</span>
          <span className="font-mono text-2xl font-semibold text-ink">
            {state.selection ?? <span className="text-line">-</span>}
          </span>
        </div>
      </div>

      {state.message && (
        <div
          key={state.message}
          className={`animate-pop-in rounded-lg px-3 py-1.5 font-mono text-[12px] font-medium ${
            state.refused ? 'bg-hard/10 text-hard' : 'bg-easy/10 text-easy'
          }`}
        >
          {state.message}
        </div>
      )}

      <div className="flex flex-wrap justify-center gap-2">
        {state.slots.length === 0 ? (
          <span className="text-[11px] text-muted">nothing stocked yet</span>
        ) : (
          state.slots.map((slot) => (
            <div
              key={slot.item}
              className={`flex w-24 flex-col items-center rounded-lg border px-2 py-1.5 transition-colors duration-300 ${
                slot.item === state.selection
                  ? 'border-brand bg-brand-soft'
                  : slot.count === 0
                    ? 'border-line bg-surface-alt opacity-60'
                    : 'border-line bg-surface'
              }`}
            >
              <span className="font-mono text-[12px] font-semibold text-ink">{slot.item}</span>
              <span className="text-[10px] text-muted">
                <span key={slot.count} className="animate-pop-in inline-block font-mono">
                  {slot.count}
                </span>{' '}
                left · {slot.price}
              </span>
            </div>
          ))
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
    'The same command lands differently depending on which state is lit. That is the whole point of the pattern.',
}
