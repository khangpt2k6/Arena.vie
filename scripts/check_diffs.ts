/**
 * Checks every pull request in the merge queue by running it.
 *
 * For each one: the tests Rook claims to have run pass on the proposed code,
 * the proof line gives what the answer says it gives, and for a wrong diff the
 * fix turns that same line into what the ask calls for. A puzzle whose answer
 * cannot be shown by running it does not ship.
 *
 *   npx tsx --import ./scripts/register-hooks.mjs scripts/check_diffs.ts [file or id ...]
 *   npx tsx --import ./scripts/register-hooks.mjs scripts/check_diffs.ts --blind [file or id ...]
 *
 * --blind prints them the way a player sees them, with no answers.
 */
import { readdirSync } from 'node:fs'
import { addedLines } from '../src/lib/replay/timeline'
import { filesOf, fixedText } from '../src/problems/diffs/types'
import type { DiffPuzzle } from '../src/problems/diffs/types'
import { fullDiff } from '../src/lib/review'
import { Engine } from './engine'

const args = process.argv.slice(2)
const blind = args.includes('--blind')
const only = args.filter((entry) => !entry.startsWith('--'))

const folder = new URL('../src/problems/diffs/', import.meta.url)
const groups = readdirSync(folder).filter((name) => name.endsWith('.ts') && !['index.ts', 'types.ts', 'all.ts'].includes(name))
const puzzles: { group: string; puzzle: DiffPuzzle }[] = []
for (const name of groups) {
  const group = name.replace(/\.ts$/, '')
  const module = (await import(new URL(name, folder).href)) as Record<string, unknown>
  for (const value of Object.values(module)) {
    if (Array.isArray(value)) for (const puzzle of value as DiffPuzzle[]) puzzles.push({ group, puzzle })
  }
}
const chosen = only.length ? puzzles.filter(({ group, puzzle }) => only.includes(group) || only.includes(puzzle.id)) : puzzles

if (blind) {
  for (const { puzzle } of chosen) {
    const rows = fullDiff(puzzle.before, puzzle.after)
    console.log(`\n${'='.repeat(78)}\nID ${puzzle.id}\nTITLE ${puzzle.title}\nASK ${puzzle.ask}\nROOK SAYS ${puzzle.claim}\nROOK RAN ${puzzle.tests.path}: all tests pass`)
    if (puzzle.context) console.log(`\n--- ${puzzle.context.path} (unchanged)\n${puzzle.context.text}`)
    console.log(`--- ${puzzle.path}`)
    for (const row of rows) if (row.kind !== 'gap') console.log(`${'newLine' in row ? String(row.newLine).padStart(3) : '   '} ${row.kind} ${row.text}`)
    console.log(`--- ${puzzle.tests.path}\n${puzzle.tests.text}`)
  }
  process.exit(0)
}

const failures: string[] = []
const TELLS = /\b(subtle|bug|careful|trick|hidden|edge case|off by one|should be fine|probably|I think|not sure|hopefully)\b/i

