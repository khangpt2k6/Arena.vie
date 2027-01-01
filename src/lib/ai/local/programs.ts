/** Asks a program on this computer, each in its own language, and streams what it writes. */
import { inCircles } from './circles'
import { reach } from './reach'
import { setStatus } from './status'
import { LocalError } from './types'
import type { LocalAnswer, LocalModel, LocalRequest } from './types'

/** Thinking that cannot be switched off is written before the answer and counts as part of it. */
const THINKING_ROOM = 3_000

type Body = NonNullable<Response['body']>

async function* linesOf(body: Body): AsyncGenerator<string> {
  const reader = body.pipeThrough(new TextDecoderStream()).getReader()
  let buffer = ''
  try {
    for (;;) {
      const { value, done } = await reader.read()
      if (done) break
      buffer += value
      const lines = buffer.split('\n')
      buffer = lines.pop() ?? ''
      for (const line of lines) if (line.trim()) yield line.trim()
    }
    if (buffer.trim()) yield buffer.trim()
  } finally {
    // Leaving early closes the line, and that is how these programs hear that nobody wants the rest.
    await reader.cancel().catch(() => undefined)
  }
}

type Json = Record<string, unknown>
const inside = (value: unknown): Json => (typeof value === 'object' && value !== null ? (value as Json) : {})

/** The error in an answer, whichever of the two shapes it has. */
function errorIn(value: unknown): string | null {
  const { error } = inside(value)
  if (typeof error === 'string') return error
  const { message } = inside(error)
  return typeof message === 'string' ? message : null
}

async function checked(response: Response, model: LocalModel): Promise<Body> {
  if (response.ok && response.body) return response.body
  const said = errorIn(await response.json().catch(() => null))
  if (response.status === 404) throw new LocalError(`${model.app} does not have ${model.name} any more. Pick another model in the settings.`, 'gone')
  throw new LocalError(said ? `${model.app}: ${said}` : `${model.app} failed (${response.status}).`)
}

/** What was written so far, handed on as it grows, with the thinking left out. */
function collector({ onText }: LocalRequest) {
  let raw = ''
  let text = ''
  return {
    add(piece: string) {
      if (!piece) return
      raw += piece
      text = raw.replace(/<think>[\s\S]*?(<\/think>\s*|$)/g, '').trimStart()
      setStatus({ phase: 'write', part: null, text })
      if (text) onText?.(text)
    },
    get text() {
      return text
    },
    /** Nothing new will come. Leaving the loop closes the line. */
    get stuck() {
      return inCircles(text)
    },
  }
}

const rate = (tokens: unknown, nanoseconds: unknown) =>
  typeof tokens === 'number' && typeof nanoseconds === 'number' && tokens > 20 && nanoseconds > 0 ? tokens / (nanoseconds / 1e9) : null

async function ollama(model: LocalModel, request: LocalRequest, window: number): Promise<LocalAnswer> {
  const written = collector(request)
  const response = await reach(`${model.baseUrl}/api/chat`, {
    signal: request.signal,
    body: {
      model: model.id,
      messages: request.messages,
      stream: true,
      think: false,
      keep_alive: '30m',
      ...(request.json ? { format: 'json' } : {}),
      // Left alone it holds 4,000 tokens on most computers and drops the start of what is longer, without a word.
      options: { num_ctx: window, num_predict: request.maxTokens + (model.thinks === 'always' ? THINKING_ROOM : 0), temperature: request.temperature ?? 0.2 },
    },
  })
  for await (const line of linesOf(await checked(response, model))) {
    const event = inside(JSON.parse(line))
    const wrong = errorIn(event)
    if (wrong) throw new LocalError(`Ollama: ${wrong}`)
    const { content } = inside(event.message)
    if (typeof content === 'string') written.add(content)
    if (written.stuck) break
    if (event.done) {
      const reads = rate(event.prompt_eval_count, event.prompt_eval_duration)
      const writes = rate(event.eval_count, event.eval_duration)
      setStatus({ ...(reads ? { reads } : {}), ...(writes ? { writes } : {}) })
    }
  }
  return { text: written.text, model: model.name }
}

/**
 * LM Studio keeps the conversation itself and takes only what is new. So it is
 * remembered which of its answers a conversation got as far as.
 */
const threads = new Map<string, string>()
const threadOf = (model: LocalModel, messages: LocalRequest['messages']) => JSON.stringify([model.id, ...messages.map(({ role, content }) => [role, content.trim()])])

