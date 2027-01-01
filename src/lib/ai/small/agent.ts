/**
 * The agent for a model that runs on the candidate's own computer.
 *
 * A model of a few billion weights writes a decent function and gets lost in a
 * repository. So it is not sent looking. The tests run first, the files the
 * task is about are opened for it, and what is left is the one part it is good
 * at: writing the function that changes, in a form an engine with a grammar
 * cannot leave.
 *
 * It cannot use a debugger either, so it is shown what one would show: the
 * calls the failing test made, with their arguments and results. A model that
 * has no chance of working out that a rate is a cent short sees at once that
 * `to_cents('1.15')` gave 114. And as a wrong value can only come from code
 * that ran, those functions are the only ones it may change. Where something
 * is missing and not wrong, it gets the list of what is still to be written,
 * and writes that before it may touch anything else.
 *
 * It works in a scratch copy. Every edit is tried against the visible tests
 * there, and one that did not help is taken back before the next. What the
 * candidate gets to see is what is left at the end, one diff per file, as the
 * same tool call every other agent makes. Passing the visible tests is as far
 * as this goes. Whether it follows the README is for the candidate to say.
 */
import { readingOf } from '../../rook/words'
import { inCircles } from '../local/circles'
import { clip, toolArgs, writeOutcome } from '../loop'
import type { AgentHost, Think } from '../loop'
import type { AssistMessage, ToolCall } from '../../../../supabase/functions/_shared/assistant'
import { callsIn, filesFor, gapsIn, homesOf, outline, readmeFor, stagesIn, tokensIn } from './context'
import { grammarFor, parseAction } from './grammar'
import { placeIn, placesIn, sourceOf, splice } from './splice'
import { MISSING, effectOf, outcomeOf } from './trial'
import type { Effect, Outcome } from './trial'

export interface PlainMessage {
  role: 'system' | 'user' | 'assistant'
  content: string
}

/** Whatever runs the model: this tab, the browser itself, or a server on this computer. */
export type Generate = (
  messages: PlainMessage[],
  options: { maxTokens: number; signal: AbortSignal; grammar?: string; temperature?: number; onText?: (text: string) => void },
) => Promise<{ text: string; model: string }>

/** One edit tried in the scratch copy, for the panel to show while the agent works. */
export interface Trial {
  path: string
  /** The function: "Promo.discount". */
  place: string
  effect: Effect
  /** "1 failed, 2 passed" */
  summary: string
}

/** What one action may take: a function with a line on why. */
const ANSWER_TOKENS = 1_000
const OUTPUT_CHARS = 1_600
/** Replies in a row that got nowhere. After these a small model is guessing. */
const PATIENCE = 5
const MAX_REPLIES = 16
/** On a slow computer that is a long wait. After this, the first reply that leads nowhere is the last one. */
const LONG_MS = 5 * 60_000
const MAX_FILES = 12
/** The steps that show are small and most need no model, so a turn may have more of them. */
export const SMALL_STEPS = 40

const ACT = `You are a coding agent in a small Python repository. The candidate gives you a task. You are shown the files the task needs and what the tests say. Every edit you make is tested at once and you see the result.

Reply with ONE action. It starts with a line NOTE that names the cause or the idea in one or two sentences. Then one of these.

EDIT writes one function, whole, from its def to its end. Name the file and the function:

NOTE A loan that ends today is counted as late, because the check is >= and has to be >.
EDIT library/loans.py is_late
\`\`\`python
def is_late(loan: Loan, today: date) -> bool:
    """Late from the day after the due date."""
    return today > loan.due
\`\`\`

A method has its class in front. Write it from the left margin, without the class line:

NOTE README step 2 says a closed branch raises BranchClosed before the member is checked.
EDIT library/desk.py Desk.lend
\`\`\`python
def lend(self, book: Book, member: Member) -> Loan:
    if self.closed:
        raise BranchClosed(self.name)
    self._check(member)
    return self._loans.add(book, member)
\`\`\`

What is not there yet has the word new in front:

NOTE README step 2 names an error the project does not have.
EDIT library/errors.py new BranchClosed
\`\`\`python
class BranchClosed(LibraryError):
    """The branch takes no loans today."""
\`\`\`

READ shows a file you have not seen:

NOTE The limit per member lives in another file.
READ library/members.py

DONE when nothing is left to change:

NOTE Every step of the README is in place and the tests pass.
DONE

Rules:
- One function per EDIT. The next one comes in your next reply.
- Fix the cause, not the place where it shows.
- Follow the README to the letter: rounding, the order of the checks, which error.
- Use the helpers the project already has. Imports are added for you.`

