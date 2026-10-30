/**
 * The AI scorecard for a finished codebase round.
 *
 * The model reads the spec, the diff, the hidden test results and how the
 * solver worked, and scores each dimension 1 to 4. The overall number is
 * computed here from those scores, not taken from the model, so it always
 * agrees with the bars it is shown beside.
 */
import { ASSIST_LIMITS } from './assistant'
import type { AssistMessage, AssistRequest } from './assistant'
import { toolArgs, writeOutcome } from './agent'
import { lineDiff } from '../../components/codebase/diff'
import type { JudgeResult } from '../judge'

export const DIMENSIONS = {
  correctness: { label: 'Correctness', weight: 0.35 },
  quality: { label: 'Code quality', weight: 0.2 },
  problem_solving: { label: 'Problem solving', weight: 0.2 },
  verification: { label: 'Testing and verification', weight: 0.1 },
  ai_use: { label: 'AI collaboration', weight: 0.15 },
} as const

export type DimensionKey = keyof typeof DIMENSIONS

export const VERDICTS = ['Strong hire', 'Hire', 'Lean hire', 'Lean no hire', 'No hire'] as const
export type Verdict = (typeof VERDICTS)[number]

export interface Scorecard {
  at: number
  model: string
  /** 0 to 100, the weighted mean of the dimension scores. */
  score: number
  verdict: Verdict
  summary: string
  dimensions: { key: DimensionKey; score: number; evidence: string }[]
  strengths: string[]
  improvements: string[]
  tests: { passed: number; total: number }
}

const STORE_PREFIX = 'oop-arena.ai-scorecards.v1:'
const KEEP = 5

export function overallScore(dimensions: Scorecard['dimensions']): number {
  let weighted = 0
  let weights = 0
  for (const entry of dimensions) {
    weighted += (entry.score / 4) * DIMENSIONS[entry.key].weight
    weights += DIMENSIONS[entry.key].weight
  }
  return weights ? Math.round((weighted / weights) * 100) : 0
}

const strings = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((entry): entry is string => typeof entry === 'string' && entry.trim() !== '').slice(0, 3) : []

/** The scorecard in a model's answer, or null when it is not one. Tolerates a fence or prose around the JSON. */
export function parseScorecard(
  text: string,
  assisted: boolean,
): Pick<Scorecard, 'score' | 'verdict' | 'summary' | 'dimensions' | 'strengths' | 'improvements'> | null {
  const start = text.indexOf('{')
  const end = text.lastIndexOf('}')
  if (start < 0 || end <= start) return null
  let body: Record<string, unknown>
  try {
    body = JSON.parse(text.slice(start, end + 1)) as Record<string, unknown>
  } catch {
    return null
  }
  const seen = new Set<string>()
  const dimensions: Scorecard['dimensions'] = []
  for (const entry of Array.isArray(body.dimensions) ? body.dimensions : []) {
    if (typeof entry !== 'object' || entry === null) continue
    const { key, score, evidence } = entry as Record<string, unknown>
    if (typeof key !== 'string' || !(key in DIMENSIONS) || seen.has(key)) continue
    if (key === 'ai_use' && !assisted) continue
    const value = typeof score === 'number' ? Math.round(score) : Number.NaN
    if (!(value >= 1 && value <= 4)) continue
    seen.add(key)
    dimensions.push({ key: key as DimensionKey, score: value, evidence: typeof evidence === 'string' ? evidence : '' })
  }
  if (!seen.has('correctness')) return null
  dimensions.sort((a, b) => Object.keys(DIMENSIONS).indexOf(a.key) - Object.keys(DIMENSIONS).indexOf(b.key))
  const verdict = VERDICTS.find((entry) => entry.toLowerCase() === String(body.verdict ?? '').trim().toLowerCase())
  const score = overallScore(dimensions)
  return {
    score,
    // A model that skips the verdict gets one read off its own scores.
    verdict: verdict ?? (score >= 88 ? 'Strong hire' : score >= 75 ? 'Hire' : score >= 62 ? 'Lean hire' : score >= 45 ? 'Lean no hire' : 'No hire'),
    summary: typeof body.summary === 'string' ? body.summary : '',
    dimensions,
    strengths: strings(body.strengths),
    improvements: strings(body.improvements),
  }
}

function minutes(ms: number): string {
  return `${Math.max(1, Math.round(ms / 60_000))} min`
}

