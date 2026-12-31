/**
 * The scorecard for a finished codebase round.
 *
 * Whatever can be measured is measured. Correctness comes from the hidden
 * tests, and testing and use of the agent come from the recording, so those
 * three need no model and no key. A model scores only what has to be read:
 * the code and the approach. The total is worked out here from the bars it is
 * shown beside, and a quote that is not in the candidate's code is dropped.
 */
import { ASSIST_LIMITS } from './assistant'
import type { AssistRequest } from './assistant'
import { lineDiff } from '../../components/codebase/diff'
import type { JudgeResult } from '../judge'
import { clockOf, spell } from '../replay/story'
import type { Files, Replay, ReplayEvent } from '../replay/types'
import { scoreJudgment } from '../replay/verdict'
import type { CallMark, CallVerdict } from '../replay/verdict'

export const DIMENSIONS = {
  correctness: { label: 'Correctness', weight: 0.35, by: 'the tests' },
  verification: { label: 'Testing and verification', weight: 0.1, by: 'the recording' },
  ai_use: { label: 'AI collaboration', weight: 0.15, by: 'the recording' },
  quality: { label: 'Code quality', weight: 0.2, by: 'a model' },
  problem_solving: { label: 'Problem solving', weight: 0.2, by: 'a model' },
} as const

export type DimensionKey = keyof typeof DIMENSIONS
export const DIMENSION_KEYS = Object.keys(DIMENSIONS) as DimensionKey[]

export interface DimensionScore {
  key: DimensionKey
  /** 1 to 4. A 3 is a solid pass at intern or new grad level. */
  score: number
  evidence: string
}

const BANDS = [
  [88, 'Strong hire'],
  [75, 'Hire'],
  [62, 'Lean hire'],
  [45, 'Lean no hire'],
  [0, 'No hire'],
] as const
export type Verdict = (typeof BANDS)[number][1]

/** One submit, as it stood when the button was pressed. */
export interface Submission {
  id: string
  files: Files
  result: JudgeResult
  /** Everything up to it, or null when the round could not be recorded. */
  replay: Replay | null
}

export interface Scorecard {
  at: number
  /** The submission it scores. */
  of?: string
  model: string
  /** 0 to 100, the weighted mean of the dimension scores, held down when tests fail. */
  score: number
  verdict: Verdict
  /** Why the score is lower than the bars alone would make it. */
  capped?: string
  summary: string
  dimensions: DimensionScore[]
  strengths: string[]
  improvements: string[]
  tests: { passed: number; total: number }
}

// ---------------------------------------------------------------- measured

const some = (count: number, noun: string) => `${count} ${noun}${count === 1 ? '' : 's'}`

/** The events that led to the last submit. What came after it was not graded. */
function beforeSubmit(events: readonly ReplayEvent[]): readonly ReplayEvent[] {
  const last = events.reduce((found, event, at) => (event.k === 'submit' ? at : found), -1)
  return last < 0 ? events : events.slice(0, last)
}

const isChange = (event: ReplayEvent) => event.k === 'edit' || (event.k === 'call' && event.yes)

function correctnessOf({ passed, total }: { passed: number; total: number }): DimensionScore {
  const rate = total ? passed / total : 0
  return {
    key: 'correctness',
    score: rate === 1 ? 4 : rate >= 0.8 ? 3 : rate >= 0.5 ? 2 : 1,
    evidence: `${passed} of ${total} tests pass, hidden ones included.`,
  }
}

function verificationOf(events: readonly ReplayEvent[]): DimensionScore | null {
  const round = beforeSubmit(events)
  const changes = round.flatMap((event, at) => (isChange(event) ? [at] : []))
  if (changes.length === 0) return null
  const runs = round.flatMap((event, at) => (event.k === 'run' ? [{ at, yours: event.by === 'you' }] : []))
  const yours = runs.filter((run) => run.yours)
  const lastChange = changes[changes.length - 1]
  const last = runs.filter((run) => run.at > lastChange)
  const alongTheWay = yours.some((run) => run.at > changes[0] && run.at < lastChange)

  const say = (score: number, evidence: string): DimensionScore => ({ key: 'verification', score, evidence })
  if (runs.length === 0) return say(1, 'Nothing was run before the submit.')
  if (last.length === 0) return say(2, 'The last run came before the final change, so what was submitted had never been run.')
  if (yours.length === 0) return say(3, 'Only the agent ran the code. The last run came after the final change.')
  const count = yours.length === 1 ? 'once' : `${yours.length} times`
  if (!last.some((run) => run.yours)) return say(3, `You ran the code ${count}. After the final change only the agent did.`)
  return say(alongTheWay ? 4 : 3, `You ran the code ${count}, ${yours.length === 1 ? '' : 'the last time '}after the final change.`)
}

