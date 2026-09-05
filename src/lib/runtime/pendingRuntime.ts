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
      stderr: this.note,
      timeMs: 0,
      timedOut: false,
    })
  }

  analyze(): Promise<string | null> {
    return Promise.resolve(null)
  }

  reset(): void {}
}

export const javaRuntime = new PendingRuntime(
  'java',
  'Java 17',
  'java',
  'Java chưa chạy được trong bản này. Cần nạp JVM WebAssembly cùng trình biên dịch vào trình duyệt, xem lộ trình trong README. Hãy dùng Python để làm bài.',
)

export const cppRuntime = new PendingRuntime(
  'cpp',
  'C++ 20',
  'cpp',
  'C++ chưa chạy được trong bản này. Cần nạp toolchain clang biên dịch sang WebAssembly, xem lộ trình trong README. Hãy dùng Python để làm bài.',
)
