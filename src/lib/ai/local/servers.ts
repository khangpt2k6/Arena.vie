/** Finds the programs on this computer that run models, and what each one has. */
import { permission, reach } from './reach'
import { LocalError } from './types'
import type { LocalModel } from './types'

export type AppKey = 'ollama' | 'lmstudio' | 'llamacpp' | 'other'

export interface App {
  key: AppKey
  name: string
  baseUrl: string
}

export const APPS: App[] = [
  { key: 'ollama', name: 'Ollama', baseUrl: 'http://127.0.0.1:11434' },
  { key: 'lmstudio', name: 'LM Studio', baseUrl: 'http://127.0.0.1:1234' },
  { key: 'llamacpp', name: 'llama.cpp', baseUrl: 'http://127.0.0.1:8080' },
]

export type Seen =
  | { app: App; state: 'ready'; models: LocalModel[] }
  /** It answers and has no model that can chat. */
  | { app: App; state: 'empty' }
  /** It answers other programs and not this site. */
  | { app: App; state: 'refused' }
  | { app: App; state: 'silent' }

const text = (value: unknown): string => (typeof value === 'string' ? value : '')
const size = (value: unknown): number | undefined => (typeof value === 'number' && value > 0 ? value : undefined)
const list = (value: unknown): Record<string, unknown>[] => (Array.isArray(value) ? value.filter((entry) => typeof entry === 'object' && entry !== null) : [])
const inside = (value: unknown): Record<string, unknown> => (typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : {})

/** Models that turn text into numbers cannot chat. */
const NO_CHAT = /embed|bge-|minilm|rerank|whisper/i

/** `qwen3.5:4b-instruct-q4_K_M` reads as `qwen3.5 4b`. The rest is in the tooltip. */
export function plainName(id: string): string {
  const file = id.replace(/\\/g, '/').split('/').pop()!.replace(/\.gguf$/i, '')
  return file
    .replace(/:latest$/, '')
    .replace(/[-_.:](?:q\d\w*|f16|bf16|fp16|instruct|it|chat|gguf|mlx|\dbit)(?=[-_.:]|$)/gi, '')
    .replace(/:/g, ' ')
}

async function ollama(app: App, body: Record<string, unknown>): Promise<LocalModel[]> {
  return list(body.models)
    // What runs in Ollama's cloud is not on this computer.
    .filter((entry) => !entry.remote_host && !entry.remote_model && !/[:-]cloud$/.test(text(entry.name)))
    .filter((entry) => !NO_CHAT.test(`${text(entry.name)} ${text(inside(entry.details).family)}`))
    .map((entry) => ({ engine: 'ollama', id: text(entry.name), name: plainName(text(entry.name)), app: app.name, baseUrl: app.baseUrl, size: size(entry.size) }))
}

function lmstudio(app: App, body: Record<string, unknown>): LocalModel[] {
  return list(body.models)
    .filter((entry) => entry.type === 'llm')
    .map((entry): LocalModel => {
      const loaded = list(entry.loaded_instances)[0]
      const holds = size(inside(loaded?.config).context_length)
      const thinking = inside(inside(entry.capabilities).reasoning).allowed_options
      return {
        engine: 'lmstudio',
        id: loaded ? text(loaded.id) || text(entry.key) : text(entry.key),
        name: text(entry.display_name) || plainName(text(entry.key)),
        app: app.name,
        baseUrl: app.baseUrl,
        size: size(entry.size_bytes),
        limit: size(entry.max_context_length),
        ...(holds ? { holds } : {}),
        ...(Array.isArray(thinking) ? { thinks: thinking.includes('off') ? 'off' : 'always' } : {}),
      }
    })
}

function openai(app: App, body: Record<string, unknown>): LocalModel[] {
  return list(body.data)
    .filter((entry) => !NO_CHAT.test(text(entry.id)))
    .map((entry) => ({
      engine: app.key === 'llamacpp' ? 'llamacpp' : 'openai',
      id: text(entry.id),
      name: plainName(text(entry.id)),
      app: app.name,
      baseUrl: app.baseUrl,
      size: size(inside(entry.meta).size),
    }))
}

