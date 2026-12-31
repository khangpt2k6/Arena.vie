import { supabase } from '../supabase'
import { getRuntime } from '../runtime'
import { getCard, loadProblem } from '../../problems/catalog'
import { judge, normalize } from '../judge'
import { applyHarness } from './harness'

/**
 * The two kinds of problem a room can be running, and one grader that covers
 * both.
 *
 * A built-in problem has a runner that drives the solver's classes and judges
 * what that runner emits, and it has a suite of hand written and generated
 * cases. Grading it means calling the same judge the practice pages use, so a
 * pass in a room means exactly what a pass on the problem page means.
 *
 * An authored problem has no runner. Each case is stdin in and expected stdout
 * out, which is the shape every online judge uses and the shape a candidate
 * will expect. Grading it means running the file once per case and comparing
 * what it printed.
 */

export interface AuthoredProblem {
  title: string
  statement: string
  starter: string
  /**
   * Only on rooms the removed LeetCode import opened; nothing sets it now. The
   * candidate's file is wrapped in it to run. See ./harness.
   */
  harness?: string | null
}

/** The program that actually runs: the candidate's file, inside the harness when there is one. */
export function authoredProgram(problem: AuthoredProblem | null, source: string): string {
  return applyHarness(problem?.harness, source)
}

export interface AuthoredCase {
  id: number
  ordinal: number
  name: string
  input: string
  expected: string
  hidden: boolean
}

export interface CaseOutcome {
  label: string
  hidden: boolean
  passed: boolean
  /** Set when the run itself failed rather than merely printing the wrong thing. */
  crashed: boolean
  expected: string
  actual: string
  timeMs: number
}

export interface GradeReport {
  kind: 'builtin' | 'authored'
  title: string
  passed: number
  total: number
  /** Cases the grader could not see, so could not run. */
  unrunnable: number
  timeMs: number
  cases: CaseOutcome[]
  by: string
}

function client() {
  if (!supabase) throw new Error('This build has no Supabase credentials.')
  return supabase
}

// ---- the authored problem -------------------------------------------------

export async function readAuthored(roomId: string): Promise<AuthoredProblem | null> {
  const { data, error } = await client()
    .from('room_problems')
    .select('title, statement, starter, harness')
    .eq('room_id', roomId)
    .maybeSingle()
  if (error) throw new Error(error.message)
  return data
    ? {
        title: data.title as string,
        statement: data.statement as string,
        starter: data.starter as string,
        harness: (data.harness as string | null) ?? null,
      }
    : null
}

export async function saveAuthored(
  roomId: string,
  patch: Partial<AuthoredProblem>,
): Promise<void> {
  const { error } = await client()
    .from('room_problems')
    .upsert({ room_id: roomId, ...patch }, { onConflict: 'room_id' })
  if (error) throw new Error(error.message)
}

/** Owner only, enforced by the rooms update policy. */
export async function useAuthored(roomId: string, on: boolean): Promise<void> {
  const { error } = await client()
    .from('rooms')
    .update({ uses_custom_problem: on })
    .eq('id', roomId)
  if (error) throw new Error(error.message)
}

// ---- its cases ------------------------------------------------------------

/**
 * What this caller is allowed to see. A candidate gets the visible cases; the
 * interviewer gets all of them. That asymmetry is the whole reason a hidden
 * case stays hidden, because grading happens in the caller's browser.
 */
export async function readCases(roomId: string): Promise<AuthoredCase[]> {
  const { data, error } = await client()
    .from('room_cases')
    .select('id, ordinal, name, input, expected, hidden')
    .eq('room_id', roomId)
    .order('ordinal', { ascending: true })
  if (error) throw new Error(error.message)
  return (data ?? []).map((row) => ({
    id: row.id as number,
    ordinal: row.ordinal as number,
    name: row.name as string,
    input: row.input as string,
    expected: row.expected as string,
    hidden: row.hidden as boolean,
  }))
}

/** Both numbers, whether or not the caller may read the cases themselves. */
export async function countCases(roomId: string): Promise<{ visible: number; hidden: number }> {
  const { data, error } = await client().rpc('case_counts', { p_room: roomId })
  if (error) throw new Error(error.message)
  const row = (data as { visible: number; hidden: number }[])[0]
  return row ?? { visible: 0, hidden: 0 }
}

export async function addCase(
  roomId: string,
  entry: Omit<AuthoredCase, 'id'>,
): Promise<void> {
  const { error } = await client().from('room_cases').insert({
    room_id: roomId,
    ordinal: entry.ordinal,
    name: entry.name,
    input: entry.input,
    expected: entry.expected,
    hidden: entry.hidden,
  })
  if (error) throw new Error(error.message)
}

/**
 * Many cases in one insert, numbered on from `firstOrdinal`. One request
 * rather than one per case, so thirty pasted cases are one round trip and one
 * burst of realtime events that every seat folds into a single reload.
 */
