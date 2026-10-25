import { javaRuntime, cppRuntime } from './pendingRuntime'
import { pythonRuntime } from './pythonRuntime'
import { javascriptRuntime } from './javascriptRuntime'
import type { LanguageId, LanguageRuntime } from './types'

const registry: Record<LanguageId, LanguageRuntime> = {
  python: pythonRuntime,
  javascript: javascriptRuntime,
  java: javaRuntime,
  cpp: cppRuntime,
}

export const LANGUAGES: LanguageId[] = ['python', 'javascript', 'java', 'cpp']

export const DEFAULT_LANGUAGE: LanguageId = 'python'

export function getRuntime(id: LanguageId): LanguageRuntime {
  return registry[id]
}

export function isSupported(id: LanguageId): boolean {
  return registry[id].status !== 'unavailable'
}

/**
 * Start booting a runtime while the reader is still reading.
 *
 * Booting Pyodide costs about 2.4 seconds, measured, and it is the entire cost
 * of the first Run: once it is up a run takes four milliseconds and grading a
 * sixty eight case problem takes twenty two. Paying it on the click means
 * every first Run of a session feels broken; paying it during the seconds
 * somebody spends reading a problem statement means it is already done.
 *
 * Idle rather than immediate, so it never competes with the first paint, and
 * quiet on failure because this is an optimisation: the real ensureReady on
 * the Run path reports any problem.
 */
export function prewarm(id: LanguageId = DEFAULT_LANGUAGE): void {
  const runtime = registry[id]
  if (runtime.status === 'unavailable') return

  const boot = () => {
    void runtime.ensureReady().catch(() => {
      // Swallowed on purpose. Nothing is waiting on this.
    })
  }

  const idle = (window as unknown as {
    requestIdleCallback?: (fn: () => void, options?: { timeout: number }) => number
  }).requestIdleCallback
  if (idle) {
    idle(boot, { timeout: 3000 })
  } else {
    // Safari has no requestIdleCallback. A short timer is close enough: the
    // point is only to be after the first paint.
    window.setTimeout(boot, 600)
  }
}

export type { Diagnostic, LanguageId, LanguageRuntime, RunRequest, RunResult } from './types'

// Dev only handle so browser automation can exercise a runtime directly.
if (import.meta.env.DEV) {
  ;(window as unknown as { __runtimes?: unknown }).__runtimes = registry
}
