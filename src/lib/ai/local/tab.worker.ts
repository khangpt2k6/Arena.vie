/// <reference lib="webworker" />
/**
 * The engine that runs a model on the graphics card. It is five megabytes and
 * keeps a thread busy, so it lives here and is fetched the first time somebody
 * uses it.
 */
import { MLCEngine } from '@mlc-ai/web-llm'
import type { ChatCompletionMessageParam } from '@mlc-ai/web-llm'
import type { LocalMessage } from './types'

export type ToWorker =
  | { type: 'load'; call: number; id: string; weights: string; library: string; endings: number[]; window: number }
  | { type: 'ask'; call: number; messages: LocalMessage[]; maxTokens: number; temperature: number; grammar?: string; json?: boolean }
  | { type: 'stop' }
  /** What is written so far is the answer. */
  | { type: 'enough' }

export type FromWorker =
  | { type: 'progress'; call: number; phase: 'fetch' | 'load' | 'read'; part: number }
  | { type: 'text'; call: number; text: string }
  | { type: 'done'; call: number; text: string; reads?: number; writes?: number }
  | { type: 'failed'; call: number; message: string; stopped: boolean }

const ctx = self as unknown as DedicatedWorkerGlobalScope
const post = (message: FromWorker) => ctx.postMessage(message)

/** The parts of the engine that read the prompt. They are not public, and the version is pinned for it. */
interface Pipeline {
  embedAndForward(data: number[][], length: number): Promise<Tensor>
  getInputData(): Promise<[unknown, number, unknown]>
  device: { sync(): Promise<void> }
  tvm: { detachFromCurrentScope(tensor: Tensor): Tensor }
}

interface Tensor {
  dispose(): void
}

class Stopped extends Error {}

/** The engine writes the thoughts it was told not to have as an empty pair of tags. */
const said = (text: string) => text.replace(/^\s*<think>\s*(?:<\/think>\s*|$)/, '')

const engine = new MLCEngine({ logLevel: 'ERROR' })
let stopped = false
/** The request being worked on, and how much of its prompt is read. */
let current = { call: 0, read: 0, total: 0 }

/** Tokens in the biggest piece. */
const MOST = 256

/**
 * Reads a prompt in pieces the card gets through quickly. In one go a slow one
 * is busy for seconds: the whole screen stands still, and Windows takes the
 * card away. A quick card gets bigger pieces, which is faster there.
 *
 * Every piece comes back with a score for each of 248,320 tokens. Only those of
 * the last one are wanted, so the others are let go at once and not at the end.
 */
function inPieces(pipeline: Pipeline): void {
  const whole = pipeline.embedAndForward.bind(pipeline)
  const input = pipeline.getInputData.bind(pipeline)
  let piece = 128
  pipeline.getInputData = async () => {
    const data = await input()
    current = { ...current, read: 0, total: data[1] }
    return data
  }
  pipeline.embedAndForward = async (data, length) => {
    if (length === 1) return whole(data, length)
    const tokens = data.flat()
    let last!: Tensor
    for (let at = 0; at < tokens.length; ) {
      if (stopped) throw new Stopped()
      const part = tokens.slice(at, at + piece)
      const started = performance.now()
      last = await whole([part], part.length)
      await pipeline.device.sync()
      const took = performance.now() - started
      at += part.length
      if (at < tokens.length) pipeline.tvm.detachFromCurrentScope(last).dispose()
      current.read += part.length
      if (current.total) post({ type: 'progress', call: current.call, phase: 'read', part: current.read / current.total })
      if (part.length === piece) piece = took < 200 ? Math.min(MOST, piece * 2) : took > 2_500 ? Math.max(32, piece / 2) : piece
    }
    return last
  }
}

async function load({ call, id, weights, library, endings, window }: Extract<ToWorker, { type: 'load' }>): Promise<void> {
  engine.setAppConfig({
    model_list: [{ model: weights, model_id: id, model_lib: library, overrides: { max_history_size: 1, conv_config: { stop_token_ids: endings } } }],
  })
  engine.setInitProgressCallback(({ progress, text }) => {
    // Said before it has looked whether the files are here. Neither a download nor a start.
    if (/^Start/.test(text)) return
    const shaders = /^Loading GPU/.test(text)
    // The files first, then the programs for the card, which take a fifth of the time.
    if (/^Fetching/.test(text)) post({ type: 'progress', call, phase: 'fetch', part: progress })
    else post({ type: 'progress', call, phase: 'load', part: shaders ? 0.8 + progress * 0.2 : progress * 0.8 })
  })
  await engine.reload(id, { context_window_size: window })
  const { loadedModelIdToPipeline } = engine as unknown as { loadedModelIdToPipeline: Map<string, Pipeline> }
  for (const pipeline of loadedModelIdToPipeline.values()) inPieces(pipeline)
  post({ type: 'done', call, text: '' })
}

async function ask({ call, messages, maxTokens, temperature, grammar, json }: Extract<ToWorker, { type: 'ask' }>): Promise<void> {
  current = { call, read: 0, total: 0 }
  let text = ''
  let reads: number | undefined
  let writes: number | undefined
  const stream = await engine.chat.completions.create({
    messages: messages as ChatCompletionMessageParam[],
    stream: true,
    stream_options: { include_usage: true },
    temperature,
    max_tokens: maxTokens,
    ...(grammar ? { response_format: { type: 'grammar', grammar } } : json ? { response_format: { type: 'json_object' } } : {}),
    extra_body: { enable_thinking: false },
  })
  for await (const event of stream) {
    const piece = event.choices[0]?.delta?.content
    if (piece) {
      text += piece
      if (said(text)) post({ type: 'text', call, text: said(text) })
    }
    if (event.usage) {
      if (event.usage.prompt_tokens > 200) reads = event.usage.extra.prefill_tokens_per_s
      if (event.usage.completion_tokens > 20) writes = event.usage.extra.decode_tokens_per_s
    }
  }
  if (stopped) throw new Stopped()
  post({ type: 'done', call, text: said(text), reads, writes })
}

ctx.onmessage = async ({ data }: MessageEvent<ToWorker>) => {
  if (data.type === 'stop' || data.type === 'enough') {
    stopped ||= data.type === 'stop'
    void engine.interruptGenerate()
    return
  }
  stopped = false
  try {
    await (data.type === 'load' ? load(data) : ask(data))
  } catch (error) {
    // A prompt that was read half way is no start for the next one.
    if (data.type === 'ask') await engine.resetChat().catch(() => undefined)
    post({ type: 'failed', call: data.call, message: error instanceof Error ? error.message : String(error), stopped: error instanceof Stopped || stopped })
  }
}
