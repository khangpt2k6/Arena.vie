/** The page's side of the model in this tab: starts the engine, waits its turn, says how far things are. */
import { inCircles } from './circles'
import { setStatus } from './status'
import { ENDINGS, buildFor, graphics, markHere, space, tabModel, whereIs } from './tabModels'
import type { TabModel } from './tabModels'
import type { FromWorker, ToWorker } from './tab.worker'
import { LocalError, gigabytes } from './types'
import type { LocalAnswer, LocalRequest } from './types'

/** Tokens it holds, the answer included. More would fit a big card and not a small one. */
export const TAB_WINDOW = 8_192
/** A model keeps gigabytes of graphics memory. After this long without a question it gives them back. */
const KEEP_MS = 15 * 60_000

type Reply = Extract<FromWorker, { type: 'done' }>

let worker: Worker | null = null
/** The model the worker has in memory. */
let loaded = ''
let calls = 0
let busy: Promise<unknown> = Promise.resolve()
let letGo: ReturnType<typeof setTimeout> | undefined
const waiting = new Map<number, { resolve: (reply: Reply) => void; reject: (error: Error) => void; onText?: (text: string) => void }>()

/** Ends the engine and frees the memory. Whoever waits hears why. */
export function closeTab(why = 'The model was closed.'): void {
  worker?.terminate()
  worker = null
  loaded = ''
  clearTimeout(letGo)
  for (const { reject } of waiting.values()) reject(new LocalError(why))
  waiting.clear()
}

function engine(): Worker {
  if (worker) return worker
  worker = new Worker(new URL('./tab.worker.ts', import.meta.url), { type: 'module' })
  worker.onmessage = ({ data }: MessageEvent<FromWorker>) => {
    if (data.type === 'progress') return setStatus({ phase: data.phase, part: data.part })
    const call = waiting.get(data.call)
    if (data.type === 'text') {
      setStatus({ phase: 'write', part: null, text: data.text })
      call?.onText?.(data.text)
      if (inCircles(data.text)) worker?.postMessage({ type: 'enough' } satisfies ToWorker)
      return
    }
    waiting.delete(data.call)
    if (data.type === 'done') {
      setStatus({ ...(data.reads ? { reads: data.reads } : {}), ...(data.writes ? { writes: data.writes } : {}) })
      call?.resolve(data)
    } else call?.reject(data.stopped ? new DOMException('Stopped', 'AbortError') : new LocalError(data.message))
  }
  // The engine itself did not come up: an old browser, or no connection.
  worker.onerror = () => closeTab('The engine did not start. Check your connection and try again.')
  return worker
}

type Order = ToWorker extends infer Message ? (Message extends { call: number } ? Omit<Message, 'call'> : never) : never

function send(order: Order, onText?: (text: string) => void): Promise<Reply> {
  calls += 1
  const call = calls
  return new Promise((resolve, reject) => {
    waiting.set(call, { resolve, reject, onText })
    engine().postMessage({ ...order, call } as ToWorker)
  })
}

/** What the card said when it failed, in words that help. */
function explained(error: unknown, model: TabModel): Error {
  if (error instanceof DOMException) return error
  const said = error instanceof Error ? error.message : String(error)
  closeTab()
  if (/fetch|network|load failed/i.test(said)) return new LocalError('The download stopped. What is here already is kept, so try again.')
  if (/quota|storage/i.test(said)) return new LocalError(`This browser has no room for ${model.name}. It takes ${gigabytes(model.size)}.`)
  if (/lost|memory|buffer|allocat|instance reference/i.test(said)) return new LocalError(`${model.name} is too big for this graphics card right now. Close other tabs and try again, or take a smaller model.`)
  return new LocalError(said)
}

/** One thing at a time. Two answers at once would only share the card. */
export function inTurn<T>(work: () => Promise<T>, signal?: AbortSignal): Promise<T> {
  let begun = false
  const mine = busy.then(async () => {
    if (signal?.aborted) throw new DOMException('Stopped', 'AbortError')
    begun = true
    clearTimeout(letGo)
    try {
      return await work()
    } finally {
      letGo = setTimeout(() => closeTab(), KEEP_MS)
    }
  })
  busy = mine.catch(() => undefined)
  return new Promise((resolve, reject) => {
    mine.then(resolve, reject)
    // Somebody who waits in line may leave it. Once it has begun, the work itself hears of the stop.
    signal?.addEventListener('abort', () => !begun && reject(new DOMException('Stopped', 'AbortError')), { once: true })
  })
}

async function load(model: TabModel): Promise<void> {
  if (loaded === model.id && worker) return
  const card = await graphics()
  if (card.why) throw new LocalError(card.why)
  if (loaded) closeTab()
  setStatus({ phase: (await whereIs(model)) === 'here' ? 'load' : 'fetch', part: 0, text: '' })
  const { weights, library } = buildFor(model, card.half)
  await send({ type: 'load', id: model.id, weights, library, endings: ENDINGS, window: TAB_WINDOW })
  loaded = model.id
  markHere(model.id)
}

let ending: AbortController | null = null

/** Gets a model onto this computer. It goes on when the settings are closed. Whoever asks first waits for it. */
export async function download(id: string): Promise<void> {
  stopDownload()
  const mine = (ending = new AbortController())
  setStatus({ getting: id, phase: 'fetch', part: 0 })
  try {
    await prepare(id, mine.signal)
  } finally {
    if (ending === mine) {
      ending = null
      setStatus({ getting: null })
    }
  }
}

export const stopDownload = () => ending?.abort()

/** Loads a model and nothing else. Stopping keeps what has arrived. */
function prepare(id: string, signal: AbortSignal): Promise<void> {
  const model = tabModel(id)
  if (!model) return Promise.reject(new LocalError('That model is not offered any more. Pick another one in the settings.', 'gone'))
  return inTurn(async () => {
    const left = await space()
    if (left !== null && left < model.size * 1.05) throw new LocalError(`This browser has ${gigabytes(Math.max(left, 0))} left for the site, and ${model.name} takes ${gigabytes(model.size)}.`)
    // Without this the browser may throw the model out to make room for other sites.
    void navigator.storage?.persist?.().catch(() => undefined)
    const stop = () => {
      const error = new DOMException('Stopped', 'AbortError')
      for (const { reject } of waiting.values()) reject(error)
      waiting.clear()
      closeTab()
    }
    signal.addEventListener('abort', stop, { once: true })
    try {
      await load(model)
    } catch (error) {
      throw explained(error, model)
    } finally {
      signal.removeEventListener('abort', stop)
      setStatus({ phase: 'idle', part: null })
    }
  }, signal)
}

export function askTab(id: string, request: LocalRequest): Promise<LocalAnswer> {
  const model = tabModel(id)
  if (!model) return Promise.reject(new LocalError('That model is not offered any more. Pick another one in the settings.', 'gone'))
  const { signal } = request
  return inTurn(async () => {
    const stop = () => worker?.postMessage({ type: 'stop' } satisfies ToWorker)
    try {
      await load(model)
      if (signal?.aborted) throw new DOMException('Stopped', 'AbortError')
      signal?.addEventListener('abort', stop, { once: true })
      setStatus({ phase: 'read', part: 0, text: '' })
      const { messages, maxTokens, temperature = 0.2, grammar, json } = request
      const { text } = await send({ type: 'ask', messages, maxTokens, temperature, grammar, json }, request.onText)
      return { text: text.trim(), model: model.name }
    } catch (error) {
      throw explained(error, model)
    } finally {
      signal?.removeEventListener('abort', stop)
    }
  }, signal)
}
