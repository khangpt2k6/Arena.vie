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
import { ndjsonReader, seedDocHex } from './leetcodeWire'

/**
 * The browser half of a LeetCode import: read the function's event stream,
 * run the generated reference to get every expected output, then write the
 * whole thing into a new room as its authored problem.
 */

export interface PreparedCase {
  name: string
  input: string
  expected: string
  hidden: boolean
}

export interface CaseProgress {
  name: string
  hidden: boolean
  status: 'kept' | 'dropped' | 'mismatch'
}

export interface PreparedSet {
  cases: PreparedCase[]
  /** False when the reference disagreed with, or crashed on, a statement example. */
  verified: boolean
  dropped: number
}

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

export async function computeCases(
  problem: ImportedProblem,
  onCase: (row: CaseProgress) => void,
  onStage?: (message: string) => void,
): Promise<PreparedSet> {
  const runtime = getRuntime('python')
  await runtime.ensureReady(onStage)
  const program = applyHarness(problem.harness, problem.reference)
  const cases: PreparedCase[] = []
  let verified = true
  let dropped = 0

  const runOne = async (input: string): Promise<string | null> => {
    const result = await runtime.runIo({ userCode: program, input, timeoutMs: CASE_TIMEOUT_MS })
    return result.ok ? normalize(result.stdout) : null
  }

  for (const [index, example] of problem.examples.entries()) {
    const name = `Example ${index + 1}`
    const got = await runOne(example.input)
    // The statement's own answer is ground truth when it could be read.
    const expected = example.expected ?? got
    if (expected === null) {
      verified = false
      dropped += 1
      onCase({ name, hidden: false, status: 'dropped' })
      continue
    }
    const agrees = example.expected === null || got === example.expected
    if (!agrees) verified = false
    cases.push({ name, input: example.input, expected, hidden: false })
    onCase({ name, hidden: false, status: agrees ? 'kept' : 'mismatch' })
  }

  for (const [index, input] of problem.generated.entries()) {
    const name = `Case ${index + 1}`
    const got = await runOne(input)
    if (got === null || got === '') {
      dropped += 1
      onCase({ name, hidden: true, status: 'dropped' })
      continue
    }
    cases.push({ name, input, expected: got, hidden: true })
    onCase({ name, hidden: true, status: 'kept' })
  }

  if (!cases.length) throw new Error('No case survived. Regenerate.')
  return { cases, verified, dropped }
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
