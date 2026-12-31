/**
 * Turns a recording into grades. One position at a time, in the order they
 * happened, so a page can draw the round while it is being worked out.
 */
import type { CodebaseWorkspace } from '../../problems/types'
import { gradingFiles, visibleTests } from '../../problems/codebase/grading'
import { getRuntime } from '../runtime'
import { fingerprint } from './patch'
import { loadGrades, saveGrade } from './store'
import { positionsOf } from './timeline'
import type { Position, Timeline } from './timeline'
import type { Files, Grade } from './types'

/** Raise this when engine.py starts to grade differently, or old grades are served from the cache. */
const ENGINE = 1
/** The engine stops endless loops itself. This is for a runtime that hangs. */
const POSITION_MS = 40_000

export interface Suite {
  tests: Files
  visible: ReadonlySet<string>
  /** Names this version of the tests, so a cached grade is never read against other tests. */
  key: string
}

export function suiteOf(workspace: CodebaseWorkspace): Suite {
  const tests = gradingFiles(workspace)
  return { tests, visible: visibleTests(workspace), key: `${ENGINE}.${fingerprint(tests)}` }
}

export type Grader = (position: Position, tests: Files) => Promise<Grade>

/** Grades being worked out right now, so a round graded ahead of its review is not graded twice. */
const running = new Map<string, Promise<Grade>>()

const inThisTab: Grader = ({ key, files, watch }, tests) => {
  const known = running.get(key)
  if (known) return known
  const work = getRuntime('python')
    .engine!<Grade>('grade', { files, tests, watch }, POSITION_MS)
    .finally(() => running.delete(key))
  running.set(key, work)
  return work
}

/**
 * Grades what is not known yet. `onGrades` gets the whole map each time it
 * grows. A position that cannot be graded is left out, and its moment simply
 * has no verdict. Throws when nothing can be graded at all.
 */
export async function gradeTimeline({
  slug,
  timeline,
  suite,
  onGrades,
  signal,
  grade = inThisTab,
  known,
}: {
  slug: string
  timeline: Timeline
  suite: Suite
  onGrades: (grades: ReadonlyMap<string, Grade>, done: number, total: number) => void
  signal: AbortSignal
  grade?: Grader
  /** Grades to start from. Without it they are read from this browser and kept there, which is only right for a round of its own. */
  known?: ReadonlyMap<string, Grade>
}): Promise<void> {
  const positions = positionsOf(timeline)
  const start = known ?? (await loadGrades(slug, suite.key))
  if (signal.aborted) return
  let grades: ReadonlyMap<string, Grade> = new Map(positions.flatMap(({ key }) => (start.has(key) ? [[key, start.get(key)!] as const] : [])))
  const left = positions.filter(({ key }) => !grades.has(key))
  onGrades(grades, positions.length - left.length, positions.length)
  let failure: unknown = null
  for (const [index, position] of left.entries()) {
    try {
      const result = await grade(position, suite.tests)
      if (signal.aborted) return
      grades = new Map(grades).set(position.key, result)
      if (!known) void saveGrade(slug, suite.key, position.key, result)
    } catch (caught) {
      if (signal.aborted) return
      failure = caught
      // The first one failing means the runtime is not there, not that the code is bad.
      if (grades.size === 0) throw failure
    }
    onGrades(grades, positions.length - left.length + index + 1, positions.length)
  }
}
