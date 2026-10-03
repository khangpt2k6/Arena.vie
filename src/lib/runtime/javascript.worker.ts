/// <reference lib="webworker" />
import { runJavaScript } from './jsHarness'

/**
 * Runs one JavaScript submission and dies.
 *
 * The runtime spawns a fresh worker for every run on purpose. Interview
 * questions here poke at prototypes (`String.prototype.addCommas`, a logger
 * patched onto `Function.prototype`), and a worker that survived would carry
 * one solution's monkey patching into the next test case.
 */

type Incoming =
  | { type: 'run'; id: number; userCode: string; runnerCode: string; input: string }
  | { type: 'runIo'; id: number; userCode: string; input: string }

const ctx = self as unknown as DedicatedWorkerGlobalScope

ctx.onmessage = async (event: MessageEvent<Incoming>) => {
  const message = event.data
  const result = await runJavaScript({
    userCode: message.userCode,
    runnerCode: message.type === 'run' ? message.runnerCode : undefined,
    input: message.input,
    io: message.type === 'runIo',
  })
  ctx.postMessage({ type: 'runResult', id: message.id, payload: JSON.stringify(result) })
}
