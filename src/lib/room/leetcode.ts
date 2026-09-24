import { supabase } from '../supabase'
import { getRuntime } from '../runtime'
import { normalize } from '../judge'
import {
  applyHarness,
  type ImportEvent,
  type ImportRequest,
  type ImportedProblem,
} from '../../../supabase/functions/_shared/leetcode'
import { createRoom, saveDoc } from './api'
import { addCase, saveAuthored, useAuthored } from './problem'
import {
  ndjsonReader,
  prepareCases,
  seedDocHex,
  type CaseProgress,
  type PreparedCase,
  type PreparedSet,
} from './leetcodeWire'

/**
 * The browser half of a LeetCode import: read the function's event stream,
 * run the generated reference to get every expected output, then write the
 * whole thing into a new room as its authored problem.
 */

export type { CaseProgress, PreparedCase, PreparedSet } from './leetcodeWire'

const CASE_TIMEOUT_MS = 8000

export async function streamImport(
  request: ImportRequest,
  onEvent: (event: ImportEvent) => void,
  signal?: AbortSignal,
): Promise<ImportedProblem> {
  if (!supabase) throw new Error('This build has no Supabase credentials.')
  const { data } = await supabase.auth.getSession()
  const token = data.session?.access_token
  if (!token) throw new Error('Sign in to import.')

  const response = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/leetcode-import`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      apikey: import.meta.env.VITE_SUPABASE_ANON_KEY as string,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(request),
    signal,
  })
  if (!response.ok || !response.body) {
    throw new Error(response.status === 404 ? 'The import function is not deployed.' : `Import failed (${response.status}).`)
  }

  const got: { problem?: ImportedProblem } = {}
  const handle = (event: ImportEvent) => {
    // An error ends the import, and the caller marks the failed node itself.
    if (event.step === 'error') throw new Error(event.message)
    if (event.step === 'result') got.problem = event.problem
    onEvent(event)
  }
  const lines = ndjsonReader<ImportEvent>()
  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader()
  for (;;) {
    const { value, done } = await reader.read()
    if (done) break
    lines.push(value).forEach(handle)
  }
  lines.end().forEach(handle)
  if (!got.problem) throw new Error('The import stopped early.')
  return got.problem
}

/** The reference, run in Pyodide inside the harness, over every input. Stops when `signal` aborts. */
export async function computeCases(
  problem: ImportedProblem,
  onCase: (row: CaseProgress) => void,
  onStage?: (message: string) => void,
  signal?: AbortSignal,
): Promise<PreparedSet> {
  const runtime = getRuntime('python')
  await runtime.ensureReady(onStage)
  const program = applyHarness(problem.harness, problem.reference)
  return prepareCases(
    problem,
    async (input) => {
      const result = await runtime.runIo({ userCode: program, input, timeoutMs: CASE_TIMEOUT_MS })
      return { ok: result.ok, output: normalize(result.stdout), timeMs: result.timeMs }
    },
    onCase,
    signal,
  )
}

export async function openImportedRoom(options: {
  title: string
  displayName: string
  problem: ImportedProblem
  cases: PreparedCase[]
}): Promise<{ roomId: string; code: string }> {
  const { problem } = options
  const room = await createRoom(options.title, null, options.displayName)
  await saveAuthored(room.roomId, {
    title: `${problem.frontendId}. ${problem.title}`,
    statement: problem.statement,
    starter: problem.starter,
    harness: problem.harness,
  })
  for (const [index, entry] of options.cases.entries()) {
    await addCase(room.roomId, { ordinal: index + 1, ...entry })
  }
  await useAuthored(room.roomId, true)
  await saveDoc(room.roomId, seedDocHex(problem.starter))
  return room
}
