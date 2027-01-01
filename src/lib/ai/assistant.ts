/**
 * Talking to the assistant in an AI-assisted round.
 *
 * Three ways in. With a key of their own, a solver's browser calls any OpenAI
 * compatible endpoint directly (OpenRouter by default, which has free models
 * and allows browser calls). Without one, the `ai-assist` edge function calls
 * it on the server's key. Both stream server-sent events in the same format,
 * so one parser reads either. The third is a model on the solver's own
 * computer, in `./local`, which is loaded when one is picked.
 *
 * The key is kept in this browser's localStorage and sent only to the endpoint
 * the solver typed. It never goes to Supabase.
 */
import { ASSIST_LIMITS, routeModels, upstreamBody } from '../../../supabase/functions/_shared/assistant'
import type { AssistMessage, AssistRequest, ToolCall } from '../../../supabase/functions/_shared/assistant'
import { supabase } from '../supabase'
import type { LocalModel } from './local/types'

export type { AssistMessage, AssistRequest, ToolCall }
export { ASSIST_LIMITS }

export interface AiSettings {
  /** On the site's key, on the solver's own, or on their computer. */
  mode: 'server' | 'custom' | 'local'
  baseUrl: string
  apiKey: string
  model: string
  /** The model on this computer that was picked last. */
  local?: LocalModel
}

// Under the pre-rename prefix every other key in the app keeps.
const SETTINGS_KEY = 'oop-arena.ai-settings'
const CHAT_PREFIX = 'oop-arena.ai-chat.v1:'

export const DEFAULT_SETTINGS: AiSettings = {
  mode: 'server',
  baseUrl: 'https://openrouter.ai/api/v1',
  apiKey: '',
  model: 'openrouter/auto',
}

export function loadAiSettings(): AiSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY)
    if (!raw) return { ...DEFAULT_SETTINGS }
    return { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<AiSettings>) }
  } catch {
    return { ...DEFAULT_SETTINGS }
  }
}

export function saveAiSettings(settings: AiSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
  } catch {
    /* Site data blocked. The settings last for this visit only. */
  }
}

export const NOT_SAFE = 'The endpoint has to start with https, or your key would travel in the clear.'

/** Whether a key may go to this address: over https, or to a program on this computer. */
export function isSafeEndpoint(url: string): boolean {
  try {
    const { protocol, hostname } = new URL(url.trim())
    return protocol === 'https:' || (protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(hostname))
  } catch {
    return false
  }
}

/** Whether a request can go anywhere with these settings, and if not, why. */
export function aiReadiness(settings: AiSettings, signedIn: boolean): string | null {
  if (settings.mode === 'local') return settings.local ? null : 'Pick a model on this computer in the settings.'
  if (settings.mode === 'custom') {
    if (!settings.apiKey.trim()) return 'Add your API key in the settings.'
    if (!settings.baseUrl.trim() || !settings.model.trim()) return 'Fill in the endpoint and the model in the settings.'
    if (!isSafeEndpoint(settings.baseUrl)) return NOT_SAFE
    return null
  }
  if (!supabase) return 'This build has no server for the assistant. Pick a model on this computer, or add your own key in the settings.'
  if (!signedIn) return 'Sign in to use the server assistant, or run a model on this computer.'
  return null
}

export function loadChat(slug: string): AssistMessage[] {
  try {
    const raw = localStorage.getItem(CHAT_PREFIX + slug)
    const parsed = raw ? (JSON.parse(raw) as unknown) : []
    return Array.isArray(parsed)
      ? parsed.filter(
          (entry): entry is AssistMessage =>
            typeof entry === 'object' &&
            entry !== null &&
            (entry.role === 'user' || entry.role === 'assistant') &&
            typeof entry.content === 'string',
        )
      : []
  } catch {
    return []
  }
}

export function saveChat(slug: string, messages: AssistMessage[]): void {
  try {
    if (messages.length === 0) localStorage.removeItem(CHAT_PREFIX + slug)
    else localStorage.setItem(CHAT_PREFIX + slug, JSON.stringify(messages.slice(-60)))
  } catch {
    /* Full or blocked. The chat still works, it just will not survive a reload. */
  }
}

/** Why there is no answer, in words that say what to do next. */
export class AssistError extends Error {
  constructor(
    message: string,
    /** What the endpoint answered with, 0 when nothing was sent. */
    readonly status = 0,
    /** Which of our server's limits was hit: minute, day, site or off. */
    readonly code?: string,
    /** When that limit is over, as an ISO time. */
    readonly resetAt?: string,
    /** What went wrong and nothing else, for a page with buttons for the rest. */
    readonly brief = message,
  ) {
    super(message)
    this.name = 'AssistError'
  }
}

