import PythonWorker from './python.worker.ts?worker'
import workerUrl from './python.worker.ts?worker&url'
import { FramedWorker } from './framedWorker'
import type {
  CommandRequest,
  CommandResult,
  Diagnostic,
  EngineOp,
  LanguageRuntime,
  RunRequest,
  RunResult,
} from './types'

interface Pending {
  resolve: (payload: string) => void
  reject: (error: Error) => void
}

/**
 * Drives Pyodide inside a dedicated worker. A run that overruns its budget is
 * killed by discarding the whole worker, which is the only reliable way to
 * interrupt a tight loop in WebAssembly.
 */
type WorkerLike = Pick<Worker, 'onmessage' | 'onerror' | 'postMessage' | 'terminate' | 'addEventListener' | 'removeEventListener'>

class PythonRuntime implements LanguageRuntime {
  readonly id = 'python' as const
  readonly label = 'Python 3'
  readonly monacoLanguage = 'python'
  readonly status = 'stable' as const

  private worker: WorkerLike | null = null
  private readonly make: () => WorkerLike
  private booting: Promise<void> | null = null
  private failBoot: ((error: Error) => void) | null = null
  private pending = new Map<number, Pending>()
  private progressListeners = new Set<(message: string) => void>()
  private seq = 0

  constructor(make: () => WorkerLike) {
    this.make = make
  }

  ensureReady(onProgress?: (message: string) => void): Promise<void> {
    if (onProgress) this.progressListeners.add(onProgress)
    if (!this.booting) {
      this.booting = new Promise<void>((resolve, reject) => {
        // A worker that dies before it answers would otherwise be waited on forever.
        this.failBoot = reject
        const worker = this.spawn()
        const settle = (event: MessageEvent) => {
          const data = event.data
          if (data?.type === 'ready') {
            worker.removeEventListener('message', settle)
            resolve()
          } else if (data?.type === 'bootError') {
            worker.removeEventListener('message', settle)
            this.booting = null
            reject(new Error(data.message))
          }
        }
        worker.addEventListener('message', settle)
        worker.postMessage({ type: 'init' })
      })
    }
    return this.booting.finally(() => {
      if (onProgress) this.progressListeners.delete(onProgress)
    })
  }

  async run(request: RunRequest): Promise<RunResult> {
    const started = performance.now()
    try {
      await this.ensureReady()
    } catch (error) {
      return {
        ok: false,
        stdout: '',
        debug: '',
        stderr: toMessage(error),
        timeMs: 0,
        timedOut: false,
      }
    }

    try {
      const raw = await this.dispatch(
        {
          type: 'run',
          userCode: request.userCode,
          runnerCode: request.runnerCode,
          input: request.input,
        },
        request.timeoutMs,
      )
      const parsed = JSON.parse(raw) as {
        ok: boolean
        stdout: string
        debug: string
        stderr: string
      }
      return {
        ok: parsed.ok,
        stdout: parsed.stdout,
        debug: parsed.debug ?? '',
        stderr: parsed.stderr,
        timeMs: Math.round(performance.now() - started),
        timedOut: false,
      }
    } catch (error) {
      const timedOut = error instanceof TimeoutError
      return {
        ok: false,
        stdout: '',
        debug: '',
        stderr: timedOut
          ? `Timed out after ${request.timeoutMs} ms. Most likely an endless loop.`
          : toMessage(error),
        timeMs: Math.round(performance.now() - started),
        timedOut,
      }
    }
  }

  /**
   * The judge for a problem with no runner: stdin in, stdout compared.
   *
   * Shares the same worker, timeout and teardown as run, so an endless loop in
   * a candidate's answer is killed the same way.
   */
  async runIo(request: { userCode: string; input: string; timeoutMs: number; outputFile?: boolean }): Promise<RunResult> {
    const started = performance.now()
    try {
      await this.ensureReady()
    } catch (error) {
      return { ok: false, stdout: '', debug: '', stderr: toMessage(error), timeMs: 0, timedOut: false }
    }

    try {
      const raw = await this.dispatch(
        { type: 'runIo', userCode: request.userCode, input: request.input, outputFile: request.outputFile },
        request.timeoutMs,
      )
      const parsed = JSON.parse(raw) as {
        ok: boolean
        stdout: string
        debug: string
        stderr: string
      }
      return {
        ok: parsed.ok,
        stdout: parsed.stdout,
        debug: parsed.debug ?? '',
        stderr: parsed.stderr,
        timeMs: Math.round(performance.now() - started),
        timedOut: false,
      }
    } catch (error) {
      const timedOut = error instanceof TimeoutError
      return {
        ok: false,
        stdout: '',
        debug: '',
        stderr: timedOut
          ? `Timed out after ${request.timeoutMs} ms. Most likely an endless loop.`
          : toMessage(error),
        timeMs: Math.round(performance.now() - started),
        timedOut,
      }
    }
  }

