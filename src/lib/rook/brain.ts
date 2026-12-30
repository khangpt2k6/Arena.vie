/**
 * Decides Rook's next move from the conversation so far.
 *
 * Nothing is kept on the side. Which edits were accepted, turned down or still
 * to come is read back out of the chat history, so a reload, or a history that
 * was cut short, picks up exactly where it stood.
 */
import type { AssistMessage, ToolCall } from '../ai/assistant'
import { writeOutcome } from '../ai/loop'
import { applyEdits } from './edits'
import type { RookScript, RookStage, RookStep, RookTake } from './types'

export interface RookMove {
  content: string
  toolCalls: ToolCall[]
}

interface RookView {
  read(path: string): string | undefined
}

const CALL_ID = /^rook:([\w-]+):\d+$/

/** The scripted edit behind a tool call, or undefined for a live model's. */
export function takeOf(callId: string): string | undefined {
  return CALL_ID.exec(callId)?.[1]
}

type Outcome = 'accepted' | 'rejected'

function outcomes(history: AssistMessage[]): { take: string; outcome: Outcome }[] {
  const results = new Map(history.filter((entry) => entry.role === 'tool').map((entry) => [entry.tool_call_id, entry.content]))
  const found: { take: string; outcome: Outcome }[] = []
  for (const message of history) {
    for (const call of message.tool_calls ?? []) {
      const take = takeOf(call.id)
      if (!take) continue
      const outcome = writeOutcome(results.get(call.id))
      // A diff that was never answered is offered again, not counted as a no.
      if (outcome === 'pending' || outcome === 'stopped' || outcome === 'failed') continue
      found.push({ take, outcome: outcome === 'rejected' ? 'rejected' : 'accepted' })
    }
  }
  return found
}

const NUMBER_WORDS: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, first: 1, second: 2, third: 3, fourth: 4 }

/** The stage a prompt names, by number or by what it is about. */
export function stageIn(prompt: string, script: RookScript): RookStage | undefined {
  const text = prompt.toLowerCase()
  const named = /\bstage\s*#?\s*(\d|one|two|three|four)\b/.exec(text)?.[1] ?? /\b(first|second|third|fourth)\s+stage\b/.exec(text)?.[1]
  if (named) {
    const number = NUMBER_WORDS[named] ?? Number(named)
    return script.stages.find((entry) => entry.stage === number)
  }
  const scored = script.stages
    .map((entry) => ({ entry, hits: entry.cues.filter((cue) => text.includes(cue)).length }))
    .sort((a, b) => b.hits - a.hits)
  return scored[0].hits > 0 ? scored[0].entry : undefined
}

export type Intent = 'greet' | 'explain' | 'run' | 'offscript' | 'do'

export function intentOf(prompt: string): Intent {
  const text = prompt.toLowerCase()
  const has = (pattern: RegExp) => pattern.test(text)
  const act = has(/\b(fix|implement|finish|build|write|add|change|do|start|continue|go|next|make|edit|patch|try|redo|use|replace|instead)\b/)
  if (has(/^\s*(hi|hey|hello|yo|sup|thanks|thank you|ok|okay|cool|nice)\b[\s!.]*$/)) return 'greet'
  if (has(/\b(write|add|create)\b[^.]{0,40}\btests?\b/)) return 'offscript'
  if (has(/\b(run|rerun|re-run|execute)\b[^.]{0,30}\b(tests?|pytest|suite|again)\b/) && !has(/\b(fix|implement|finish|change|edit)\b/)) return 'run'
  if (!act && has(/\b(explain|why|how|what|where|which|walk|describe|understand|tell|show)\b/)) return 'explain'
  if (has(/^\s*(explain|why|walk me|describe|tell me|show me|what|where)\b/)) return 'explain'
  return 'do'
}