/** What went wrong in one or two sentences, whatever was thrown. */
export function briefly(error: unknown): string {
  if (error instanceof AssistError) return error.brief
  // What fetch throws when nothing answered, in each browser's words.
  if (error instanceof TypeError && /fetch|network|load failed/i.test(error.message)) return 'No answer. Check your connection and try again.'
  return error instanceof Error ? error.message : String(error)
}

/** Whether the same request would be turned down for the rest of the day. */
export function isOver(error: unknown): boolean {
  return error instanceof AssistError && ['day', 'site', 'off'].includes(error.code ?? '')
}

const LIMITS: Record<string, string> = {
  minute: 'Too many calls in one minute.',
  day: "You have used today's AI allowance.",
  site: 'The site has used its AI budget for today.',
  off: 'The server assistant is switched off for now.',
}

/** What still works at a limit. Only the AI rounds have Rook. */
function wayOut(kind: AssistRequest['kind']): string {
  if (kind === 'agent') return 'Rook needs no key, and a model on this computer or your own key still work. All of them are in the settings.'
  if (!kind) return 'A model on this computer or your own key still work, both in the settings. Rook, in the Agent tab, needs neither.'
  return `A model on this computer or your own key still work: pick one in the ${kind === 'coach' || kind === 'design' ? '' : 'assistant '}settings.`
}

