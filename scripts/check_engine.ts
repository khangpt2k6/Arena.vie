/**
 * Submit grades a repository in one pass. This proves that pass gives the same
 * verdict, and the same report, as running each test in a fresh folder: for
 * every repository round, on the starter files and on the solution.
 *
 *   npx tsx --import ./scripts/register-hooks.mjs scripts/check_engine.ts [slug ...]
 */
import { PASSED, gradingFiles } from '../src/problems/codebase/grading'
import { problems } from '../src/problems'
import { Engine } from './engine'

const only = process.argv.slice(2)
const rounds = problems.filter((problem) => problem.workspace && (only.length === 0 || only.includes(problem.slug)))
const failures: string[] = []
const lines: string[] = []

/** Paths and addresses differ between two runs of the same failure. */
const steady = (report: string) => report.replace(/0x[0-9a-f]+/gi, '0x').replace(/\s+$/gm, '')

const LANES = 4
await Promise.all(
  Array.from({ length: LANES }, async (_, lane) => {
    const engine = new Engine()
    for (const problem of rounds.filter((_entry, index) => index % LANES === lane)) {
      const workspace = problem.workspace!
      const tests = gradingFiles(workspace)
      const nodes = (await problem.loadTests()).map((test) => test.input)
      const row = [problem.slug.padEnd(30)]
      for (const [name, files] of [['starter', workspace.files], ['solution', { ...workspace.files, ...workspace.solution }]] as const) {
        const started = performance.now()
        const together = await engine.suite(files, tests)
        const fast = performance.now() - started
        const apart = await engine.oneByOne(files, tests, nodes)
        const slow = performance.now() - started - fast
        for (const node of nodes) {
          if (together[node] === undefined) failures.push(`${problem.slug} ${name}: ${node} was never run`)
          else if (steady(together[node]) !== steady(apart[node])) {
            failures.push(`${problem.slug} ${name}: ${node} differs\n--- together\n${together[node].slice(0, 500)}\n--- one by one\n${apart[node].slice(0, 500)}`)
          }
        }
        const passed = nodes.filter((node) => together[node] === PASSED).length
        if (name === 'solution' && passed !== nodes.length) failures.push(`${problem.slug}: the solution passes ${passed} of ${nodes.length}`)
        row.push(`${name} ${passed}/${nodes.length} in ${Math.round(fast)} ms (${Math.round(slow)} apart)`.padEnd(42))
      }
      lines.push(row.join(' '))
    }
    engine.close()
  }),
)
console.log(lines.sort().join('\n'))
if (failures.length) {
  console.error(`\n${failures.length} problems\n${failures.slice(0, 8).join('\n\n')}`)
  process.exit(1)
}
console.log(`\nEngine: ${rounds.length} repositories, the same reports in one pass as one test at a time.`)