/** What the program at an address has, or a LocalError on why it cannot be asked. */
export async function modelsOf(app: App, patience?: number, signal?: AbortSignal): Promise<LocalModel[]> {
  const ask = async (path: string) => {
    const response = await reach(`${app.baseUrl}${path}`, { patience, signal })
    return response.ok ? inside(await response.json().catch(() => null)) : null
  }
  if (app.key === 'ollama') {
    const body = await ask('/api/tags')
    if (body) return ollama(app, body)
  }
  if (app.key === 'lmstudio') {
    const body = await ask('/api/v1/models')
    if (body?.models) return lmstudio(app, body)
  }
  // Older versions of LM Studio, llama.cpp and everything else speak this one.
  const body = await ask('/v1/models')
  if (!body?.data) throw new LocalError('Something answers there, but not with a list of models.', 'silent')
  const models = openai(app, body)
  if (app.key !== 'llamacpp' || !models.length) return models
  // It holds what it was started with, for all of its slots together.
  const holds = size(inside((await ask('/props').catch(() => null))?.default_generation_settings).n_ctx)
  return models.map((model) => ({ ...model, ...(holds ? { holds } : {}) }))
}

/** What only the program knows about the model that was picked. The list of models leaves it out. */
export async function learn(model: LocalModel): Promise<LocalModel> {
  if (model.engine !== 'ollama') return model
  try {
    const response = await reach(`${model.baseUrl}/api/show`, { body: { model: model.id }, patience: 8_000 })
    const body = inside(await response.json())
    const limit = Object.entries(inside(body.model_info)).find(([key]) => key.endsWith('.context_length'))?.[1]
    const values = inside(body.thinking).values
    // Models that never think list no way to, or only `false`.
    const thinks = Array.isArray(values) && values.some((value) => value !== false) ? (values.includes(false) ? 'off' : 'always') : undefined
    return { ...model, ...(size(limit) ? { limit: size(limit) } : {}), ...(thinks ? { thinks } : {}) }
  } catch {
    return model
  }
}

async function look(app: App, patience: number): Promise<Seen> {
  try {
    const models = await modelsOf(app, patience)
    return models.length ? { app, state: 'ready', models } : { app, state: 'empty' }
  } catch (error) {
    if (error instanceof LocalError && error.kind === 'blocked') throw error
    // Any page may ask llama.cpp, so whatever turns us away on its port is some other program.
    const refused = error instanceof LocalError && error.kind === 'refused' && app.key !== 'llamacpp'
    return { app, state: refused ? 'refused' : 'silent' }
  }
}

/**
 * Asks each program at the port it has by default. Call it from a click: the
 * browser may ask the person first, and that question should not come out of
 * nowhere.
 */
export async function lookAround(apps: App[] = APPS): Promise<Seen[]> {
  const before = await permission()
  if (before === 'denied') throw new LocalError('This browser does not let the site reach programs on your computer.', 'blocked')
  // While the browser's question is up nothing answers, and that is no reason to give up.
  const seen = await Promise.all(apps.map((app) => look(app, before === 'granted' ? 5_000 : 90_000)))
  // Asked and closed without an answer: nothing was reached, and it was not for lack of a program.
  if (before === 'prompt' && seen.every((entry) => entry.state === 'silent') && (await permission()) === 'prompt') {
    throw new LocalError('The browser asked whether this site may reach programs on your computer and got no yes.', 'blocked')
  }
  return seen
}

/** An address somebody typed: "8000", "localhost:8000" or the whole thing, with or without /v1. */
export function appAt(typed: string): App | null {
  const trimmed = typed.trim().replace(/\/+$/, '').replace(/\/v1$/, '')
  const url = /^\d{2,5}$/.test(trimmed) ? `http://127.0.0.1:${trimmed}` : /^https?:\/\//.test(trimmed) ? trimmed : `http://${trimmed}`
  try {
    const { protocol, hostname, port, host } = new URL(url)
    if (protocol !== 'http:' || !['localhost', '127.0.0.1'].includes(hostname) || !port) return null
    return { key: 'other', name: host.replace('127.0.0.1', 'localhost'), baseUrl: `http://${host}` }
  } catch {
    return null
  }
}

export interface Fix {
  /** Where to type or click. */
  where: string
  /** A line to paste, where there is one. */
  line?: string
}

/** How to make a program answer this site, on the system the person is on. */
export function fixFor(app: App, origin: string, platform = navigator.userAgent): Fix[] {
  if (app.key === 'lmstudio') return [{ where: 'In LM Studio, open Developer, then Server Settings, and switch on Enable CORS. Any site you allow in the browser can ask it then.' }]
  if (/Windows/i.test(platform)) {
    return [{ where: 'Run this in a terminal. Then quit Ollama from the icon by the clock and start it again.', line: `setx OLLAMA_ORIGINS "${origin}"` }]
  }
  if (/Mac/i.test(platform)) {
    return [{ where: 'Run this in Terminal. Then quit Ollama from the menu bar and open it again.', line: `launchctl setenv OLLAMA_ORIGINS "${origin}"` }]
  }
  return [{ where: 'Stop Ollama and start it like this.', line: `OLLAMA_ORIGINS="${origin}" ollama serve` }]
}