  async runCommand(request: CommandRequest): Promise<CommandResult> {
    const started = performance.now()
    try {
      await this.ensureReady()
    } catch (error) {
      return { output: `${toMessage(error)}\n`, code: 1, timeMs: 0, timedOut: false }
    }
    try {
      const raw = await this.dispatch(
        { type: 'command', files: JSON.stringify(request.files), command: request.command },
        request.timeoutMs,
      )
      const parsed = JSON.parse(raw) as { output: string; code: number }
      return {
        output: parsed.output,
        code: parsed.code,
        timeMs: Math.round(performance.now() - started),
        timedOut: false,
      }
    } catch (error) {
      const timedOut = error instanceof TimeoutError
      return {
        output: timedOut
          ? `Killed after ${request.timeoutMs / 1000} seconds. Most likely an endless loop.\n`
          : `${toMessage(error)}\n`,
        code: timedOut ? 137 : 1,
        timeMs: Math.round(performance.now() - started),
        timedOut,
      }
    }
  }

  async analyze(userCode: string, starterCode?: string, functional?: boolean): Promise<string | null> {
    await this.ensureReady()
    return this.dispatch({ type: 'analyze', userCode, starterCode, functional }, 15000)
  }

  /**
   * No timeout: a lint queued behind a long run would otherwise hit it and
   * tear the worker down, killing the run the candidate is waiting on.
   */
  async lint(code: string): Promise<Diagnostic[]> {
    await this.ensureReady()
    return JSON.parse(await this.dispatch({ type: 'lint', userCode: code }, null)) as Diagnostic[]
  }

  async engine<T>(op: EngineOp, payload: unknown, timeoutMs: number): Promise<T> {
    await this.ensureReady()
    return JSON.parse(await this.dispatch({ type: 'engine', op, payload: JSON.stringify(payload) }, timeoutMs)) as T
  }

  reset(): void {
    this.teardown(new Error('The runtime was restarted'))
  }

  /** Shuts it down for good. Only for a runtime somebody made for one job. */
  close(): void {
    this.teardown(new Error('The runtime was closed'))
  }

  private spawn(): WorkerLike {
    const worker = this.make()
    worker.onmessage = (event: MessageEvent) => this.handle(event.data)
    worker.onerror = (event) => {
      this.teardown(new Error(event.message || 'The worker failed for an unknown reason'))
    }
    this.worker = worker
    return worker
  }

  private handle(data: {
    type: string
    id?: number
    payload?: string
    message?: string
    fatal?: boolean
  }) {
    if (data.type === 'progress' && data.message) {
      for (const listener of this.progressListeners) listener(data.message)
      return
    }
    if (data.id === undefined) return
    const pending = this.pending.get(data.id)
    if (!pending) return
    this.pending.delete(data.id)
    if (data.type === 'failure') {
      pending.reject(new Error(data.message ?? 'The run failed'))
      // Pyodide hit a fatal error, so the next run gets a fresh worker. Left
      // alone, it answered the next case with nothing, which surfaced as
      // "Unexpected end of JSON input".
      if (data.fatal) this.teardown(new Error('The Python runtime crashed and was restarted'))
    } else {
      pending.resolve(data.payload ?? '')
    }
  }

  private dispatch(
    message: Record<string, unknown>,
    timeoutMs: number | null,
  ): Promise<string> {
    const worker = this.worker
    if (!worker) return Promise.reject(new Error('The runtime is not ready'))
    const id = ++this.seq

    return new Promise<string>((resolve, reject) => {
      const timer =
        timeoutMs === null
          ? undefined
          : setTimeout(() => {
              this.teardown(new TimeoutError())
            }, timeoutMs)

      this.pending.set(id, {
        resolve: (payload) => {
          clearTimeout(timer)
          resolve(payload)
        },
        reject: (error) => {
          clearTimeout(timer)
          reject(error)
        },
      })

      worker.postMessage({ ...message, id })
    })
  }

  /** Kills the worker and fails every in-flight request. */
  private teardown(reason: Error) {
    this.worker?.terminate()
    this.worker = null
    this.booting = null
    this.failBoot?.(reason)
    this.failBoot = null
    const inflight = [...this.pending.values()]
    this.pending.clear()
    for (const pending of inflight) pending.reject(reason)
  }
}

class TimeoutError extends Error {
  constructor() {
    super('timeout')
    this.name = 'TimeoutError'
  }
}

function toMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

export const pythonRuntime = new PythonRuntime(() => new PythonWorker())

/**
 * A Python of its own for code somebody else wrote, cut off from this site.
 * Close it when done. The dev server hands out the worker in pieces, which the
 * frame may not load, so only a build runs it there.
 */
export function sandboxedPython(): PythonRuntime {
  return new PythonRuntime(() => (import.meta.env.DEV ? new PythonWorker() : (new FramedWorker(workerUrl) as unknown as WorkerLike)))
}