const RIGHT: readonly CallMark[] = ['brilliant', 'catch', 'good', 'quiet']

function aiUseOf(calls: readonly CallVerdict[]): DimensionScore | null {
  const { score, counts } = scoreJudgment(calls)
  if (score === null) return null
  const right = RIGHT.reduce((sum, mark) => sum + counts[mark], 0)
  const merged = calls.filter((call) => call.moment.yes)
  const flawed = counts.mistake + counts.blunder
  const evidence = [
    `${right} of ${some(calls.length, 'call')} on the agent's edits ${calls.length === 1 ? 'was' : 'were'} right.`,
    flawed ? `${some(flawed, 'merged edit')} had a bug.` : '',
    merged.length ? `You checked ${merged.filter((call) => call.checked).length} of the ${merged.length} you merged.` : '',
  ]
  return { key: 'ai_use', score: score >= 85 ? 4 : score >= 65 ? 3 : score >= 40 ? 2 : 1, evidence: evidence.filter(Boolean).join(' ') }
}

/** The dimensions nobody has to be asked about. `calls` is null until the review has graded them. */
export function measure({ result, replay }: Submission, calls: readonly CallVerdict[] | null): DimensionScore[] {
  return [correctnessOf(result), replay && verificationOf(replay.events), calls && aiUseOf(calls)].filter((entry) => entry !== null)
}

// ------------------------------------------------------------------- total

export function overallScore(dimensions: readonly DimensionScore[]): number {
  let weighted = 0
  let weights = 0
  for (const entry of dimensions) {
    weighted += (entry.score / 4) * DIMENSIONS[entry.key].weight
    weights += DIMENSIONS[entry.key].weight
  }
  return weights ? Math.round((weighted / weights) * 100) : 0
}

/** Tidy code does not make up for code that does not work. */
function capOf({ passed, total }: { passed: number; total: number }): { most: number; why: string } | null {
  const rate = total ? passed / total : 0
  if (rate < 0.5) return { most: 50, why: 'More than half of the tests fail, so the score stops at 50.' }
  if (rate < 0.8) return { most: 70, why: 'More than a fifth of the tests fail, so the score stops at 70.' }
  return null
}

// --------------------------------------------------------------- the model

/** What a model said about the parts that need reading. */
export interface Reading {
  dimensions: DimensionScore[]
  summary: string
  strengths: string[]
  improvements: string[]
}

const WORD = /[A-Za-z_][A-Za-z0-9_]{2,}/g