/** One line per agent step, for the round report. */
function agentLog(history: AssistMessage[]): string[] {
  const results = new Map(history.filter((m) => m.role === 'tool').map((m) => [m.tool_call_id, m.content]))
  const lines: string[] = []
  for (const message of history) {
    if (message.role === 'user') lines.push(`Candidate: ${message.content.slice(0, 300)}`)
    for (const call of message.tool_calls ?? []) {
      const { path, command } = toolArgs(call)
      const result = results.get(call.id) ?? ''
      if (call.function.name === 'write_file') lines.push(`  agent wrote ${path} (${writeOutcome(result)})`)
      else if (call.function.name === 'run_command') lines.push(`  agent ran ${command} (${result.split('\n')[0]})`)
      else if (call.function.name === 'read_file') lines.push(`  agent read ${path}`)
    }
  }
  return lines
}

/**
 * The scoring request: the spec, the diff and changed files as "files", and
 * the round report as the one message. Kept inside the server's limits by
 * dropping whole changed files first, then cutting the report.
 */
export function gradeRequest({
  problem,
  starter,
  files,
  result,
  spentMs,
  budgetMinutes,
  testRuns,
  assisted,
  chat,
  agent,
}: {
  problem: string
  starter: Record<string, string>
  files: Record<string, string>
  result: JudgeResult
  spentMs: number
  budgetMinutes: number
  testRuns: number
  assisted: boolean
  chat: AssistMessage[]
  agent: AssistMessage[]
}): AssistRequest {
  const changed = Object.keys(files)
    .filter((path) => starter[path] !== files[path])
    .sort()
  const deleted = Object.keys(starter).filter((path) => !(path in files))
  const diff = [
    ...changed.map((path) => `--- ${path}${path in starter ? '' : ' (new file)'}\n${lineDiff(starter[path] ?? '', files[path]).join('\n')}`),
    ...deleted.map((path) => `--- ${path} (deleted)`),
  ].join('\n\n')

  const shared: Record<string, string> = {}
  if (files['README.md'] ?? starter['README.md']) shared['README.md'] = files['README.md'] ?? starter['README.md']
  shared['changes.diff'] = diff || '(The candidate changed nothing.)'
  let used = Object.values(shared).reduce((sum, text) => sum + text.length, 0)
  for (const path of changed) {
    if (path === 'README.md' || used + files[path].length > ASSIST_LIMITS.fileChars) continue
    shared[path] = files[path]
    used += files[path].length
  }

  const failing = result.cases
    .filter((entry) => entry.status !== 'passed')
    .slice(0, 8)
    .map((entry) => `  ${entry.test.sample ? entry.test.id : 'hidden test'}: ${(entry.actual || entry.stderr).trim().split('\n').slice(-1)[0] ?? ''}`)
  const report = [
    `Round: ${assisted ? 'AI-assisted (score ai_use)' : 'solo, no AI (leave ai_use out)'}`,
    `Hidden tests: ${result.passed}/${result.total} passed (${result.status})`,
    ...(failing.length ? ['Failing:', ...failing] : []),
    `Time spent: ${minutes(spentMs)} of a ${budgetMinutes} min budget`,
    `Times the candidate ran tests or code in the terminal: ${testRuns}${assisted ? ' (runs the agent made on their behalf are in the agent session below and count as verification too)' : ''}`,
  ]
  if (assisted) {
    const prompts = chat.filter((m) => m.role === 'user').map((m, index) => `  ${index + 1}. ${m.content.slice(0, 300)}`)
    report.push(prompts.length ? `Chat prompts to the assistant:\n${prompts.join('\n')}` : 'Chat prompts to the assistant: none')
    const log = agentLog(agent)
    report.push(log.length ? `Agent session:\n${log.join('\n')}` : 'Agent session: not used')
  }
  let content = report.join('\n')
  if (content.length > ASSIST_LIMITS.messageChars) content = `${content.slice(0, ASSIST_LIMITS.messageChars - 20)}\n(report cut)`

  return { kind: 'grade', problem, files: shared, messages: [{ role: 'user', content }] }
}

export function loadScorecards(slug: string): Scorecard[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORE_PREFIX + slug) ?? '[]') as unknown
    return Array.isArray(parsed) ? (parsed as Scorecard[]).filter((entry) => typeof entry?.score === 'number') : []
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
