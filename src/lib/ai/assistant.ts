/**
 * Talking to the assistant in an AI-assisted round.
 *
 * Two ways in. With a key of their own, a solver's browser calls any OpenAI
 * compatible endpoint directly (OpenRouter by default, which has free models
 * and allows browser calls). Without one, the `ai-assist` edge function calls
 * it on the server's key. Both stream server-sent events in the same format,
 * so one parser reads either.
 *
 * The key is kept in this browser's localStorage and sent only to the endpoint
 * the solver typed. It never goes to Supabase.
 */
import { routeModels, upstreamBody } from '../../../supabase/functions/_shared/assistant'
import type { AssistMessage, AssistRequest, ToolCall } from '../../../supabase/functions/_shared/assistant'
import { supabase } from '../supabase'

export type { AssistMessage, AssistRequest, ToolCall }
export { ASSIST_LIMITS } from '../../../supabase/functions/_shared/assistant'

export interface AiSettings {
  mode: 'server' | 'custom'
  baseUrl: string
  apiKey: string
  model: string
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

/** Whether a request can go anywhere with these settings, and if not, why. */
export function aiReadiness(settings: AiSettings, signedIn: boolean): string | null {
  if (settings.mode === 'custom') {
    if (!settings.apiKey.trim()) return 'Add your API key in the settings.'
    if (!settings.baseUrl.trim() || !settings.model.trim()) return 'Fill in the endpoint and the model in the settings.'
    return null
  }
  if (!supabase) return 'This build has no server for the assistant. Add your own key in the settings.'
  if (!signedIn) return 'Sign in to use the server assistant, or add your own key in the settings.'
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

/** The message an error body carries, whichever shape the endpoint used. */
async function errorText(response: Response): Promise<string> {
  const text = await response.text().catch(() => '')
  try {
    const body = JSON.parse(text) as { error?: string | { message?: string } }
    const message = typeof body.error === 'string' ? body.error : body.error?.message
    if (message) return message
  } catch {
    /* Not JSON. */
  }
  if (response.status === 401) return 'The key was rejected.'
  if (response.status === 404) return 'Not found. Is the endpoint right, and is the function deployed?'
  if (response.status === 429) return 'Rate limited. Wait a moment and send again.'
  return `The assistant failed (${response.status}).`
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
  if (!supabase) throw new Error('This build has no server for the assistant.')
  const { data } = await supabase.auth.getSession()
  const token = data.session?.access_token
  if (!token) throw new Error('Sign in to use the server assistant.')
  return fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/ai-assist`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      apikey: import.meta.env.VITE_SUPABASE_ANON_KEY as string,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(request),
    signal,
  })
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
  const response = await open(request, settings, signal)
  if (!response.ok || !response.body) throw new Error(await errorText(response))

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
      if (event.error) throw new Error(event.error.message ?? 'The model stopped with an error.')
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
  if (!text) throw new Error('The model sent back an empty answer. Try again, or pick another model.')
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
  const response = await open(request, settings, signal)
  if (!response.ok) throw new Error(await errorText(response))
  const body = (await response.json().catch(() => null)) as {
    model?: string
    error?: { message?: string }
    choices?: { message?: { content?: string | null; tool_calls?: ToolCall[] } }[]
  } | null
  if (!body) throw new Error('The model sent back something that is not JSON.')
  if (body.error) throw new Error(body.error.message ?? 'The model stopped with an error.')
  const message = body.choices?.[0]?.message
  const content = message?.content ?? ''
  const toolCalls = (message?.tool_calls ?? []).filter((call) => call.type === 'function')
  if (!content && toolCalls.length === 0) throw new Error('The model sent back an empty answer. Try again, or pick another model.')
  const model = body.model ?? response.headers.get('x-model') ?? (settings.mode === 'custom' ? settings.model : '')
  return { model, content, toolCalls }
}
