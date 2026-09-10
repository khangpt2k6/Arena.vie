import type { TraceStep } from '../problems/types'
import type { VisualAdapter, VisualFold, VisualViewProps } from '../lib/visual/types'

/**
 * Observer is about a subject that knows a contract and never a class name, so
 * the picture is the fan out: one price moves and every wire lights at once.
 *
 * The judge's own `Spy` sits in the same row as the two listeners the problem
 * asks for, which is the point being made. If a solution only accepts its own
 * classes, that row is where it breaks.
 *
 * Folded from `cmd` rather than `calls`, because a recorded `subscribe` writes
 * its argument as `<PriceLogger>` and cannot say which listener.
 */

type Kind = 'logger' | 'alert' | 'spy'

interface Listener {
  handle: string
  kind: Kind
  threshold: number
  messages: string[]
}

interface Subject {
  handle: string
  symbol: string
  price: number
  /** Subscription order, which is also notification order. */
  subs: string[]
}

interface State {
  stocks: Record<string, Subject>
  listeners: Record<string, Listener>
  /** Listeners whose callback ran on the last command. */
  notified: string[]
  /** Listeners that actually recorded something. An alert often does not. */
  recorded: string[]
  moved: string | null
  direction: 'up' | 'down' | null
}

const KIND_LABEL: Record<Kind, string> = {
  logger: 'PriceLogger',
  alert: 'ThresholdAlert',
  spy: 'the judge’s own listener',
}

const KIND_TONE: Record<Kind, string> = {
  logger: 'border-accent-1/30 bg-accent-1/10 text-accent-1',
  alert: 'border-accent-2/30 bg-accent-2/10 text-accent-2',
  spy: 'border-easy/40 bg-easy/10 text-easy',
}

function empty(): State {
  return {
    stocks: {},
    listeners: {},
    notified: [],
    recorded: [],
    moved: null,
    direction: null,
  }
}

/** Python's `%.2f`, which is what every recorded line was formatted with. */
function money(value: number): string {
  return value.toFixed(2)
}

function step(state: State, traceStep: TraceStep): VisualFold<State> {
  let next: State = { ...state, notified: [], recorded: [], moved: null, direction: null }
  const out: string[] = []
  const [cmd, ...args] = traceStep.cmd.trim().split(/\s+/)

  switch (cmd) {
    case 'Stock':
      next = {
        ...next,
        stocks: {
          ...next.stocks,
          [args[0]]: { handle: args[0], symbol: args[0], price: Number(args[1]), subs: [] },
        },
        moved: args[0],
      }
      break

    case 'Logger':
    case 'Spy':
    case 'Alert':
      next = {
        ...next,
        listeners: {
          ...next.listeners,
          [args[0]]: {
            handle: args[0],
            kind: cmd === 'Logger' ? 'logger' : cmd === 'Spy' ? 'spy' : 'alert',
            threshold: cmd === 'Alert' ? Number(args[1]) : 0,
            messages: [],
          },
        },
      }
      break

    case 'Sub': {
      const stock = next.stocks[args[0]]
      // Subscribing twice must not double up the notifications.
      if (stock && !stock.subs.includes(args[1])) {
        next = {
          ...next,
          stocks: { ...next.stocks, [args[0]]: { ...stock, subs: [...stock.subs, args[1]] } },
        }
      }
      break
    }

    case 'Unsub': {
      const stock = next.stocks[args[0]]
      if (stock) {
        next = {
          ...next,
          stocks: {
            ...next.stocks,
            [args[0]]: { ...stock, subs: stock.subs.filter((handle) => handle !== args[1]) },
          },
        }
      }
      break
    }

    case 'SetPrice': {
      const stock = next.stocks[args[0]]
      if (!stock) break
      const old = stock.price
      const now = Number(args[1])
      // An unchanged price is not news, so nobody hears about it.
      if (now === old) break

      const listeners = { ...next.listeners }
      const notified: string[] = []
      const recorded: string[] = []

      for (const handle of stock.subs) {
        const listener = listeners[handle]
        if (!listener) continue
        notified.push(handle)

        if (listener.kind === 'logger') {
          listeners[handle] = {
            ...listener,
            messages: [...listener.messages, `${stock.symbol} ${money(old)} -> ${money(now)}`],
          }
          recorded.push(handle)
          continue
        }
        if (listener.kind === 'spy') {
          listeners[handle] = {
            ...listener,
            messages: [...listener.messages, `${stock.symbol} ${money(old)}>${money(now)}`],
          }
          recorded.push(handle)
          continue
        }
        // Upward crossing only: at or below the line before, above it after.
        if (old <= listener.threshold && listener.threshold < now) {
          listeners[handle] = {
            ...listener,
            messages: [...listener.messages, `ALERT ${stock.symbol} ${money(now)}`],
          }
          recorded.push(handle)
        }
      }

      next = {
        ...next,
        stocks: { ...next.stocks, [args[0]]: { ...stock, price: now } },
        listeners,
        notified,
        recorded,
        moved: args[0],
        direction: now > old ? 'up' : 'down',
      }
      break
    }

    case 'Price': {
      const stock = next.stocks[args[0]]
      if (!stock) break
      next = { ...next, moved: args[0] }
      out.push(`Price ${stock.symbol} ${money(stock.price)}`)
      break
    }

    case 'Dump': {
      const listener = next.listeners[args[0]]
      if (!listener) break
      next = { ...next, recorded: [args[0]] }
      out.push(`Dump ${args[0]} ${listener.messages.length}`)
      for (const message of listener.messages) out.push(`  ${message}`)
      break
    }
  }

  return { state: next, out }
}