async function lmstudio(model: LocalModel, request: LocalRequest, window: number): Promise<LocalAnswer> {
  const written = collector(request)
  const { messages } = request
  const earlier = threads.get(threadOf(model, messages.slice(0, -1)))
  const system = messages.filter((message) => message.role === 'system').map((message) => message.content)
  const talk = messages.filter((message) => message.role !== 'system')
  // A conversation it has never seen goes in as one text.
  const whole = talk.length > 1 ? `${talk.slice(0, -1).map((message) => `${message.role === 'user' ? 'Me' : 'You'}: ${message.content}`).join('\n\n')}\n\nMe: ${talk.at(-1)!.content}` : talk[0].content
  const response = await reach(`${model.baseUrl}/api/v1/chat`, {
    signal: request.signal,
    body: {
      model: model.id,
      input: earlier ? messages.at(-1)!.content : whole,
      ...(system.length ? { system_prompt: system.join('\n\n') } : {}),
      ...(earlier ? { previous_response_id: earlier } : {}),
      stream: true,
      store: true,
      temperature: request.temperature ?? 0.2,
      max_output_tokens: request.maxTokens + (model.thinks === 'always' ? THINKING_ROOM : 0),
      ...(model.thinks === 'off' ? { reasoning: 'off' } : {}),
      // A loaded model keeps the size it was loaded with.
      ...(model.holds ? {} : { context_length: window }),
    },
  })
  let id = ''
  for await (const line of linesOf(await checked(response, model))) {
    if (!line.startsWith('data:')) continue
    const event = inside(JSON.parse(line.slice(5)))
    if (event.type === 'error') throw new LocalError(`LM Studio: ${errorIn(event) ?? 'it stopped with an error.'}`)
    if (event.type === 'model_load.progress') setStatus({ phase: 'load', part: Number(event.progress) })
    if (event.type === 'prompt_processing.progress') setStatus({ phase: 'read', part: Number(event.progress) })
    if (event.type === 'message.delta' && typeof event.content === 'string') written.add(event.content)
    if (written.stuck) break
    if (event.type === 'chat.end') {
      const result = inside(event.result)
      const speed = inside(result.stats).tokens_per_second
      if (typeof speed === 'number') setStatus({ writes: speed })
      if (typeof result.response_id === 'string') id = result.response_id
    }
  }
  if (id) {
    threads.set(threadOf(model, [...messages, { role: 'assistant', content: written.text }]), id)
    if (threads.size > 40) threads.delete(threads.keys().next().value!)
  }
  return { text: written.text, model: model.name }
}

/** Everything that speaks the OpenAI way: llama.cpp, older LM Studio, and whatever else listens on localhost. */
async function openai(model: LocalModel, request: LocalRequest): Promise<LocalAnswer> {
  const written = collector(request)
  const plain: Json = {
    model: model.id,
    messages: request.messages,
    stream: true,
    temperature: request.temperature ?? 0.2,
    max_tokens: request.maxTokens,
  }
  const extras: Json = {
    chat_template_kwargs: { enable_thinking: false },
    ...(model.engine === 'llamacpp' ? { return_progress: true, ...(request.grammar ? { grammar: request.grammar } : {}) } : {}),
    ...(request.json ? { response_format: { type: 'json_object' } } : {}),
  }
  const url = `${model.baseUrl}/v1/chat/completions`
  let response = await reach(url, { signal: request.signal, body: { ...plain, ...extras } })
  // Some servers turn down a field they do not know.
  if (response.status === 400 || response.status === 422) response = await reach(url, { signal: request.signal, body: plain })
  for await (const line of linesOf(await checked(response, model))) {
    if (!line.startsWith('data:')) continue
    const payload = line.slice(5).trim()
    if (payload === '[DONE]') break
    const event = inside(JSON.parse(payload))
    const wrong = errorIn(event)
    if (wrong) throw new LocalError(`${model.app}: ${wrong}`)
    const { total, processed } = inside(event.prompt_progress)
    if (typeof total === 'number' && typeof processed === 'number' && total > 0) setStatus({ phase: 'read', part: processed / total })
    const { content } = inside(inside((event.choices as unknown[] | undefined)?.[0]).delta)
    if (typeof content === 'string') written.add(content)
    if (written.stuck) break
    const { prompt_per_second: reads, predicted_per_second: writes, prompt_n: read } = inside(event.timings)
    if (typeof writes === 'number') setStatus({ writes, ...(typeof reads === 'number' && Number(read) > 200 ? { reads } : {}) })
  }
  return { text: written.text, model: model.name }
}

export function askProgram(model: LocalModel, request: LocalRequest, window: number): Promise<LocalAnswer> {
  setStatus({ phase: 'read', part: null, text: '' })
  if (model.engine === 'ollama') return ollama(model, request, window)
  if (model.engine === 'lmstudio') return lmstudio(model, request, window)
  return openai(model, request)
}
