/**
 * Decides Rook's next move from the conversation so far.
 *
 * Nothing is kept on the side. Which edits were accepted, turned down or still
 * to come is read back out of the chat history, so a reload, or a history that
 * was cut short, picks up exactly where it stood.
 */
import type { AssistMessage, ToolCall } from '../ai/assistant'
import { toolArgs } from '../ai/loop'
import { applyEdits } from './edits'
import { answersIn, takeOf, topicOf, yourPart } from './topic'
import type { RookScript, RookStage, RookStep, RookTake } from './types'
import { whoseWork } from './whose'
import type { RookView } from './whose'
import { readingOf, stageIn } from './words'

export interface RookMove {
  content: string
  toolCalls: ToolCall[]
}

const stageOfTest = (node: string) => Number(/::(?:\w+::)?test_stage(\d+)_/.exec(node)?.[1] ?? 0)

/** The tests a run says failed, earliest stage first. A file that does not import is stage 0. */
function failuresIn(output: string): { node: string; stage: number; message: string }[] {
  const failed = [...output.matchAll(/^FAILED (\S+)(?: - (.*))?$/gm)].map(([, node, message]) => ({ node, stage: stageOfTest(node), message: message?.trim() ?? '' }))
  const unread = [...output.matchAll(/^_+ ERROR collecting (\S+)/gm)].map(([, node]) => ({ node, stage: 0, message: '' }))
  return [...unread, ...failed].sort((a, b) => a.stage - b.stage)
}

function firstFailure(output: string): string {
  const [first] = failuresIn(output)
  return first ? `\`${first.node.replace(/^.*::/, '')}\`${first.message ? `: \`${first.message}\`` : ''}` : ''
}

const summaryLine = (output: string) => /=+ (.*?) in [\d.]+s =+/.exec(output)?.[1] ?? 'no tests ran'

function call(name: string, args: Record<string, string>, id: string): ToolCall {
  return { id, type: 'function', function: { name, arguments: JSON.stringify(args) } } as ToolCall
}

/** The case for an edit that is already in. A step that was right at once argues for it when turned down, the others say why their last edit is right. */
function defence(step: RookStep): string {
  const [first, last] = [step.takes[0], step.takes.at(-1)!]
  if (JSON.stringify(first.edits) !== JSON.stringify(last.edits)) return last.note
  return last.say.replace(/^I would (?:keep|leave|merge) [^.]*\. /, '').replace(/\s*Same edit[^.]*\.?$/, '')
}

const outOfIdeas = (step: RookStep) => `I am out of ideas for \`${step.takes.at(-1)!.path}\`.`