function View({ state }: VisualViewProps<State>) {
  const stocks = Object.values(state.stocks)
  const subscribed = new Set(stocks.flatMap((stock) => stock.subs))
  const idle = Object.values(state.listeners).filter(
    (listener) => !subscribed.has(listener.handle),
  )

  if (stocks.length === 0 && idle.length === 0) {
    return <p className="py-10 text-center text-[13px] text-muted">Nothing wired up yet.</p>
  }

  const card = (listener: Listener, live: boolean, wrote: boolean) => (
    <div
      key={listener.handle}
      className={`w-full rounded-lg border px-2.5 py-1.5 transition-all duration-300 ${
        KIND_TONE[listener.kind]
      } ${live ? 'pulse-once scale-[1.02]' : ''}`}
    >
      <div className="flex items-baseline gap-2">
        <span className="font-mono text-[12px] font-semibold">{listener.handle}</span>
        <span className="text-[10px] opacity-70">
          {KIND_LABEL[listener.kind]}
          {listener.kind === 'alert' && ` > ${money(listener.threshold)}`}
        </span>
        <span className="flex-1" />
        <span
          key={listener.messages.length}
          className="animate-pop-in font-mono text-[11px] tabular-nums opacity-80"
        >
          {listener.messages.length}
        </span>
      </div>
      <div className="mt-0.5 truncate font-mono text-[11px] opacity-70">
        {listener.messages.length > 0 ? (
          <span key={listener.messages.length} className={wrote ? 'animate-slide-in' : ''}>
            {listener.messages[listener.messages.length - 1]}
          </span>
        ) : live ? (
          <span className="italic">heard it, nothing to record</span>
        ) : (
          <span className="opacity-50">nothing yet</span>
        )}
      </div>
    </div>
  )

  return (
    <div className="flex flex-col gap-4">
      {stocks.map((stock) => (
        <div key={stock.handle} className="flex items-stretch gap-3">
          <div
            className={`flex w-32 shrink-0 flex-col items-center justify-center rounded-xl border px-3 py-2 transition-colors duration-300 ${
              state.moved === stock.handle
                ? 'border-brand bg-brand-soft'
                : 'border-line bg-surface'
            }`}
          >
            <span className="font-mono text-[11px] font-semibold text-muted">{stock.symbol}</span>
            <span
              key={stock.price}
              className={`animate-pop-in font-mono text-xl font-semibold ${
                state.moved === stock.handle && state.direction === 'up'
                  ? 'text-easy'
                  : state.moved === stock.handle && state.direction === 'down'
                    ? 'text-hard'
                    : 'text-ink'
              }`}
            >
              {money(stock.price)}
            </span>
            <span className="text-[10px] text-muted">
              {stock.subs.length} listening
            </span>
          </div>

          {/* One wire per subscriber, lit together because the subject
              notifies them all in the same call. */}
          <div className="flex w-6 shrink-0 flex-col justify-center gap-1">
            {stock.subs.map((handle) => (
              <span
                key={handle}
                className={`h-0.5 w-full rounded-full transition-colors duration-200 ${
                  state.notified.includes(handle) ? 'bg-brand' : 'bg-line'
                }`}
              />
            ))}
          </div>

          <div className="flex flex-1 flex-col gap-1.5">
            {stock.subs.length === 0 ? (
              <span className="self-center text-[11px] text-muted">nobody subscribed</span>
            ) : (
              stock.subs.map((handle) => {
                const listener = state.listeners[handle]
                return listener
                  ? card(
                      listener,
                      state.notified.includes(handle),
                      state.recorded.includes(handle),
                    )
                  : null
              })
            )}
          </div>
        </div>
      ))}

      {idle.length > 0 && (
        <div className="flex flex-col gap-1.5 border-t border-dashed border-line pt-3">
          <span className="text-[10px] font-semibold tracking-wide text-muted">
            NOT SUBSCRIBED
          </span>
          <div className="flex flex-col gap-1.5 opacity-55">
            {idle.map((listener) => card(listener, false, false))}
          </div>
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
    'One price moves and every wire lights at once. The subject never learns a listener class name, which is why the judge can hand it a listener you have never seen.',
}