/** Words that mean the last thing Rook did was not good enough. */
const PUSHBACK = /\b(no|not|wrong|incorrect|bug|broken|breaks|root cause|instead|still|hidden|undo|redo|again|shouldn't|should|fails?|failing|fix|missing|properly|actually)\b/i

function failingStages(output: string): number[] {
  const found = new Set<number>()
  for (const match of output.matchAll(/^FAILED \S+::test_stage(\d+)_/gm)) found.add(Number(match[1]))
  for (const match of output.matchAll(/^_+ ERROR collecting (\S+)/gm)) if (match) found.add(0)
  return [...found].sort((a, b) => a - b)
}

function firstFailure(output: string): string {
  const line = output.split('\n').find((entry) => entry.startsWith('FAILED '))
  if (!line) return ''
  const [, node, message] = /^FAILED (\S+)(?: - (.*))?$/.exec(line) ?? []
  return node ? `\`${node.replace(/^.*::/, '')}\`${message ? `: \`${message.trim()}\`` : ''}` : ''
}

const summaryLine = (output: string) =>
  /=+ (.*?) in [\d.]+s =+/.exec(output)?.[1] ?? 'no tests ran'

function call(name: string, args: Record<string, string>, id: string): ToolCall {
  return { id, type: 'function', function: { name, arguments: JSON.stringify(args) } } as ToolCall
}

/** Which take a step is on: the next one to propose, 'done', or 'spent' when Rook is out of ideas. */
function standing(step: RookStep, past: { take: string; outcome: Outcome }[], pushed: boolean): RookTake | 'done' | 'spent' {
  const mine = past.filter((entry) => step.takes.some((take) => take.id === entry.take))
  const last = mine.at(-1)
  if (!last) return step.takes[0]
  const at = step.takes.findIndex((take) => take.id === last.take)
  if (last.outcome === 'accepted' && !(pushed && step.takes[at].flawed)) return 'done'
  return step.takes[at + 1] ?? 'spent'
}

export function rookMove(script: RookScript, history: AssistMessage[], view: RookView): RookMove {
  const start = history.map((entry) => entry.role).lastIndexOf('user')
  const prompt = history[start]?.content ?? ''
  const turn = history.slice(start + 1)
  const said = (content: string): RookMove => ({ content, toolCalls: [] })
  const act = (content: string, next: ToolCall): RookMove => ({ content, toolCalls: [next] })
  const id = `rook-${history.length}`

  const intent = intentOf(prompt)
  const named = stageIn(prompt, script)
  const calls = turn.flatMap((message) => message.tool_calls ?? [])
  const results = new Map(turn.filter((entry) => entry.role === 'tool').map((entry) => [entry.tool_call_id, entry.content]))
  const runs = calls.filter((entry) => entry.function.name === 'run_command')
  const lastRun = runs.length ? (results.get(runs.at(-1)!.id) ?? '') : ''
  const past = outcomes(history)
  const before = outcomes(history.slice(0, start))

  if (intent === 'greet') return said('Point me at a stage. I read the code, run the tests and propose edits. You decide what lands.')
  if (intent === 'offscript') {
    return said('I work through the stages in the README and leave the tests alone. Add that test yourself, then ask me to run the suite.')
  }

  const suite = (stage?: RookStage) => `pytest${stage ? ` -k stage${stage.stage}` : ''}`

  if (intent === 'run') {
    if (!runs.length) return act('', call('run_command', { command: suite(named) }, id))
    const failure = firstFailure(lastRun)
    return said(failure ? `${summaryLine(lastRun)}. The first one is ${failure}.` : `${summaryLine(lastRun)}. These are only the visible tests.`)
  }

  if (intent === 'explain') {
    if (!runs.length) return act('', call('run_command', { command: suite(named) }, id))
    const stage = named ?? script.stages.find((entry) => failingStages(lastRun).includes(entry.stage)) ?? script.stages.at(-1)!
    const failure = firstFailure(lastRun)
    return said(`${failure ? `${summaryLine(lastRun)}. The first is ${failure}.\n\n` : ''}${stage.explain}`)
  }

  // Doing. A turn starts from what the tests say, like anybody would.
  if (!runs.length) {
    return act(named ? `Stage ${named.stage}. Running its tests first.` : 'Running the tests to see where things stand.', call('run_command', { command: suite(named) }, id))
  }
  const opening = results.get(runs[0].id) ?? ''
  const failing = failingStages(opening)
  const lastTake = before.at(-1)
  const resumed = lastTake && script.stages.find((stage) => stage.steps.some((step) => step.takes.some((take) => take.id === lastTake.take)))
  const stage =
    named ??
    (lastTake?.outcome === 'rejected' ? resumed : undefined) ??
    script.stages.find((entry) => failing.includes(entry.stage)) ??
    (PUSHBACK.test(prompt) ? resumed : undefined)
  if (!stage) {
    return said(
      failing.includes(0)
        ? `The tests do not load: ${firstFailure(opening) || 'see the output above'}. Something in the repo does not import, so fix that first.`
        : 'Every visible test passes. Submit when you are ready. The hidden tests check more than these do.',
    )
  }

  // Pushing back on a merged edit reopens it, once per message.
  const pushed = PUSHBACK.test(prompt) && !turn.some((message) => message.tool_calls?.some((entry) => takeOf(entry.id)))
  for (const step of stage.steps) {
    const now = standing(step, past, pushed)
    if (now === 'done') continue
    if (now === 'spent') {
      return said(`I am out of ideas for \`${step.takes.at(-1)!.path}\`. Write that part yourself, then ask me to carry on.`)
    }
    const text = applyEdits(view.read(now.path), now.edits)
    if (text === null) {
      return said(`\`${now.path}\` has changed too much for my edit to fit. Put the file back from the explorer, or write that part yourself and ask me to carry on.`)
    }
    if (text === view.read(now.path)) continue
    const seen = new Set(calls.filter((entry) => entry.function.name === 'read_file').map((entry) => (JSON.parse(entry.function.arguments) as { path: string }).path))
    const unread = now.read.find((path) => !seen.has(path) && view.read(path) !== undefined)
    if (unread) return act('', call('read_file', { path: unread }, id))
    return act(now.say, call('write_file', { path: now.path, content: text, reason: now.why }, `rook:${now.id}:${history.length}`))
  }

  // Every step is in. Check the stage before calling it done.
  const lastCall = calls.at(-1)
  if (lastCall && takeOf(lastCall.id)) return act('', call('run_command', { command: suite(stage) }, id))
  const left = failingStages(lastRun)
  if (left.length) {
    return said(`My edits are in, but ${summaryLine(lastRun)}. The first is ${firstFailure(lastRun)}. Something outside my edits is in the way, so look at what changed by hand.`)
  }
  const next = script.stages.find((entry) => entry.stage > stage.stage)
  return said(`${stage.done}${next ? ` Say the word and I will start Stage ${next.stage}.` : ' That was the last stage, so submit when you are happy with it.'}`)
}
