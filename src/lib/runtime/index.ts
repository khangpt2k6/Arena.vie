import { javaRuntime, cppRuntime } from './pendingRuntime'
import { pythonRuntime } from './pythonRuntime'
import type { LanguageId, LanguageRuntime } from './types'

const registry: Record<LanguageId, LanguageRuntime> = {
  python: pythonRuntime,
  java: javaRuntime,
  cpp: cppRuntime,
}

export const LANGUAGES: LanguageId[] = ['python', 'java', 'cpp']

export const DEFAULT_LANGUAGE: LanguageId = 'python'

export function getRuntime(id: LanguageId): LanguageRuntime {
  return registry[id]
}

export function isSupported(id: LanguageId): boolean {
  return registry[id].status !== 'unavailable'
}

export type { LanguageId, LanguageRuntime, RunRequest, RunResult } from './types'

// Dev only handle so browser automation can exercise a runtime directly.
if (import.meta.env.DEV) {
  ;(window as unknown as { __runtimes?: unknown }).__runtimes = registry
}
