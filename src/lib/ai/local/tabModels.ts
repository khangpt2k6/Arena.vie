/**
 * The models this tab can run on the graphics card, and what is known about
 * them without loading the engine: how big they are and whether they are on
 * this computer already.
 *
 * Every file is asked for at one exact commit, so nobody can change what a
 * browser runs without a change here.
 */
import type { LocalModel } from './types'

const HOME = 'https://huggingface.co/mlc-ai'
const LIBRARIES = 'https://raw.githubusercontent.com/mlc-ai/binary-mlc-llm-libs/031aa891fe09882276f106a580f29161fc1968e2/web-llm-models/v0_2_87/base'

interface Build {
  weights: string
  library: string
}

export interface TabModel {
  id: string
  name: string
  /** What to download. */
  size: number
  /** Graphics memory it needs with a round in it. */
  memory: number
  about: string
  /** For cards that count in 16 bit, and for those that do not. */
  half: Build
  full: Build
}

const build = (name: string, commit: string): Build => ({ weights: `${HOME}/${name}-MLC/resolve/${commit}/`, library: `${LIBRARIES}/${name}_cs1k-webgpu.wasm` })

export const TAB_MODELS: TabModel[] = [
  {
    id: 'qwen3.5-4b',
    name: 'Qwen3.5 4B',
    size: 2.39e9,
    memory: 4.5e9,
    about: 'Solves some stages by itself.',
    half: build('Qwen3.5-4B-q4f16_1', '44b42469f9e192814bfd90440e3b377d89ba7a13'),
    full: build('Qwen3.5-4B-q4f32_1', 'ce39652c7b493d59331e40ef9c7a87de5a47abe3'),
  },
  {
    id: 'qwen3.5-2b',
    name: 'Qwen3.5 2B',
    size: 1.08e9,
    memory: 2.6e9,
    about: 'Good for questions, too small to fix much alone.',
    half: build('Qwen3.5-2B-q4f16_1', 'dd74e9c8a20c4546df85c844103bff87b6dcacad'),
    full: build('Qwen3.5-2B-q4f32_1', 'd835e5c41aa56174d915e8a3940cde599d3f5a30'),
  },
]

/** The tokens that end an answer of this family. */
export const ENDINGS = [248046, 248044]

export const tabModel = (id: string) => TAB_MODELS.find((model) => model.id === id)

export const asLocal = (model: TabModel): LocalModel => ({ engine: 'tab', id: model.id, name: model.name, size: model.size })

export interface Card {
  /** Why no model can run here, in one sentence, or null. */
  why: string | null
  /** Whether it counts in 16 bit, which halves the memory. */
  half: boolean
}

interface Adapter {
  features: Set<string>
  info?: { isFallbackAdapter?: boolean; vendor?: string; architecture?: string }
  isFallbackAdapter?: boolean
}

let card: Promise<Card> | null = null

/** What the graphics card of this computer can do for a page. */
export function graphics(): Promise<Card> {
  card ??= (async () => {
    const no = (why: string): Card => ({ why, half: false })
    const { gpu } = navigator as unknown as { gpu?: { requestAdapter(options?: object): Promise<Adapter | null> } }
    if (!gpu) return no('This browser cannot reach the graphics card. Chrome and Edge can.')
    const adapter = await gpu.requestAdapter({ powerPreference: 'high-performance' }).catch(() => null)
    if (!adapter || adapter.isFallbackAdapter || adapter.info?.isFallbackAdapter) return no('There is no graphics card here that a page can use.')
    return { why: null, half: adapter.features.has('shader-f16') }
  })()
  return card
}

export const buildFor = (model: TabModel, half: boolean) => (half ? model.half : model.full)

const STORE = 'webllm/model'
const DONE_KEY = 'oop-arena.local-models'

function finished(): string[] {
  try {
    const saved = JSON.parse(localStorage.getItem(DONE_KEY) ?? '[]') as unknown
    return Array.isArray(saved) ? saved.filter((entry) => typeof entry === 'string') : []
  } catch {
    return []
  }
}

function remember(ids: string[]): void {
  try {
    localStorage.setItem(DONE_KEY, JSON.stringify([...new Set(ids)]))
  } catch {
    /* Blocked. It is asked again next time, and the files are there all the same. */
  }
}

export const markHere = (id: string) => remember([...finished(), id])

/** The files of a model the browser holds right now. */
async function files(model: TabModel): Promise<{ store: Cache; keys: Request[] } | null> {
  try {
    if (!(await caches.has(STORE))) return null
    const store = await caches.open(STORE)
    const homes = [model.half.weights, model.full.weights]
    return { store, keys: (await store.keys()).filter((key) => homes.some((home) => key.url.startsWith(home))) }
  } catch {
    return null
  }
}

/** `part` when a download was stopped on the way. The browser may also have thrown a model out to make room. */
export async function whereIs(model: TabModel): Promise<'here' | 'part' | 'away'> {
  const count = (await files(model))?.keys.length ?? 0
  if (!count) return 'away'
  return finished().includes(model.id) ? 'here' : 'part'
}

export async function forget(model: TabModel): Promise<void> {
  remember(finished().filter((id) => id !== model.id))
  const found = await files(model)
  if (found) await Promise.all(found.keys.map((key) => found.store.delete(key)))
}

/** Bytes this site may still store, where the browser says. */
export async function space(): Promise<number | null> {
  try {
    const { quota, usage } = await navigator.storage.estimate()
    return quota === undefined ? null : quota - (usage ?? 0)
  } catch {
    return null
  }
}