/** The error in a failed response, whichever shape the endpoint used. */
export async function readError(response: Response, request: AssistRequest, settings: AiSettings): Promise<AssistError> {
  const { status } = response
  const body = (await response.json().catch(() => null)) as {
    error?: string | { message?: string }
    code?: string
    resetAt?: string
  } | null
  // Another endpoint may send a code as well, and mean something else by it.
  if (settings.mode === 'server' && body?.code && LIMITS[body.code]) {
    const { code, resetAt } = body
    const time = resetAt && new Date(resetAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
    if (code === 'minute') {
      const wait = `${LIMITS[code]} Send again in ${response.headers.get('retry-after') ?? 60} seconds.`
      return new AssistError(wait, status, code, resetAt)
    }
    const brief = `${LIMITS[code]}${time ? ` It resets at ${time}.` : ''}`
    return new AssistError(`${brief} ${wayOut(request.kind)}`, status, code, resetAt, brief)
  }
  // What a provider says about our key is for our log, whatever the server passed on.
  if (settings.mode === 'server' && status >= 500) {
    const brief = "The site's model is not answering right now."
    return new AssistError(`${brief} ${wayOut(request.kind)}`, status, undefined, undefined, brief)
  }
  const said = typeof body?.error === 'string' ? body.error : body?.error?.message
  if (said) return new AssistError(said, status)
  if (status === 401) return new AssistError('The key was rejected.', status)
  if (status === 404) return new AssistError('Not found. Is the endpoint right, and is the function deployed?', status)
  if (status === 429) return new AssistError('Rate limited. Wait a moment and send again.', status)
  return new AssistError(`The assistant failed (${status}).`, status)
}

/**
 * The models a solver's own key tries, in order: "auto" on OpenAI follows the
 * same per-kind routes as the server, and a comma separated list is a
 * fallback chain. Anything else is one model.
 */
export function customModels(baseUrl: string, model: string, request: AssistRequest): string[] {
  const typed = model.trim()
  if (typed.toLowerCase() === 'auto' && /api\.openai\.com/i.test(baseUrl)) return routeModels(request)
  const list = typed.split(',').map((entry) => entry.trim()).filter(Boolean)
  return list.length ? list : [typed]
}

/**
 * A chat as our server takes it: the newest messages that fit, and only the
 * start of a long one. Without this, one long message would lock the chat
 * until it is cleared.
 */
function fitChat(messages: AssistMessage[]): AssistMessage[] {
  const kept: AssistMessage[] = []
  let chars = 0
  for (const message of messages.slice(-ASSIST_LIMITS.messages).reverse()) {
    const limit = message.role === 'user' ? ASSIST_LIMITS.messageChars : ASSIST_LIMITS.answerChars
    // The newest goes whole. If it is too long, the server says so.
    const content = kept.length ? message.content.slice(0, limit) : message.content
    chars += content.length
    if (kept.length && chars > ASSIST_LIMITS.chatChars) break
    kept.unshift({ ...message, content })
  }
  return kept
}

async function open(request: AssistRequest, settings: AiSettings, signal?: AbortSignal): Promise<Response> {
  if (settings.mode === 'custom') {
    const baseUrl = settings.baseUrl.trim().replace(/\/+$/, '')
    const models = customModels(baseUrl, settings.model, request)
    let response: Response | undefined
    for (const [index, model] of models.entries()) {
      response = await fetch(`${baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${settings.apiKey.trim()}`,
          'Content-Type': 'application/json',
          'X-Title': 'Arena.vie',
        },
        body: JSON.stringify(upstreamBody(baseUrl, model, request)),
        signal,
      })
      // A rejected key fails every model the same way, so only other errors move on.
      if (response.ok || response.status === 401 || response.status === 403 || index === models.length - 1) return response
      await response.body?.cancel().catch(() => undefined)
    }
    return response!
  }
  if (!supabase) throw new AssistError('This build has no server for the assistant.')
  const { data } = await supabase.auth.getSession()
  const token = data.session?.access_token
  if (!token) throw new AssistError('Sign in to use the server assistant.')
  return fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/ai-assist`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      apikey: import.meta.env.VITE_SUPABASE_ANON_KEY as string,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      ...request,
      messages: request.kind === 'agent' ? request.messages : fitChat(request.messages),
      slug: /\/problem\/([\w-]+)/.exec(location.pathname)?.[1],
    }),
    signal,
  })
}

const EMPTY = 'The model sent back an empty answer. Try again, or pick another model.'

async function askLocal(request: AssistRequest, { local }: AiSettings, onText?: (text: string) => void, signal?: AbortSignal) {
  if (!local) throw new AssistError('Pick a model on this computer in the settings.')
  const engine = await import('./local')
  return engine.askLocal(request, local, onText, signal)
}

/**
 * Asks the assistant and streams its answer into `onText`, which receives the
 * whole answer so far each time. Resolves with the model that answered.
 */
export async function streamAssist(
  request: AssistRequest,
  settings: AiSettings,
  onText: (text: string) => void,
  signal?: AbortSignal,
): Promise<{ model: string; text: string }> {
  if (settings.mode === 'local') return askLocal(request, settings, onText, signal)
  const response = await open(request, settings, signal)
  if (!response.ok || !response.body) throw await readError(response, request, settings)

  let model = response.headers.get('x-model') ?? (settings.mode === 'custom' ? settings.model : '')
  let text = ''
  let buffer = ''
  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader()

  const take = (line: string): boolean => {
    // Comments (OpenRouter sends ": PROCESSING" while a model warms up) and blanks.
    if (!line.startsWith('data:')) return false
    const payload = line.slice(5).trim()
    if (payload === '[DONE]') return true
    try {
      const event = JSON.parse(payload) as {
        model?: string
        error?: { message?: string }
        choices?: { delta?: { content?: string } }[]
      }
      if (event.error) throw new AssistError(event.error.message ?? 'The model stopped with an error.', response.status)
      if (event.model) model = event.model
      const delta = event.choices?.[0]?.delta?.content
      if (delta) {
        text += delta
        onText(text)
      }
    } catch (error) {
      if (error instanceof SyntaxError) return false
      throw error
    }
    return false
  }

  for (;;) {
    const { value, done } = await reader.read()
    if (done) break
    buffer += value
    const lines = buffer.split('\n')
    buffer = lines.pop() ?? ''
    for (const line of lines) {
      if (take(line.trim())) {
        await reader.cancel().catch(() => undefined)
        return { model, text }
      }
    }
  }
  if (buffer.trim()) take(buffer.trim())
  if (!text) throw new AssistError(EMPTY, response.status)
  return { model, text }
}

/**
 * Asks for one whole answer, not streamed: an agent step (text, tool calls or
 * both) or a scorecard. Resolves with the model that answered.
 */
export async function completeAssist(
  request: AssistRequest,
  settings: AiSettings,
  signal?: AbortSignal,
): Promise<{ model: string; content: string; toolCalls: ToolCall[] }> {
  if (settings.mode === 'local') {
    const { model, text } = await askLocal(request, settings, undefined, signal)
    return { model, content: text, toolCalls: [] }
  }
  const response = await open(request, settings, signal)
  if (!response.ok) throw await readError(response, request, settings)
  const body = (await response.json().catch(() => null)) as {
    model?: string
    error?: { message?: string }
    choices?: { message?: { content?: string | null; tool_calls?: ToolCall[] } }[]
  } | null
  if (!body) throw new AssistError('The model sent back something that is not JSON.', response.status)
  if (body.error) throw new AssistError(body.error.message ?? 'The model stopped with an error.', response.status)
  const message = body.choices?.[0]?.message
  const content = message?.content ?? ''
  const toolCalls = (message?.tool_calls ?? []).filter((call) => call.type === 'function')
  if (!content && toolCalls.length === 0) throw new AssistError(EMPTY, response.status)
  const model = body.model ?? response.headers.get('x-model') ?? (settings.mode === 'custom' ? settings.model : '')
  return { model, content, toolCalls }
}