/** The sentences whose quoted code really is in `source`. A made-up quote is worse than none. */
export function grounded(text: string, source: string): string {
  const known = new Set(source.match(WORD))
  return text
    .split(/(?<=[.!?])\s+/)
    .filter((sentence) => (sentence.match(/`[^`]+`/g) ?? []).every((quote) => (quote.match(WORD) ?? []).every((word) => known.has(word))))
    .join(' ')
}

const lines = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((entry): entry is string => typeof entry === 'string' && entry.trim() !== '').slice(0, 3) : []

/**
 * The part of a model's answer that is used, or null when a score is missing.
 * Tolerates a fence or prose around the JSON. Whatever it says about the
 * dimensions that are measured is ignored, and so is any verdict.
 */
export function parseReading(answer: string, request: AssistRequest): Reading | null {
  const start = answer.indexOf('{')
  const end = answer.lastIndexOf('}')
  if (start < 0 || end <= start) return null
  let body: Record<string, unknown>
  try {
    body = JSON.parse(answer.slice(start, end + 1)) as Record<string, unknown>
  } catch {
    return null
  }
  const source = [...Object.entries(request.files).flat(), ...request.messages.map((message) => message.content)].join('\n')
  const found = new Map<string, DimensionScore>()
  for (const entry of Array.isArray(body.dimensions) ? body.dimensions : []) {
    const { key, score, evidence } = (entry ?? {}) as Record<string, unknown>
    if (typeof key !== 'string' || !(key in DIMENSIONS) || found.has(key) || typeof score !== 'number') continue
    const value = Math.round(score)
    if (!(value >= 1 && value <= 4)) continue
    found.set(key, { key: key as DimensionKey, score: value, evidence: typeof evidence === 'string' ? grounded(evidence, source) : '' })
  }
  if (!found.has('quality') || !found.has('problem_solving')) return null
  return {
    dimensions: [...found.values()],
    summary: typeof body.summary === 'string' ? grounded(body.summary, source) : '',
    strengths: lines(body.strengths)
      .map((line) => grounded(line, source))
      .filter(Boolean),
    improvements: lines(body.improvements),
  }
}

/**
 * The finished card. What was measured wins over what the model said about
 * the same thing. Its view of the AI collaboration counts only in a round
 * where the assistant was asked for help but never proposed an edit.
 */
export function scorecardOf(submission: Submission, measured: readonly DimensionScore[], reading: Reading, model: string): Scorecard {
  const { result, replay } = submission
  const asked = replay?.events.some((event) => event.k === 'ask') ?? false
  const dimensions = DIMENSION_KEYS.flatMap((key) => {
    const known = measured.find((entry) => entry.key === key)
    if (known) return [known]
    if (key === 'correctness' || key === 'verification' || (key === 'ai_use' && !asked)) return []
    return reading.dimensions.filter((entry) => entry.key === key)
  })
  const mean = overallScore(dimensions)
  const cap = capOf(result)
  const held = cap !== null && mean > cap.most
  const score = held ? cap.most : mean
  return {
    at: Date.now(),
    of: submission.id,
    model,
    score,
    verdict: BANDS.find(([least]) => score >= least)![1],
    ...(held ? { capped: cap.why } : {}),
    summary: reading.summary,
    dimensions,
    strengths: reading.strengths,
    improvements: reading.improvements,
    tests: { passed: result.passed, total: result.total },
  }
}

// ------------------------------------------------------------- the request

const PROMPT_CHARS = 300
/** A changed file past this is data, not code. Its name and size are enough. */
const LONGEST_FILE = 24_000

const quoted = (text: string) =>
  text.length <= PROMPT_CHARS ? `"${text}"` : `"${text.slice(0, PROMPT_CHARS)}" (the first ${PROMPT_CHARS} of ${text.length.toLocaleString('en-US')} characters)`

const FOUND: Record<CallMark, string> = {
  brilliant: 'It had a bug the visible tests do not show.',
  catch: 'It had a bug.',
  good: 'It was right.',
  quiet: 'It changed no test.',
  missed: 'It was right.',
  mistake: 'It had a bug the visible tests do not show.',
  blunder: 'It broke tests that were passing.',
}

/** The round, one line for each thing that happened. */
function storyOf(events: readonly ReplayEvent[], calls: readonly CallVerdict[]): string[] {
  const marks = new Map(calls.map((call) => [call.moment.id, call.mark]))
  const told: string[] = []
  let editing = ''
  for (const event of beforeSubmit(events)) {
    const say = (what: string) => told.push(`${clockOf(event.t)} ${what}`)
    if (event.k !== 'edit') editing = ''
    if (event.k === 'edit' && event.p.path !== editing) {
      editing = event.p.path
      say(`edited ${editing} by hand`)
    } else if (event.k === 'open') say(`opened ${event.path}`)
    else if (event.k === 'ask') say(`asked the ${event.to === 'agent' ? 'agent' : 'chat assistant'}: ${quoted(event.text)}`)
    else if (event.k === 'diff') say(`the agent proposed an edit to ${event.p.path}: ${quoted(event.why)}`)
    else if (event.k === 'call') {
      const mark = marks.get(event.id)
      const how = event.auto ? 'merged unseen, auto-accept was on' : `${event.yes ? 'merged it' : 'turned it down'} after ${spell(event.ms)}`
      say(`${how}.${mark ? ` ${FOUND[mark]}` : ''}`)
    } else if (event.k === 'run') {
      const outcome = event.passed === undefined ? `exit code ${event.code}` : `${event.passed} passed, ${event.failed ?? 0} failed`
      say(`${event.by === 'you' ? 'ran' : 'the agent ran'} ${event.cmd} (${outcome})`)
    } else if (event.k === 'submit') say(`submitted, ${event.passed} of ${event.total} tests passed`)
    else if (event.k === 'peek') say('opened the reference solution')
  }
  return told
}

/** Drops lines from the middle until the rest fits. How a round starts and ends says the most. */
function fit(all: string[], limit: number): string[] {
  let size = all.reduce((sum, line) => sum + line.length + 1, 0)
  if (size <= limit) return all
  const kept = [...all]
  let dropped = 0
  while (size > limit - 40 && kept.length) {
    size -= kept.splice(Math.floor(kept.length / 2), 1)[0].length + 1
    dropped += 1
  }
  kept.splice(Math.ceil(kept.length / 2), 0, `(${dropped} lines left out)`)
  return kept
}

/**
 * The scoring request: the spec, the diff and the changed files as "files",
 * and what happened in the round as the one message, all inside the server's
 * limits. The spec is the problem's own README, whatever the candidate did to
 * theirs.
 */
export function gradeRequest({
  problem,
  starter,
  submission,
  calls,
  spentMs,
  budgetMinutes,
  assisted,
}: {
  problem: string
  starter: Files
  submission: Submission
  calls: readonly CallVerdict[]
  spentMs: number
  budgetMinutes: number
  assisted: boolean
}): AssistRequest {
  const { files, result, replay } = submission
  const paths = [...new Set([...Object.keys(starter), ...Object.keys(files)])].filter((path) => starter[path] !== files[path]).sort()
  const long = (path: string) => Math.max(files[path]?.length ?? 0, starter[path]?.length ?? 0) > LONGEST_FILE

  const shared: Record<string, string> = {}
  let room = ASSIST_LIMITS.fileChars - 2_000
  const share = (path: string, text: string) => {
    if (path.length + text.length > room) return false
    shared[path] = text
    room -= path.length + text.length
    return true
  }
  if (starter['README.md']) share('README.md', starter['README.md'])
  const diff: string[] = []
  let diffRoom = Math.floor(room / 2)
  for (const path of paths) {
    const head = `--- ${path}${!(path in starter) ? ' (new file)' : !(path in files) ? ' (deleted)' : ''}`
    let part = path in files && !long(path) ? `${head}\n${lineDiff(starter[path] ?? '', files[path]).join('\n')}` : head
    if (long(path)) part = `${head}\n(${(files[path] ?? starter[path]).length.toLocaleString('en-US')} characters, not shown)`
    if (part.length > diffRoom) part = `${head}\n(too long to show here)`
    diff.push(part)
    diffRoom -= part.length
  }
  share('changes.diff', diff.join('\n\n') || '(The candidate changed nothing.)')
  for (const path of paths) if (path in files && path !== 'README.md' && !long(path)) share(path, files[path])

  const failing = result.cases
    .filter((entry) => entry.status !== 'passed')
    .slice(0, 8)
    .map((entry) => `  ${entry.test.sample ? entry.test.id : 'hidden test'}: ${((entry.actual || entry.stderr).trim().split('\n').at(-1) ?? '').slice(0, 200)}`)
  const edited = paths.filter((path) => path.startsWith('tests/') && path in starter)
  const did = (kind: ReplayEvent['k']) => replay?.events.some((event) => event.k === kind) ?? false
  const chatOnly = assisted && did('ask') && !did('diff')
  const head = [
    `Round: ${assisted ? 'AI-assisted' : 'solo, no AI'}. ${chatOnly ? 'Score ai_use' : 'Leave ai_use out'}.`,
    `Hidden tests: ${result.passed}/${result.total} passed (${result.status})`,
    ...(failing.length ? ['Failing:', ...failing] : []),
    ...(edited.length ? [`Visible tests the candidate changed: ${edited.join(', ')}`] : []),
    `Time spent: ${spell(spentMs)} of a ${budgetMinutes} min budget`,
    'What happened, in order:',
  ].join('\n')
  const story = replay ? storyOf(replay.events, calls) : ['(not recorded)']
  const content = `${head}\n${fit(story, ASSIST_LIMITS.messageChars - head.length - 1).join('\n')}`

  return { kind: 'grade', problem, files: shared, messages: [{ role: 'user', content }] }
}

// ----------------------------------------------------------------- storage

const STORE_PREFIX = 'oop-arena.ai-scorecards.v1:'
const KEEP = 5

export function loadScorecards(slug: string): Scorecard[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORE_PREFIX + slug) ?? '[]') as unknown
    return Array.isArray(parsed) ? (parsed as Scorecard[]).filter((entry) => typeof entry?.score === 'number' && Array.isArray(entry.dimensions)) : []
  } catch {
    return []
  }
}

/** Newest first, the last few kept so a solver can see the trend. */
export function saveScorecard(slug: string, card: Scorecard): Scorecard[] {
  const next = [card, ...loadScorecards(slug)].slice(0, KEEP)
  try {
    localStorage.setItem(STORE_PREFIX + slug, JSON.stringify(next))
  } catch {
    /* Blocked. The card still shows for this visit. */
  }
  return next
}