export function rookMove(script: RookScript, history: AssistMessage[], view: RookView): RookMove {
  const start = history.map((entry) => entry.role).lastIndexOf('user')
  const prompt = history[start]?.content ?? ''
  const turn = history.slice(start + 1)
  const said = (content: string): RookMove => ({ content, toolCalls: [] })
  const act = (content: string, next: ToolCall): RookMove => ({ content, toolCalls: [next] })
  const id = `rook-${history.length}`

  const answers = answersIn(script, history)
  const before = answers.filter((entry) => entry.at < start)
  const calls = turn.flatMap((message) => message.tool_calls ?? [])
  const results = new Map(turn.filter((entry) => entry.role === 'tool').map((entry) => [entry.tool_call_id, entry.content]))
  const runs = calls.filter((entry) => entry.function.name === 'run_command')
  const lastRun = runs.length ? (results.get(runs.at(-1)!.id) ?? '') : ''
  const suite = (stage?: RookStage) => `pytest${stage ? ` -k stage${stage.stage}` : ''}`

  const reading = readingOf(prompt)
  const { intent } = reading
  if (intent === 'greet' || (reading.forward && !before.length && /^\W*(ok|okay|cool|nice)\b\W*$/i.test(prompt))) {
    return said('Point me at a stage. I read the code, run the tests and propose edits. You decide what lands.')
  }
  if (intent === 'offscript') {
    return said('I work through the stages in the README and leave the tests alone. Add that test yourself, then ask me to run the suite.')
  }
  if (intent === 'run') {
    if (!runs.length) return act('', call('run_command', { command: suite(stageIn(prompt, script)) }, id))
    const failure = firstFailure(lastRun)
    return said(failure ? `${summaryLine(lastRun)}. The first one is ${failure}.` : `${summaryLine(lastRun)}. These are only the visible tests.`)
  }

  // ----------------------------------------------------- what is in, and whose it is
  const { thrownOut, byHand, touched } = whoseWork(answers, view)
  const isIn = (take: RookTake) => {
    const now = view.read(take.path)
    return now !== undefined && applyEdits(now, take.edits) === now
  }
  const lastOf = (step: RookStep) => answers.filter((entry) => entry.step === step).at(-1)
  const wasTold = (step: RookStep, since: number) => history.slice(since, start).some((entry) => entry.role === 'assistant' && entry.content.startsWith(outOfIdeas(step)))

  const topic = topicOf(script, prompt, reading, before, history[start - 1]?.content ?? '', byHand)
  if (topic.keep) return said(`I would keep that one. ${defence(topic.step!)}`)

  /** The next edit for a step, or why there is none: it is in, the candidate has taken it over, or Rook has nothing left. */
  const standing = (stage: RookStage, step: RookStep): RookTake | 'in' | 'theirs' | 'spent' => {
    const last = lastOf(step)
    const lost = last && thrownOut(last)
    const rest = step.takes.slice(last ? step.takes.indexOf(last.take) + 1 : 0)
    // An edit that writes the whole file would take the candidate's lines with it.
    const following = rest.find((take) => !take.edits.some((edit) => edit.kind === 'file') || !touched(take.path))
    const asked = topic.step === step
    const goesOn = reading.forward || reading.claims
    if (last?.yes && !lost) return last.take.flawed && asked && last.at < start ? (following ?? rest[0]) : 'in'
    if (isIn(step.takes.at(-1)!)) return 'in'
    if (lost || (asked && topic.agreed)) return following ?? step.takes.at(-1)!
    const theirs = byHand(step, last?.at)
    if (!last) return theirs || !following ? 'theirs' : following
    // Turned down, and something later in the stage was answered since: that part was left to the candidate.
    const passed = answers.some((entry) => entry.at > last.at && entry.stage === stage && stage.steps.indexOf(entry.step) > stage.steps.indexOf(step))
    if (passed && !asked && (goesOn || topic.step)) return 'theirs'
    if (reading.claims || (reading.forward && theirs)) return 'theirs'
    if (following) return following
    if (!wasTold(step, last.at)) return 'spent'
    return goesOn ? 'theirs' : last.take
  }
  const hasWork = (stage: RookStage) => stage.steps.some((step) => !['in', 'theirs'].includes(standing(stage, step) as string))
  /** Whether a stage has a part that nobody has written, as far as anyone can tell without running it. */
  const unfinished = (stage: RookStage) =>
    stage.steps.some((step) => {
      const last = lastOf(step)
      return !(last?.yes && !thrownOut(last)) && !isIn(step.takes.at(-1)!) && !byHand(step, last?.at)
    })

  /** The first stage with something left to do: a red test, or work that no visible test asks for. */
  const openStage = (red: ReadonlySet<number>) => {
    const failing = script.stages.filter((stage) => red.has(stage.stage))
    if (reading.tests && failing.length) return failing.find(hasWork) ?? failing[0]
    // With a test file that does not import, any stage can be the one that is missing.
    const open = script.stages.filter((stage) => red.has(0) || red.has(stage.stage) || unfinished(stage))
    return open.find(hasWork) ?? failing[0] ?? (red.has(0) ? open.find(unfinished) : undefined)
  }

  const current = before.at(-1)?.stage
  if (intent === 'explain' && !topic.step) {
    if (!runs.length) return act('', call('run_command', { command: suite(topic.stage) }, id))
    const failure = firstFailure(lastRun)
    const stage = topic.stage ?? current ?? openStage(new Set(failuresIn(lastRun).map((entry) => entry.stage))) ?? script.stages.at(-1)!
    return said(`${failure ? `${summaryLine(lastRun)}. The first is ${failure}.\n\n` : ''}${stage.explain}`)
  }

  // ----------------------------------------------------- doing
  // A turn starts from what the tests say, like anybody would.
  if (!runs.length) {
    return act(topic.stage ? `Stage ${topic.stage.stage}. Running its tests first.` : 'Running the tests to see where things stand.', call('run_command', { command: suite(topic.stage) }, id))
  }
  const opening = results.get(runs[0].id) ?? ''
  const red = new Set(failuresIn(opening).map((entry) => entry.stage))
  const underWay = answers.at(-1) && answers.at(-1)!.at > start ? answers.at(-1)!.stage : undefined
  // What was thrown out goes first. The rest may have been built on it.
  const undone = script.stages.find((entry) => entry.steps.some((step) => answers.some((answer) => answer === lastOf(step) && thrownOut(answer)) && !isIn(step.takes.at(-1)!)))
  const stage = topic.stage ?? underWay ?? undone ?? (current && hasWork(current) && !reading.tests ? current : openStage(red))
  if (!stage) {
    return said(
      red.has(0)
        ? `The tests do not load: ${firstFailure(opening) || 'see the output above'}. Something in the repo does not import, so fix that first.`
        : 'Every visible test passes. Submit when you are ready. The hidden tests check more than these do.',
    )
  }

  const left: RookStep[] = []
  for (const step of topic.step ? [topic.step, ...stage.steps.filter((entry) => entry !== topic.step)] : stage.steps) {
    const next = standing(stage, step)
    if (next === 'in') continue
    if (next === 'theirs') {
      left.push(step)
      continue
    }
    if (next === 'spent') return said(`${outOfIdeas(step)} Write that part yourself, then ask me to carry on.`)
    const file = view.read(next.path)
    const text = applyEdits(file, next.edits)
    if (text === null) {
      return said(`\`${next.path}\` has changed too much for my edit to fit. Put the file back from the explorer, or write that part yourself and ask me to carry on.`)
    }
    if (text === file) continue
    const seen = new Set(calls.filter((entry) => entry.function.name === 'read_file').map((entry) => toolArgs(entry).path))
    const unread = next.read.find((path) => !seen.has(path) && view.read(path) !== undefined)
    if (unread) return act('', call('read_file', { path: unread }, id))
    return act(next.say, call('write_file', { path: next.path, content: text, reason: next.why }, `rook:${next.id}:${history.length}`))
  }

  // Every step is in. Check the stage before calling it done.
  const lastCall = calls.at(-1)
  if (lastCall && takeOf(lastCall.id)) return act('', call('run_command', { command: suite(stage) }, id))
  if (failuresIn(lastRun).length) {
    const so = `${summaryLine(lastRun)}. The first is ${firstFailure(lastRun)}.`
    if (left.length) return said(`The rest is in, but ${so} ${yourPart(stage, left[0])}`)
    const other = script.stages.find((entry) => entry !== stage && unfinished(entry))
    if (other) return said(`My edits are in, but ${so} Stage ${other.stage} is not finished, and this may need it. Say the word and I will do Stage ${other.stage}.`)
    return said(`My edits are in, but ${so} Something outside my edits is in the way, so look at what changed by hand.`)
  }
  const next = script.stages.find((entry) => entry !== stage && unfinished(entry))
  if (!next) return said(`${stage.done} That was the last stage, so submit when you are happy with it.`)
  const begun = answers.some((entry) => entry.stage === next)
  return said(`${stage.done} ${begun ? `Stage ${next.stage} is not finished yet. Say the word and I will do` : 'Say the word and I will start'} Stage ${next.stage}.`)
}
