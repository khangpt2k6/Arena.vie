import type { CodebaseWorkspace } from '../types'

/** Where the grading copies of the hidden test files are written. */
export const HIDDEN_DIR = 'judge'

/** What the judge prints for a grading test that passes. */
export const PASSED = 'PASSED'

/**
 * The solver's files as Python source, which is what the judge runs as the
 * submission. The runner reads `__WORKSPACE__` back out of the namespace.
 *
 * JSON is used as the literal because a JSON string of strings is also a
 * valid Python expression: the same escapes, no booleans, no nulls.
 */
export function encodeWorkspace(files: Record<string, string>): string {
  return `__WORKSPACE__ = ${JSON.stringify(files)}\n`
}

/** The files back out of a submission, or null when it is not one. */
export function decodeWorkspace(code: string): Record<string, string> | null {
  const literal = /^__WORKSPACE__ = (.*)\n$/s.exec(code)?.[1]
  if (!literal) return null
  try {
    return JSON.parse(literal) as Record<string, string>
  } catch {
    return null
  }
}

/** Test function names in one file, in the order they are defined. */
export function testNames(source: string): string[] {
  return [...source.matchAll(/^def (test_\w+)\(/gm)].map((match) => match[1])
}

/** The grading tests a solver can read, by the names the judge uses. */
export function visibleTests(workspace: CodebaseWorkspace): Set<string> {
  const found = new Set<string>()
  for (const [path, source] of Object.entries(gradingFiles(workspace))) {
    if (!path.startsWith(`${HIDDEN_DIR}/`)) for (const name of testNames(source)) found.add(`${path}::${name}`)
  }
  return found
}

/**
 * Every grading test file, keyed by the path it is written to.
 *
 * The visible tests are graded from the copy the problem ships, not from the
 * solver's workspace, so editing a test cannot change the grade.
 */
export function gradingFiles(workspace: CodebaseWorkspace): Record<string, string> {
  const graded: Record<string, string> = {}
  for (const [path, source] of Object.entries(workspace.files)) {
    if (path.startsWith('tests/') && testNames(source).length > 0) graded[path] = source
  }
  for (const [path, source] of Object.entries(workspace.hidden)) {
    graded[`${HIDDEN_DIR}/${path}`] = source
  }
  return graded
}
