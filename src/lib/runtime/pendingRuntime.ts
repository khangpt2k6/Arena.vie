import type { LanguageId, LanguageRuntime, RunRequest, RunResult } from './types'

/**
 * Placeholder for a language whose toolchain is not bundled yet. It satisfies
 * the runtime contract so the editor, the judge and the UI need no special
 * cases, and it fails with an explanation instead of a stack trace.
 */
class PendingRuntime implements LanguageRuntime {
  readonly status = 'unavailable' as const

  constructor(
    readonly id: LanguageId,
    readonly label: string,
    readonly monacoLanguage: string,
    readonly note: string,
  ) {}

  ensureReady(): Promise<void> {
    return Promise.reject(new Error(this.note))
  }

  run(_request: RunRequest): Promise<RunResult> {
    return Promise.resolve({
      ok: false,
      stdout: '',
      debug: '',
      stderr: this.note,
      timeMs: 0,
      timedOut: false,
    })
  }

  runIo(_request: { userCode: string; input: string; timeoutMs: number }): Promise<RunResult> {
    return Promise.resolve({
      ok: false,
      stdout: '',
      debug: '',
      stderr: this.note,
      timeMs: 0,
      timedOut: false,
    })
  }

  analyze(_userCode: string, _starterCode?: string, _functional?: boolean): Promise<string | null> {
    return Promise.resolve(null)
  }

  reset(): void {}
}

export const javaRuntime = new PendingRuntime(
  'java',
  'Java 17',
  'java',
  'Java does not run in this build yet. It needs a WebAssembly JVM plus a compiler loaded into the browser; the README has the plan. Use Python for now.',
)

export const cppRuntime = new PendingRuntime(
  'cpp',
  'C++ 20',
  'cpp',
  'C++ does not run in this build yet. It needs a clang toolchain compiled to WebAssembly; the README has the plan. Use Python for now.',
)
