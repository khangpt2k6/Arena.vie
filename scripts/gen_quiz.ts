/**
 * Runs every output quiz snippet under Node, through the harness the browser
 * worker uses, and stores what it printed as the answer.
 *
 *   npm run gen-quiz
 *
 * Writes src/problems/javascript/quiz/outputs.json. `npm run verify` reruns
 * the snippets and fails when a stored answer no longer matches.
 */
import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { problems } from '../src/problems'
import { runQuizSnippet } from '../src/lib/quiz'

const target = fileURLToPath(new URL('../src/problems/javascript/quiz/outputs.json', import.meta.url))

const outputs: Record<string, string> = {}
let failed = false
for (const problem of problems) {
  if (!problem.quiz) continue
  const run = await runQuizSnippet(problem.quiz.snippet)
  if (!run.ok) {
    console.error(`FAIL ${problem.slug}: the snippet threw\n${run.error}`)
    failed = true
    continue
  }
  outputs[problem.slug] = run.output
  console.log(`ok   ${problem.slug} (${run.output.split('\n').length} lines)`)
}

if (failed) process.exit(1)
writeFileSync(target, `${JSON.stringify(outputs, null, 2)}\n`, 'utf-8')
console.log(`\nWrote ${Object.keys(outputs).length} answers.`)
