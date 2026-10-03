/**
 * Prints the generated runners of a LeetCode format problem, so the Python
 * scripts run exactly the runner the app generates instead of a copy of the
 * generator.
 *
 *   node --import tsx scripts/leetcode_runner.ts <slug>.leetcode.json 1 2 3
 *
 * Prints `{ "python": { "1": "..." }, "javascript": { "1": "..." } }` with one
 * entry per level asked for.
 */
import { readFileSync } from 'node:fs'
import { buildRunner } from '../src/problems/leetcode'
import type { LeetCodeSpec } from '../src/problems/types'

const [path, ...levels] = process.argv.slice(2)
if (!path || levels.length === 0) {
  console.error('usage: node --import tsx scripts/leetcode_runner.ts <spec.json> <level> [level...]')
  process.exit(2)
}

const spec = JSON.parse(readFileSync(path, 'utf-8')) as LeetCodeSpec
const out: Record<string, Record<string, string>> = { python: {}, javascript: {} }
for (const level of levels) {
  for (const language of ['python', 'javascript'] as const) {
    out[language][level] = buildRunner(spec, language, Number(level)) ?? ''
  }
}
process.stdout.write(JSON.stringify(out))
