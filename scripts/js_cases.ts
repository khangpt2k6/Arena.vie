/**
 * Runs a JavaScript solution against a list of cases under Node, through the
 * same `runJavaScript` the browser worker uses, so a case judged here is
 * judged the same way in the app.
 *
 * Imported by scripts/verify.ts, and run as a command by
 * scripts/fill_expected.py for a problem that ships no Python reference:
 *
 *   node --import tsx scripts/js_cases.ts <payload.json>
 *
 * The payload is `{ user, runner, cases: [{ id, input, runner? }] }`. A case
 * that carries its own runner (a LeetCode format problem generates one per
 * level) runs under that one. The command prints one JSON array of results on
 * stdout.
 */
import { readFileSync } from 'node:fs'
import { performance } from 'node:perf_hooks'
import { pathToFileURL } from 'node:url'
import { runJavaScript } from '../src/lib/runtime/jsHarness'

export interface JsCaseRun {
  id: string
  ok: boolean
  stdout: string
  stderr: string
  ms: number
}

export async function runJsCases(
  user: string,
  runner: string,
  cases: { id: string; input: string; runner?: string }[],
): Promise<JsCaseRun[]> {
  const results: JsCaseRun[] = []
  for (const test of cases) {
    const started = performance.now()
    const run = await runJavaScript({ userCode: user, runnerCode: test.runner ?? runner, input: test.input })
    results.push({
      id: test.id,
      ok: run.ok,
      stdout: run.stdout,
      stderr: run.stderr,
      ms: Math.round(performance.now() - started),
    })
  }
  return results
}

const invokedDirectly = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href

if (invokedDirectly) {
  const path = process.argv[2]
  if (!path) {
    console.error('usage: node --import tsx scripts/js_cases.ts <payload.json>')
    process.exit(2)
  }
  const payload = JSON.parse(readFileSync(path, 'utf-8')) as {
    user: string
    runner: string
    cases: { id: string; input: string; runner?: string }[]
  }
  const results = await runJsCases(payload.user, payload.runner, payload.cases)
  process.stdout.write(JSON.stringify(results))
}