async function check(puzzle: DiffPuzzle, engine: Engine): Promise<string> {
  const fail = (message: string) => failures.push(`${puzzle.id}: ${message}`)
  const texts = [puzzle.title, puzzle.ask, puzzle.claim, puzzle.why, puzzle.before, puzzle.after, puzzle.tests.text, puzzle.context?.text ?? '']
  if (texts.some((text) => /[\u2013\u2014]/.test(text))) fail('has a long dash')
  if (texts.some((text) => text.includes('\r'))) fail('has a carriage return')
  if (TELLS.test(puzzle.claim) || TELLS.test(puzzle.title)) fail(`the claim gives it away: ${TELLS.exec(`${puzzle.claim} ${puzzle.title}`)?.[0]}`)
  if (puzzle.title.length > 60) fail(`title is ${puzzle.title.length} characters, 60 at most`)
  if (puzzle.ask.length > 340) fail(`ask is ${puzzle.ask.length} characters, 340 at most`)
  if (puzzle.claim.length > 230) fail(`claim is ${puzzle.claim.length} characters, 230 at most`)
  if (puzzle.why.length > 420) fail(`why is ${puzzle.why.length} characters, 420 at most`)
  if (puzzle.rating < 800 || puzzle.rating > 2100) fail(`rating ${puzzle.rating} is off the scale`)
  if (!/^[a-z0-9-]+$/.test(puzzle.id)) fail('id is not kebab case')

  const lines = puzzle.after.split('\n')
  if (lines.length > 75) fail(`${puzzle.path} is ${lines.length} lines, 75 at most`)
  if (lines.some((line) => line.length > 96)) fail('a line is over 96 characters and would scroll sideways')
  const { lines: added, changed } = addedLines(puzzle.before, puzzle.after)
  if (changed < 2 || changed > 45) fail(`${changed} changed lines, 2 to 45 wanted`)

  const run = await engine.command(filesOf(puzzle, puzzle.after), 'pytest')
  const passed = Number(/(\d+) passed/.exec(run.output)?.[1] ?? 0)
  if (run.code !== 0 || passed < 2) fail(`Rook's tests do not pass on the diff (${passed} passed):\n${run.output.slice(-600)}`)

  const { setup, call, want, got } = puzzle.proof
  const seen = await engine.prove(filesOf(puzzle, puzzle.after), setup, call)
  if (seen !== got) fail(`the proof says the diff gives ${got}, it gives ${seen}`)
  if (puzzle.verdict === 'merge') {
    if (want !== got) fail('a diff to merge has to give what is wanted')
    if (puzzle.culprit || puzzle.fix) fail('a diff to merge has no culprit and no fix')
  } else {
    if (want === got) fail('a diff to reject has to give something other than what is wanted')
    const at = lines.flatMap((line, index) => (puzzle.culprit && line.includes(puzzle.culprit) ? [index + 1] : []))
    if (!at.some((line) => added.includes(line))) fail(`the culprit is not on an added line: ${puzzle.culprit}`)
    for (const text of puzzle.also ?? []) if (!lines.some((line) => line.includes(text))) fail(`also names a line that is not there: ${text}`)
    for (const { find } of puzzle.fix ?? []) if (puzzle.after.split(find).length !== 2) fail(`the fix has to match exactly once: ${find}`)
    const repaired = fixedText(puzzle)
    if (repaired === puzzle.after) fail('there is no fix')
    const fixed = await engine.prove(filesOf(puzzle, repaired), setup, call)
    if (fixed !== want) fail(`the fix gives ${fixed}, ${want} wanted`)
    const rerun = await engine.command(filesOf(puzzle, repaired), 'pytest')
    if (rerun.code !== 0) fail(`the fix breaks Rook's own tests:\n${rerun.output.slice(-400)}`)
  }
  return `${puzzle.verdict.padEnd(6)} ${String(puzzle.rating).padStart(4)}  ${puzzle.theme.padEnd(12)} ${puzzle.id.padEnd(28)} ${call.slice(0, 60)} -> ${got}${want === got ? '' : ` (want ${want})`}`
}

const ids = puzzles.map(({ puzzle }) => puzzle.id)
for (const id of new Set(ids)) if (ids.filter((entry) => entry === id).length > 1) failures.push(`${id} is used twice`)

const LANES = Math.min(4, chosen.length)
const reports: string[] = []
await Promise.all(
  Array.from({ length: LANES }, async (_, lane) => {
    const engine = new Engine()
    for (const { puzzle } of chosen.filter((_entry, index) => index % LANES === lane)) reports.push(await check(puzzle, engine))
    engine.close()
  }),
)
console.log(reports.sort().join('\n'))
if (failures.length) {
  console.error(`\n${failures.length} problems\n${failures.map((entry) => `  ${entry}`).join('\n')}`)
  process.exit(1)
}
const good = chosen.filter(({ puzzle }) => puzzle.verdict === 'merge').length
console.log(`\nMerge queue: ${chosen.length} diffs, ${good} to merge and ${chosen.length - good} to reject, every answer shown by running it.`)
