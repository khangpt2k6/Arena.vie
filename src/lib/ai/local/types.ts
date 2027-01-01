/**
 * Models that run on the solver's own computer: on the graphics card inside
 * this tab, or in a program that listens on localhost.
 */

export type LocalEngine = 'tab' | 'ollama' | 'lmstudio' | 'llamacpp' | 'openai'

export interface LocalModel {
  engine: LocalEngine
  /** What the engine calls it. */
  id: string
  /** What a person calls it: "Qwen3.5 4B". */
  name: string
  /** The program it was found in: "Ollama". Absent in this tab. */
  app?: string
  /** Where that program listens, without a path. */
  baseUrl?: string
  /** Bytes, on disk or to download. */
  size?: number
  /** The most tokens it can hold, when the program says. */
  limit?: number
  /** How many it was loaded to hold, if it is loaded. */
  holds?: number
  /** Whether it thinks before it answers, and whether that can be switched off. */
  thinks?: 'off' | 'always'
}

export interface LocalMessage {
  role: 'system' | 'user' | 'assistant'
  content: string
}

export interface LocalRequest {
  messages: LocalMessage[]
  maxTokens: number
  /** The form of the answer, as a grammar. Engines that take none ignore it. */
  grammar?: string
  /** Whether the answer has to be one JSON object. */
  json?: boolean
  temperature?: number
  signal?: AbortSignal
  /** The whole answer so far, each time it grows. */
  onText?: (text: string) => void
}

export interface LocalAnswer {
  text: string
  model: string
}

/** Thrown with words that say what to do next. */
export class LocalError extends Error {
  constructor(
    message: string,
    /** The program is there and turns this site away, or the browser does. */
    readonly kind: 'failed' | 'silent' | 'refused' | 'blocked' | 'gone' = 'failed',
  ) {
    super(message)
    this.name = 'LocalError'
  }
}

export const gigabytes = (bytes: number) => {
  const size = bytes / 1e9
  return size >= 0.95 ? `${size.toFixed(1)} GB` : `${Math.max(1, Math.round(bytes / 1e6))} MB`
}
