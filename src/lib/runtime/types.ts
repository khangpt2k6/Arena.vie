export type LanguageId = 'python' | 'java' | 'cpp'

export type RuntimeStatus = 'stable' | 'beta' | 'unavailable'

export interface RunRequest {
  /** Code the user wrote in the editor. */
  userCode: string
  /** Problem-supplied driver that exercises the user's classes and prints output. */
  runnerCode: string
  /** Test payload made available to the driver. */
  input: string
  /** Hard wall-clock limit. The runtime is torn down if this is exceeded. */
  timeoutMs: number
}

export interface RunResult {
  /** True when the program finished without raising. */
  ok: boolean
  /** The judged channel: only what the problem runner emitted. */
  stdout: string
  /** Anything the submission itself printed. Never judged. */
  debug: string
  stderr: string
  timeMs: number
  timedOut: boolean
}

export interface LanguageRuntime {
  readonly id: LanguageId
  readonly label: string
  readonly monacoLanguage: string
  readonly status: RuntimeStatus
  /** Shown in the UI when the runtime is not fully supported. */
  readonly note?: string
  ensureReady(onProgress?: (message: string) => void): Promise<void>
  run(request: RunRequest): Promise<RunResult>
  /** Runs the static OOP analyzer. Returns null when unsupported. */
  analyze(userCode: string): Promise<string | null>
  /** Drops the underlying worker so the next run starts clean. */
  reset(): void
}
