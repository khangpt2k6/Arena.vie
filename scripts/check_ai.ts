/**
 * Live check of the AI round against a real model: the chat stream, the agent
 * loop (real pytest in a temp dir, every write auto-accepted) and the
 * scorecard. Calls the paid API, so it is not part of `npm run verify`.
 *
 *   npm run check-ai [-- <problem-slug>]
 *
 * Key from OPENAI_API_KEY or OPEN_AI_API_KEY in .env.local. Model from
 * AI_MODEL (default gpt-5.4-mini). Python with pytest must be on the path.
 */
import { execFileSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, relative } from 'node:path'
import { streamAssist } from '../src/lib/ai/assistant'
import type { AiSettings, AssistMessage } from '../src/lib/ai/assistant'
import { completeAssist } from '../src/lib/ai/assistant'
import { runAgent, toolArgs } from '../src/lib/ai/agent'
import { gradeRequest, measure, parseReading, scorecardOf } from '../src/lib/ai/grade'
import type { Submission } from '../src/lib/ai/grade'
import { freshReplay, Recorder } from '../src/lib/replay/recorder'

const slug = process.argv[2] ?? 'ai-ride-fares'
const root = join('src/problems/codebase', slug, 'workspace')
const PYTHON = process.platform === 'win32' ? 'py' : 'python3'

function envKey(): string {
  if (process.env.OPENAI_API_KEY) return process.env.OPENAI_API_KEY
  try {
    const line = readFileSync('.env.local', 'utf-8').split(/\r?\n/).find((entry) => entry.startsWith('OPEN_AI_API_KEY='))
    if (line) return line.slice('OPEN_AI_API_KEY='.length).trim()
  } catch {
    /* No .env.local. */
  }
  throw new Error('Set OPENAI_API_KEY, or OPEN_AI_API_KEY in .env.local.')
}

function readTree(dir: string): Record<string, string> {
  const files: Record<string, string> = {}
  const walk = (at: string) => {
    for (const name of readdirSync(at)) {
      const full = join(at, name)
      if (name === '__pycache__' || name === '.pytest_cache') continue
      if (statSync(full).isDirectory()) walk(full)
      else files[relative(dir, full).replace(/\\/g, '/')] = readFileSync(full, 'utf-8')
    }
  }
  walk(dir)
  return files
}

