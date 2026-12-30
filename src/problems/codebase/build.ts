import workspaceSource from '../../lib/runtime/py/workspace.py?raw'
import type { CodebaseWorkspace, Problem, TestCase } from '../types'
import { HIDDEN_DIR, PASSED, encodeWorkspace, gradingFiles, testNames } from './grading'

type Authored = Omit<
  Problem,
  'category' | 'group' | 'levels' | 'starter' | 'runner' | 'reference' | 'loadTests' | 'workspace' | 'description'
> & {
  files: Record<string, string>
  solution: Record<string, string>
  hidden: Record<string, string>
  open?: string[]
  /** A debugging round in a sandbox keeps its own category and roadmap group. */
  category?: Problem['category']
  group?: Problem['group']
}

/** A Windows checkout hands `?raw` files over with CRLF, which every diff would then show. */
function lineFeeds(files: Record<string, string>): Record<string, string> {
  return Object.fromEntries(Object.entries(files).map(([path, text]) => [path, text.replace(/\r\n/g, '\n')]))
}

/** `test_fee_is_capped_per_loan` reads as `fee is capped per loan`. */
function humanize(name: string): string {
  return name.replace(/^test_/, '').replace(/_/g, ' ')
}

/** One case per test function. Visible tests are the samples. */
export function codebaseCases(workspace: CodebaseWorkspace): TestCase[] {
  const cases: TestCase[] = []
  for (const [path, source] of Object.entries(gradingFiles(workspace))) {
    const visible = !path.startsWith(`${HIDDEN_DIR}/`)
    for (const name of testNames(source)) {
      const node = `${path}::${name}`
      cases.push({
        id: node,
        level: 1,
        name: humanize(name),
        sample: visible,
        input: node,
        expected: PASSED,
      })
    }
  }
  // Visible first, so a solver reads the failures they can reproduce first.
  return cases.sort((a, b) => Number(b.sample) - Number(a.sample))
}

/**
 * A codebase problem, assembled from its folder.
 *
 * The judge path is the ordinary one: the submission is the workspace encoded
 * as Python, the runner is the workspace runner plus the grading tests, and
 * each case is one test function whose expected output is PASSED. That keeps
 * judge.ts, verify.ts and the console exactly as they are.
 */
export function defineCodebase(authored: Authored): Problem {
  const { files: _files, solution: _solution, hidden: _hidden, open, category, group, ...meta } = authored
  const files = lineFeeds(authored.files)
  const solution = lineFeeds(authored.solution)
  const hidden = lineFeeds(authored.hidden)
  const workspace: CodebaseWorkspace = {
    files,
    solution,
    hidden,
    open: open ?? ['README.md'],
  }
  const runner =
    workspaceSource +
    `\n__TESTS__ = ${JSON.stringify(gradingFiles(workspace))}\n` +
    'emit(run_graded_test(__WORKSPACE__, __TESTS__, TEST_INPUT.strip()))\n'
  const cases = codebaseCases(workspace)

  return {
    ...meta,
    category: category ?? 'codebase',
    group: group ?? 'codebase',
    levels: [],
    description: `<p>${meta.summary}</p>`,
    starter: { python: encodeWorkspace(files) },
    reference: { python: encodeWorkspace({ ...files, ...solution }) },
    runner: { python: runner },
    loadTests: () => Promise.resolve(cases),
    workspace,
  }
}
