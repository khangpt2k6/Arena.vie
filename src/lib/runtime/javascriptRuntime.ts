import JavaScriptWorker from './javascript.worker.ts?worker'
import type { LanguageRuntime, RunRequest, RunResult } from './types'

/**
 * Runs JavaScript in the browser's own engine, one fresh worker per run.
 *
 * There is nothing to download, so `ensureReady` is instant. A fresh worker
 * per run keeps one solution's prototype patching out of the next case, and a
 * run that overruns its budget is killed by terminating that worker, the same
 * teardown the Python runtime uses for an endless loop.
 */
class JavaScriptRuntime implements LanguageRuntime {
  readonly id = 'javascript' as const
  readonly label = 'JavaScript'
  readonly monacoLanguage = 'javascript'
  readonly status = 'stable' as const

  ensureReady(): Promise<void> {
    return Promise.resolve()
  }

  run(request: RunRequest): Promise<RunResult> {
    return this.execute(
      { type: 'run', userCode: request.userCode, runnerCode: request.runnerCode, input: request.input },
      request.timeoutMs,
    )
  }

  runIo(request: { userCode: string; input: string; timeoutMs: number }): Promise<RunResult> {
    return this.execute({ type: 'runIo', userCode: request.userCode, input: request.input }, request.timeoutMs)
  }

  /** The design analyzer reads Python's AST; there is no JavaScript one. */
  analyze(): Promise<string | null> {
    return Promise.resolve(null)
  }

  reset(): void {
    // Nothing persists between runs.
  }

  private execute(message: Record<string, unknown>, timeoutMs: number): Promise<RunResult> {
    const started = performance.now()
    const worker = new JavaScriptWorker()
    const elapsed = () => Math.round(performance.now() - started)

    return new Promise<RunResult>((resolve) => {
      const finish = (result: RunResult) => {
        clearTimeout(timer)
        worker.terminate()
        resolve(result)
      }
      const timer = setTimeout(() => {
        finish({
          ok: false,
          stdout: '',
          debug: '',
          stderr: `Timed out after ${timeoutMs} ms. Most likely an endless loop, or a promise that never settles.`,
          timeMs: elapsed(),
          timedOut: true,
        })
      }, timeoutMs)

      worker.onmessage = (event: MessageEvent<{ payload: string }>) => {
        const parsed = JSON.parse(event.data.payload) as { ok: boolean; stdout: string; debug: string; stderr: string }
        finish({ ...parsed, timeMs: elapsed(), timedOut: false })
      }
      worker.onerror = (event) => {
        event.preventDefault()
        finish({
          ok: false,
          stdout: '',
          debug: '',
          stderr: event.message || 'The JavaScript worker failed',
          timeMs: elapsed(),
          timedOut: false,
        })
      }
      worker.postMessage({ ...message, id: 1 })
    })
  }
}

export const javascriptRuntime = new JavaScriptRuntime()