function pytest(files: Record<string, string>, args: string[]): { output: string; code: number } {
  const dir = mkdtempSync(join(tmpdir(), 'arena-ai-'))
  try {
    for (const [path, text] of Object.entries(files)) {
      mkdirSync(dirname(join(dir, path)), { recursive: true })
      writeFileSync(join(dir, path), text)
    }
    try {
      const output = execFileSync(PYTHON, args, { cwd: dir, encoding: 'utf-8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 60_000 })
      return { output, code: 0 }
    } catch (error) {
      const failed = error as { stdout?: string; stderr?: string; status?: number }
      return { output: `${failed.stdout ?? ''}${failed.stderr ?? ''}`, code: failed.status ?? 1 }
    }
  } finally {
    // Windows can hold a lock on a file pytest just closed. A leftover temp dir is harmless.
    try {
      rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
    } catch {
      /* Left for the OS to clean up. */
    }
  }
}

function run(files: Record<string, string>, command: string): { output: string; code: number } {
  const words = command.trim().split(/\s+/)
  if (words[0] === 'pytest') return pytest(files, ['-m', 'pytest', '-q', '-p', 'no:cacheprovider', ...words.slice(1)])
  return pytest(files, words.slice(1))
}

const summary = (output: string) => output.trim().split('\n').slice(-1)[0]

async function main() {
  const settings: AiSettings = {
    mode: 'custom',
    baseUrl: 'https://api.openai.com/v1',
    apiKey: envKey(),
    model: process.env.AI_MODEL ?? 'gpt-5.4-mini',
  }
  const starter = readTree(root)
  let files = { ...starter }
  const failures: string[] = []
  console.log(`Problem ${slug}, ${Object.keys(files).length} files, model ${settings.model}\n`)

  // 1. Chat, streamed.
  let t = Date.now()
  const chat = await streamAssist(
    { problem: slug, files: { 'README.md': files['README.md'] }, messages: [{ role: 'user', content: 'In two sentences, what is Stage 1 asking for?' }] },
    settings,
    () => undefined,
  )
  console.log(`[chat] ${chat.model} in ${Date.now() - t} ms\n${chat.text}\n`)
  if (!chat.text.trim()) failures.push('chat answered empty')

  // 2. Agent, on the real repo with real pytest.
  const before = run(files, 'pytest')
  console.log(`[agent] tests before: ${summary(before.output)}`)
  t = Date.now()
  const history: AssistMessage[] = [{ role: 'user', content: 'Run the tests, find the Stage 1 bug and fix it at its source. Then rerun the tests.' }]
  const tape = new Recorder(freshReplay(slug, starter, starter, Date.now()), starter, () => undefined)
  tape.asked(history[0].content, 'agent')
  const done = await runAgent({
    problem: slug,
    readme: files['README.md'],
    history,
    settings,
    signal: new AbortController().signal,
    host: {
      paths: () => Object.keys(files),
      read: (path) => files[path],
      propose: async (change) => {
        console.log(`  write ${change.path}: ${change.reason}`)
        tape.proposed(change.id, change.path, change.after, change.reason, 'live')
        tape.decided(change.id, true, true)
        files = { ...files, [change.path]: change.after }
        return true
      },
      run: async (command) => {
        const result = run(files, command)
        console.log(`  ran ${command} -> exit ${result.code}, ${summary(result.output)}`)
        tape.ran('agent', command, result.code, result.output)
        return result
      },
    },
    onUpdate: (next) => {
      const last = next[next.length - 1]
      for (const call of last.tool_calls ?? []) {
        if (call.function.name === 'read_file') console.log(`  read ${toolArgs(call).path}`)
      }
    },
  })
  const final = done.history[done.history.length - 1]
  const calls = done.history.flatMap((message) => message.tool_calls ?? []).map((call) => call.function.name)
  const after = run(files, 'pytest')
  console.log(`[agent] ${done.model}, ${calls.length} tool calls in ${Date.now() - t} ms`)
  console.log(`[agent] tests after: ${summary(after.output)}`)
  console.log(`[agent] final word:\n${final.content}\n`)
  if (!calls.includes('run_command')) failures.push('agent never ran the tests')
  if (!calls.includes('write_file')) failures.push('agent never wrote a fix')
  if (final.role !== 'assistant' || !final.content.trim()) failures.push('agent ended without a final answer')

  // 3. Scorecard, with the local pytest outcome standing in for the judge.
  const passed = Number(/(\d+) passed/.exec(after.output)?.[1] ?? 0)
  const failed = Number(/(\d+) failed/.exec(after.output)?.[1] ?? 0)
  const submission: Submission = {
    id: 'check',
    files,
    result: {
      status: failed ? 'wrong-answer' : 'accepted',
      cases: [],
      passed,
      total: passed + failed,
      notRun: 0,
      totalTimeMs: 0,
      levelsCleared: failed ? 0 : 1,
    },
    replay: tape.replay,
  }
  t = Date.now()
  const request = gradeRequest({ problem: slug, starter, submission, calls: [], spentMs: 25 * 60_000, budgetMinutes: 50, assisted: true })
  const answer = await completeAssist(request, settings)
  const reading = parseReading(answer.content, request)
  console.log(`[grade] ${answer.model} in ${Date.now() - t} ms`)
  if (!reading) failures.push(`scorecard did not parse: ${answer.content.slice(0, 300)}`)
  else {
    const card = scorecardOf(submission, measure(submission, null), reading, answer.model)
    console.log(`[grade] ${card.score}/100, ${card.verdict}: ${card.summary}`)
    for (const entry of card.dimensions) console.log(`  ${entry.key} ${entry.score}/4  ${entry.evidence}`)
  }

  console.log(failures.length ? `\nFAILED:\n- ${failures.join('\n- ')}` : '\nAll AI checks passed.')
  process.exit(failures.length ? 1 : 0)
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