const TELL = `You are a coding agent in a small Python repository, talking to the candidate who works on it. Answer the question from the files and the test output you are shown.

- A few short sentences or a short list. No preamble.
- Name the files and functions you mean in backticks.
- Say what you do not know. Never say a test passes unless the output says so.
- Do not write out a solution unless you are asked for one.`

interface Step {
  name: string
  path: string
  command: string
  result: string
}

/** What happened since the candidate last said something. */
function turnOf(history: AssistMessage[]) {
  const start = history.map((message) => message.role).lastIndexOf('user')
  const said = history.slice(0, start + 1).filter((message) => message.role === 'user').map((message) => message.content)
  const asked = said.at(-1) ?? ''
  const results = new Map(history.filter((message) => message.role === 'tool').map((message) => [message.tool_call_id, message.content]))
  const steps = history.slice(start + 1).flatMap((message): Step[] =>
    (message.tool_calls ?? []).map((call) => {
      const { path = '', command = '' } = toolArgs(call)
      return { name: call.function.name, path, command, result: results.get(call.id) ?? '' }
    }),
  )
  // "Try again" is about the stage that was named last.
  const stages = said.map(stagesIn).filter((named) => named.length).at(-1) ?? []
  return { start, asked, stages: [...new Set(stages)], steps, reading: readingOf(asked) }
}

const shown = (path: string, text: string) => `${path}:\n\`\`\`\n${clip(text, 9_000).trimEnd()}\n\`\`\``

/** The last edit the candidate turned down, so a second try is not the same one. */
function turnedDown(history: AssistMessage[], before: number): string {
  for (let index = before - 1; index >= 0 && history[index].role !== 'user'; index -= 1) {
    const [call] = history[index].tool_calls ?? []
    if (call?.function.name !== 'write_file' || writeOutcome(history[index + 1]?.content) !== 'rejected') continue
    return `Before this you proposed an edit to ${toolArgs(call).path} and the candidate said no. It was: ${history[index].content}`
  }
  return ''
}

const SAID: Record<Effect, string> = {
  passes: 'All of these tests pass now.',
  better: 'That helped. What is left:',
  other: 'The edit is in. The tests still fail:',
  same: 'That changed nothing in the tests, so it was taken back. The cause is somewhere else.',
  worse: 'That broke more than it fixed, so it was taken back.',
  crashes: 'The code you wrote stops with an error itself, so it was taken back.',
}

/** The same for an edit made before the talk started over. */
const WENT: Partial<Record<Effect, string>> = { same: 'changed nothing', worse: 'broke more than it fixed', crashes: 'stopped with an error itself' }

interface Written {
  path: string
  place: string
  code: string
  note: string
  effect: Effect
}