export async function addCases(
  roomId: string,
  entries: Omit<AuthoredCase, 'id' | 'ordinal'>[],
  firstOrdinal: number,
): Promise<void> {
  const { error } = await client()
    .from('room_cases')
    .insert(
      entries.map((entry, index) => ({
        room_id: roomId,
        ordinal: firstOrdinal + index,
        name: entry.name,
        input: entry.input,
        expected: entry.expected,
        hidden: entry.hidden,
      })),
    )
  if (error) throw new Error(error.message)
}

/** Every case in the room, for an import that replaces rather than adds. */
export async function deleteAllCases(roomId: string): Promise<void> {
  const { error } = await client().from('room_cases').delete().eq('room_id', roomId)
  if (error) throw new Error(error.message)
}

export async function updateCase(
  id: number,
  patch: Partial<Omit<AuthoredCase, 'id'>>,
): Promise<void> {
  const { error } = await client().from('room_cases').update(patch).eq('id', id)
  if (error) throw new Error(error.message)
}

export async function deleteCase(id: number): Promise<void> {
  const { error } = await client().from('room_cases').delete().eq('id', id)
  if (error) throw new Error(error.message)
}

/** The next free slot, so adding never collides with the unique constraint. */
export function nextOrdinal(cases: AuthoredCase[]): number {
  return cases.reduce((high, entry) => Math.max(high, entry.ordinal), 0) + 1
}

// ---- grading --------------------------------------------------------------

const CASE_TIMEOUT_MS = 8000

/**
 * Runs an authored problem's cases and reports how many passed.
 *
 * `unrunnable` is the honest part: the grader ran every case it could read,
 * and a hidden case is unreadable to a candidate's browser, so it counts as
 * not run rather than as passed or failed.
 */
export async function gradeAuthored(
  roomId: string,
  source: string,
  by: string,
  title: string,
  onProgress?: (done: number, total: number) => void,
): Promise<GradeReport> {
  const [cases, counts, problem] = await Promise.all([
    readCases(roomId),
    countCases(roomId),
    readAuthored(roomId),
  ])
  const program = authoredProgram(problem, source)
  const runtime = getRuntime('python')
  await runtime.ensureReady()

  const outcomes: CaseOutcome[] = []
  let passed = 0
  let spent = 0

  for (const [index, entry] of cases.entries()) {
    const result = await runtime.runIo({
      userCode: program,
      input: entry.input,
      timeoutMs: CASE_TIMEOUT_MS,
    })
    spent += result.timeMs
    const ok = result.ok && normalize(result.stdout) === normalize(entry.expected)
    if (ok) passed += 1
    outcomes.push({
      label: entry.name || `Case ${entry.ordinal}`,
      hidden: entry.hidden,
      passed: ok,
      crashed: !result.ok,
      expected: entry.expected,
      actual: result.ok ? result.stdout : result.stderr,
      timeMs: result.timeMs,
    })
    onProgress?.(index + 1, cases.length)
  }

  return {
    kind: 'authored',
    title,
    passed,
    total: counts.visible + counts.hidden,
    unrunnable: counts.visible + counts.hidden - cases.length,
    timeMs: spent,
    cases: outcomes,
    by,
  }
}

/**
 * Runs a built-in problem through the same judge the practice pages use.
 *
 * The room used to only exec the file, which told nobody whether the answer
 * was right. This is the app's own suite, hundreds of cases on some problems,
 * and a pass here means the same thing as a pass on the problem page.
 */
export async function gradeBuiltin(
  slug: string,
  source: string,
  by: string,
  level: number,
  onProgress?: (done: number, total: number) => void,
): Promise<GradeReport> {
  const problem = getCard(slug) ? await loadProblem(slug) : undefined
  if (!problem) throw new Error('That problem is not in this build.')

  const result = await judge({
    problem,
    userCode: source,
    language: 'python',
    // maxLevel, so a tiered problem can be graded one level at a time as the
    // interviewer unlocks them rather than all four at once.
    maxLevel: level,
    sampleOnly: false,
    onProgress,
  })

  return {
    kind: 'builtin',
    title: problem.title,
    passed: result.passed,
    total: result.total,
    unrunnable: result.notRun,
    timeMs: result.totalTimeMs,
    by,
    cases: result.cases.map((entry) => ({
      label: entry.test.name,
      // Every case of a built-in problem is readable, so nothing is withheld;
      // sample is what the candidate would have seen before submitting.
      hidden: !entry.test.sample,
      passed: entry.status === 'passed',
      crashed: entry.status === 'error' || entry.status === 'timeout',
      expected: entry.test.expected,
      actual: entry.status === 'passed' ? entry.actual : entry.stderr || entry.actual,
      timeMs: entry.timeMs,
    })),
  }
}
