export type LanguageId = 'python' | 'javascript' | 'java' | 'cpp'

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
  /**
   * Runs the file as an online judge would: stdin in, stdout judged.
   *
   * The built-in problems have a runner that drives the solver's classes and
   * calls emit. A problem an interviewer writes in a room has no runner, so
   * the candidate's own prints are the answer.
   *
   * `outputFile` judges what the file named by OUTPUT_PATH ends up holding
   * instead, and sends prints to `debug`: a HackerRank template writes its
   * answer there. Python only.
   */
  runIo(request: { userCode: string; input: string; timeoutMs: number; outputFile?: boolean }): Promise<RunResult>
  /**
   * Runs the static OOP analyzer. Returns null when unsupported.
   *
   * `starterCode` is only passed for a debug problem, where the submission is
   * an edit of a file the solver was handed rather than something they wrote.
   * When it is present the payload also carries a `fix` report.
   *
   * `functional` is set for a problem whose solver writes plain functions,
   * where asking for a class would be wrong. See `Problem.functional`.
   */
  analyze(userCode: string, starterCode?: string, functional?: boolean): Promise<string | null>
  /**
   * Runs one terminal line against a codebase problem's files.
   *
   * Only `python` and `pytest` reach the runtime; the terminal answers the
   * file commands itself. Optional because only the Python runtime has it.
   */
  runCommand?(request: CommandRequest): Promise<CommandResult>
  /** Underlines for the editor. Optional because only the Python runtime has it. */
  lint?(code: string): Promise<Diagnostic[]>
  /**
   * Asks the review engine about a whole repository. See py/engine.py for the
   * payloads and answers. Rejects when it fails or runs out of time. Optional
   * because only the Python runtime has it.
   */
  engine?<T>(op: EngineOp, payload: unknown, timeoutMs: number): Promise<T>
  /** Drops the underlying worker so the next run starts clean. */
  reset(): void
}

export type EngineOp = 'grade' | 'suite' | 'explain' | 'prove'

/** One underline. Lines and columns are 1-based, columns in UTF-16 units, as Monaco counts. */
export interface Diagnostic {
  severity: 'error' | 'warning'
  message: string
  line: number
  column: number
  endLine: number
  endColumn: number
}

export interface CommandRequest {
  /** Every file in the workspace, path to contents. */
  files: Record<string, string>
  /** One shell line, for example `pytest -k late` or `python main.py 2026-03`. */
  command: string
  timeoutMs: number
}

export interface CommandResult {
  /** Standard output and standard error, interleaved as they were written. */
  output: string
  /** The process exit code. 0 is success. */
  code: number
  timeMs: number
  timedOut: boolean
}