/** Decides the next move with a small model. Made anew for every message of the candidate. */
export function smallThink({
  problem,
  host,
  generate,
  window: room,
  grammar = true,
  onText,
  onTrial,
}: {
  problem: string
  host: AgentHost
  generate: Generate
  /** How many tokens the model can hold, its answer included. */
  window: number
  /** Whether the engine can be held to a grammar. */
  grammar?: boolean
  /** The answer as it is being written. */
  onText?: (text: string) => void
  onTrial?: (trial: Trial) => void
}): Think {
  /** The edits that held up in the scratch copy, in the order they were made. */
  const kept: Written[] = []
  /** The talk with the model. It only grows, so an engine keeps what it has read. */
  let talk: PlainMessage[] | null = null
  let told = 0
  let worked = false
  let replies = 0
  let idle = 0
  const started = Date.now()
  let model = ''
  let last: Outcome | null = null
  let parting = ''

  /** A file with the kept edits in it. Made from what the candidate has now, so their own changes stay. */
  const scratch = (path: string): string | undefined => {
    let text = host.read(path)
    for (const edit of kept) {
      if (edit.path !== path) continue
      const next = splice(path, text, edit.code, edit.place, homes)
      if ('text' in next) text = next.text
    }
    return text
  }
  let homes = homesOf(host)
  /** Functions that were tried and are fine, or at least not the answer. Off the table until something moves. */
  const tried = new Set<string>()
  /** The edits that were taken back and the functions it wrote down unchanged, so it hears of them after the talk started over. */
  const dropped: Written[] = []
  const fine: string[] = []
  const changed = () => [...new Set(kept.map((edit) => edit.path))]
  const paths = () => [...new Set([...host.paths(), ...changed()])].sort()
  const over = () => Object.fromEntries(changed().map((path) => [path, scratch(path)!]))
  /** The project with the kept edits in it. */
  const work = { paths, read: scratch }

  /**
   * An edit that only changed how the tests fail was kept as a step on the
   * way. When they pass it may turn out that it was none, so each of these is
   * left out once, and what is not missed stays out.
   */
  const prune = async (suite: string, signal: AbortSignal) => {
    for (const edit of kept.filter((entry) => entry.effect === 'other')) {
      const at = kept.indexOf(edit)
      kept.splice(at, 1)
      const { code } = await host.run(suite, over())
      if (signal.aborted) throw new DOMException('Stopped', 'AbortError')
      if (code !== 0) kept.splice(at, 0, edit)
    }
  }

  return async (history, signal) => {
    const { start, asked, stages, steps, reading } = turnOf(history)
    const tells = reading.intent === 'explain' || reading.intent === 'greet' || reading.intent === 'run'
    const suite = `pytest${stages.length === 1 ? ` -k stage${stages[0]}` : ''}`
    const look = `${suite} --calls`
    const runs = steps.filter((step) => step.name === 'run_command')
    const reads = steps.filter((step) => step.name === 'read_file').map((step) => step.path)
    const move = (content: string, name: string, args: Record<string, string>) => ({
      content,
      toolCalls: [{ id: `small-${history.length}`, type: 'function', function: { name, arguments: JSON.stringify(args) } } satisfies ToolCall],
      model,
    })
    const say = (content: string) => ({ content, toolCalls: [], model })

    // Moves that need no model. The tests first, so everybody knows where things stand.
    if (!talk && !runs.length && (reading.intent !== 'explain' || reading.tests) && reading.intent !== 'greet') {
      return move(stages.length === 1 ? `First, where Stage ${stages[0]} stands.` : 'First, where the tests stand.', 'run_command', { command: look })
    }
    const now = runs.length ? outcomeOf(runs.at(-1)!.result) : null

    const system = tells ? TELL : ACT
    const readme = readmeFor(host.read('README.md') ?? '', stages)
    const map = paths().map((path) => outline(path, host.read(path) ?? '')).join('\n')
    const opening = [system, `Project: ${problem}`, `Its files:\n${map}`, readme && `README.md:\n\n${readme}`].filter(Boolean).join('\n\n')

    // A test that stops at a part that is missing has no wrong value in it to look for.
    const trailOf = (outcome: Outcome | null) => (outcome?.calls && !MISSING.test(outcome.how) ? outcome.calls : null)
    /** What is not written yet and was not given up on. */
    const gaps = (outcome: Outcome | null) => (outcome && !outcome.passed ? gapsIn(work, stages, outcome.output).filter((gap) => !tried.has(`${gap.path} ${gap.place}`)) : [])
    const says = (outcome: Outcome | null) => {
      if (!outcome) return ''
      const trail = trailOf(outcome)
      const calls = trail ? `\n\nWhat ${trail.test} called, with arguments and results. Look for the first result that is wrong. The cause is in one of the functions it went through:\n\`\`\`\n${trail.story}\n\`\`\`` : ''
      const todo = gaps(outcome).map(({ path, place, says }) => `\n- ${path} ${place}${says && !says.startsWith('(') ? ` ${says}` : says}`)
      return `\`${suite}\` says:\n\`\`\`\n${clip(outcome.output, OUTPUT_CHARS).trim()}\n\`\`\`${calls}${todo.length ? `\n\nStill to write, one in every EDIT:${todo.join('')}` : ''}`
    }

    // Then the files the task is about, as many as fit.
    if (!talk && reading.intent !== 'greet') {
      let left = room - tokensIn(opening) - ANSWER_TOKENS * 1.6 - tokensIn(asked) - tokensIn(says(now))
      const wanted: string[] = []
      const trail = trailOf(now)
      const named = `${asked}\n${readme}`
      const about = filesFor(host, asked, now?.output ?? '', stages).filter(
        (path) => !trail || trail.ran.get(path)?.some((name) => !name.includes('__')) || named.includes(path.slice(path.lastIndexOf('/') + 1)),
      )
      for (const path of about.slice(0, MAX_FILES)) {
        const size = tokensIn(host.read(path) ?? '') + 12
        if (size > left) continue
        left -= size
        wanted.push(path)
      }
      const next = wanted.find((path) => !reads.includes(path))
      if (next) return move('', 'read_file', { path: next })
    }

    const open = (): PlainMessage[] => [
      { role: 'system', content: opening },
      {
        role: 'user',
        content: [
          ...reads.map((path) => shown(path, scratch(path) ?? '')),
          says(last ?? now),
          kept.length ? `Your edits so far, all in the files above:\n${kept.map((edit) => `- ${edit.path} ${edit.place}: ${edit.note}`).join('\n')}` : '',
          fine.length ? `Looked at already and right the way they are: ${fine.join(', ')}.` : '',
          dropped.length ? `Tried and taken back:\n${dropped.slice(-4).map((edit) => `- ${edit.path} ${edit.place} ${WENT[edit.effect]}: ${clip(edit.note, 200)}`).join('\n')}` : '',
          turnedDown(history, start),
          `Task: ${asked}`,
        ]
          .filter(Boolean)
          .join('\n\n'),
      },
    ]

    if (tells) {
      const answer = await generate(open(), { maxTokens: ANSWER_TOKENS, signal, onText })
      model = answer.model
      return say(answer.text)
    }

    // Whether the task is to get these tests to pass. If not, they only have to stay the way they are.
    const base = now ?? { summary: '', passed: true, failed: [], how: '', output: '', calls: null, raised: null }
    const aimed = !base.passed && (stages.length > 0 || reading.tests || /\b(?:fix|bug|fail|implement|finish|complete|pass)/i.test(asked))
    last ??= base

    const settle = (words: string) => {
      worked = true
      parting = words
    }

    while (!worked) {
      if (!talk) talk = open()
      else {
        const news = steps.slice(told).filter((step) => step.name === 'read_file')
        if (news.length) talk.push({ role: 'user', content: [...news.map((step) => shown(step.path, scratch(step.path) ?? step.result)), 'Next action?'].join('\n\n') })
      }
      told = steps.length
      const trail = trailOf(last)
      // Out of room: start over with the files as they are now instead of losing the beginning.
      if (talk.reduce((sum, message) => sum + tokensIn(message.content) + 6, ANSWER_TOKENS) > room) talk = open()

      if (replies >= MAX_REPLIES || idle >= PATIENCE || (idle > 0 && Date.now() - started > LONG_MS)) {
        settle('')
        break
      }
      const missing = [...`${asked}\n${readme}`.matchAll(/`([\w./-]+\/[\w-]+\.py)`/g)].map((match) => match[1]).filter((path) => !paths().includes(path))
      /** What can still be the cause: it ran, and it was not ruled out. A constructor only when nothing else is left. */
      const suspects = () => {
        const inReach = [...new Set([...reads, ...changed()])]
          .filter((path) => path.endsWith('.py') && !path.startsWith('tests/'))
          .map((path) => ({ path, places: placesIn(scratch(path) ?? '').filter((place) => !tried.has(`${path} ${place}`)) }))
        const ran = inReach.map(({ path, places }) => ({ path, places: places.filter((place) => trail?.ran.get(path)?.some((name) => name === place || name.startsWith(`${place}.`))) }))
        const plain = ran.map(({ path, places }) => ({ path, places: places.filter((place) => !place.endsWith('__')) }))
        return [plain, ran].find((files) => files.some(({ places }) => places.length)) ?? inReach
      }
      const allowed = {
        read: paths().filter((path) => !reads.includes(path) && !path.startsWith('tests/') && !path.endsWith('__init__.py') && path !== 'README.md'),
        edit: [...suspects(), ...[...new Set(missing)].map((path) => ({ path, places: [] }))],
        gaps: aimed ? gaps(last) : [],
      }
      // Stuck at one idea it would write that one again and again, so it gets warmer with every reply that led nowhere.
      const temperature = Math.min(0.8, 0.2 + 0.15 * idle)
      const answer = await generate(talk, { maxTokens: ANSWER_TOKENS, signal, onText, temperature, ...(grammar ? { grammar: grammarFor(allowed) } : {}) })
      if (signal.aborted) throw new DOMException('Stopped', 'AbortError')
      replies += 1
      model = answer.model
      const text = answer.text.replace(/<think>[\s\S]*?(<\/think>|$)/g, '').trim()
      talk.push({ role: 'assistant', content: text })
      const again = (why: string) => {
        idle += 1
        talk!.push({ role: 'user', content: why })
      }

      if (inCircles(text)) {
        again('You repeat yourself. Name one function that can give the wrong value, in one sentence, and write it.')
        continue
      }
      const parsed = parseAction(text)
      if (!parsed) {
        again('That is not an action. Reply with a line NOTE and then EDIT, READ or DONE.')
        continue
      }
      const { note, action } = parsed
      if (action.kind === 'done') {
        // It says it is finished and the tests say it is not. Once is worth a second look.
        if (aimed && !last.passed && idle === 0 && kept.length) again('The tests still fail. Go on with the next EDIT, or use DONE again if you cannot.')
        else settle(note)
        continue
      }
      if (action.kind === 'run') {
        again('The tests run after every EDIT without asking.')
        continue
      }
      if (action.kind === 'read') {
        if (host.read(action.path) !== undefined && !reads.includes(action.path)) return move(note, 'read_file', { path: action.path })
        again(reads.includes(action.path) ? `You were shown ${action.path} already.` : `There is no file ${action.path}.`)
        continue
      }

      // It talks about a file it has never seen. Better to show it that than to try what it made up.
      const unseen = [...note.matchAll(/[\w./-]+\.py|(?<=`)\w+/g)]
        .map(([name]) => (name.endsWith('.py') ? allowed.read.find((path) => path.endsWith(name)) : homes.get(name)))
        .find((path) => path && path !== action.path && allowed.read.includes(path) && host.read(path) !== undefined)
      if (unseen && tokensIn(scratch(unseen) ?? '') + talk.reduce((sum, message) => sum + tokensIn(message.content) + 6, ANSWER_TOKENS) < room) {
        return move(note, 'read_file', { path: unseen })
      }

      // A function it names in the file that imports it is still the one in the file that has it.
      const home = homes.get(action.place.split('.')[0])
      const path = home && !placesIn(scratch(action.path) ?? '').includes(action.place.split('.')[0]) ? home : action.path
      const before = scratch(path)
      const place = placeIn(before ?? '', action.place)
      const spot = `${path} ${place}`
      const next = splice(path, before, action.code, place, homes)
      if ('why' in next) {
        again(next.why)
        continue
      }
      // What the function leans on, for when it is not the one to blame.
      const calls = callsIn(action.code, work).filter((call) => call.place !== place && !tried.has(`${call.path} ${call.place}`)).map((call) => `${call.place} in ${call.path}`)
      const elsewhere = () => {
        const left = trail ? suspects().filter(({ places }) => places.length).map(({ path, places }) => `\n- ${path}: ${places.join(', ')}`) : []
        return `${calls.length ? ` It uses ${calls.slice(0, 5).join(', ')}. Is one of those wrong?` : ' Which function does the wrong value come from?'}${left.length ? `\n\nNot ruled out yet:${left.join('')}` : ''}`
      }
      if (next.text === before) {
        tried.add(spot)
        fine.push(`${place} in ${path}`)
        again(`That is what the file says already, so ${place || 'this'} is not the cause.${elsewhere()}`)
        continue
      }
      const written: Written = { path, place, code: action.code, note, effect: 'other' }
      kept.push(written)
      const { output, code } = await host.run(look, over())
      if (signal.aborted) throw new DOMException('Stopped', 'AbortError')
      const after = outcomeOf(`exit code ${code}\n${output}`)
      const was = sourceOf(before ?? '', place)
      const fresh = !was || /\bNotImplementedError\b/.test(was)
      let effect = effectOf(last, after, { path, place, fresh })
      // The first of four stubs is work done, even if the tests stop at the next one with the same words.
      if (effect === 'same' && aimed && fresh) effect = 'other'
      written.effect = effect
      onTrial?.({ path, place, effect, summary: after.summary })
      const holds = effect === 'passes' || effect === 'better' || (aimed ? effect === 'other' : effect !== 'worse')
      if (!holds) {
        kept.pop()
        // The same function twice for the worse: it is the idea that is wrong, and it will not let go of it.
        if (effect === 'same' || dropped.some((edit) => edit.path === path && edit.place === place)) tried.add(spot)
        dropped.push(written)
        if (effect === 'crashes') again(`${SAID.crashes}\n\`\`\`\n${clip(after.raised!.text, 500)}\n\`\`\`\nWrite ${place} again without that error.`)
        else again(`${SAID[effect]}${effect === 'worse' ? ` With it the tests said:\n\`\`\`\n${clip(after.how, 500)}\n\`\`\`\n` : ''}${elsewhere()}`)
        continue
      }
      tried.clear()
      dropped.length = 0
      fine.length = 0
      idle = effect === 'other' && !fresh ? idle + 1 : 0
      last = after
      homes = homesOf(work)
      if (aimed && after.passed) {
        await prune(suite, signal)
        settle('')
      } else talk.push({ role: 'user', content: aimed ? `${SAID[effect]}\n\n${says(after)}\n\nNext action?` : 'The edit is in and no test broke. Next action?' })
    }

    // What held up goes to the candidate, a file at a time. Not worth a diff: edits that moved nothing.
    const got = !aimed || last.passed || effectOf(base, last) === 'better'
    const answered = steps.filter((step) => step.name === 'write_file')
    const ready = got ? changed().filter((path) => !answered.some((step) => step.path === path) && scratch(path) !== host.read(path)) : []
    if (ready.length) {
      const [path] = ready
      const notes = [...new Set(kept.filter((edit) => edit.path === path).map((edit) => edit.note))]
      const tried = aimed && !answered.length ? `\n\nIn a scratch copy, \`${suite}\` now says: ${last.summary}.${ready.length > 1 ? ` ${ready.length} files change, this is the first.` : ''}` : ''
      return move(`${notes.join(' ')}${tried}`, 'write_file', { path, content: scratch(path)!, reason: notes.join(' ') })
    }
    if (answered.length && steps.at(-1)?.name === 'write_file') return move('', 'run_command', { command: suite })
    if (!answered.length) {
      if (!aimed) {
        const words = parting || 'I found nothing to change.'
        return say(base.passed && now ? `${words}\n\nThese tests passed before I looked, so they cannot tell you whether that is right. Check it against the README.` : words)
      }
      return say(`${parting ? `${parting}\n\n` : ''}Nothing I tried in a scratch copy got further than this: ${last.summary}. Point me at the cause, or ask for a smaller step.`)
    }
    const end = outcomeOf(runs.at(-1)?.result ?? '')
    const rest = end.passed ? 'Those are only the visible tests. Read the diff against the README before you move on.' : 'That is as far as I get. Point me at the cause, or take it from here.'
    return say(`\`${suite}\`: ${end.summary}.\n\n${rest}`)
  }
}
