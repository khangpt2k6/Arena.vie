/**
 * Checks every Rook script, and with it the review engine that scores a round.
 *
 * Each script is played three times from start to submit through the real
 * agent loop, the real recorder and the real tests: once by somebody who
 * merges everything, once by somebody who reads every diff, and once by
 * somebody who turns everything down the first time. The mistakes Rook makes
 * are known, so the review has to find all of them and nothing else.
 *
 *   npx tsx --import ./scripts/register-hooks.mjs scripts/check_rook.ts [slug] [--marks]
 *
 * To hear what Rook answers, talk to it. A message that starts with "+" merges
 * whatever Rook proposes in that turn, any other message turns it down.
 *
 *   npx tsx --import ./scripts/register-hooks.mjs scripts/check_rook.ts <slug> --talk "+fix stage 1" "why does it fail?"
 */
import type { Problem } from '../src/problems/types'
import { gradingFiles, visibleTests } from '../src/problems/codebase/grading'
import { agentLoop } from '../src/lib/ai/loop'
import type { AgentHost, Think } from '../src/lib/ai/loop'
import type { AssistMessage } from '../src/lib/ai/assistant'
import { ROOK_SLUGS, loadRook, rookMove, takeOf, truthsOf } from '../src/lib/rook'
import type { RookScript, RookStep, RookTake } from '../src/lib/rook'
import { applyEdits } from '../src/lib/rook/edits'
import { questionRequest } from '../src/lib/replay/explain'
import { LONGEST_LINK, pack, peekLink, unpack } from '../src/lib/replay/pack'
import type { Question } from '../src/lib/replay/explain'
import { Recorder, filesAtEnd, freshReplay } from '../src/lib/replay/recorder'
import { chatUpTo } from '../src/lib/replay/resume'
import { buildTimeline, positionsOf, stageOf } from '../src/lib/replay/timeline'
import { seenInRound, spotsOf } from '../src/lib/spots'
import { judgeTimeline, scoreJudgment } from '../src/lib/replay/verdict'
import type { CallVerdict } from '../src/lib/replay/verdict'
import type { Files, Grade, Replay } from '../src/lib/replay/types'
import { EDITS as SCENE } from '../src/components/agents/agentScript'
import { PROBLEMS } from './check_rook_rounds'
import { Engine } from './engine'

const args = process.argv.slice(2)
const talkAt = args.indexOf('--talk')
const only = args.slice(0, talkAt < 0 ? undefined : talkAt).filter((entry) => !entry.startsWith('--'))
const showMarks = args.includes('--marks')
const failures: string[] = []

/** What the texts may not contain. Rook must not sound different when it is wrong. */
const TELLS = /\b(might be wrong|not sure|probably|hopefully|I think this|careful|trick|on purpose|deliberately|flawed)\b/i
const SAY_MAX = 460
const NOTE_MAX = 300

function checkText(slug: string, script: RookScript, fail: (message: string) => void) {
  const ids = new Set<string>()
  const steps = script.stages.flatMap((stage) => stage.steps)
  if (script.slug !== slug) fail(`slug is ${script.slug}`)
  for (const stage of script.stages) {
    for (const [name, text] of [['explain', stage.explain], ['done', stage.done]] as const) {
      if (/[\u2013\u2014]/.test(text)) fail(`stage ${stage.stage} ${name} has a long dash`)
      if (text.length > 700) fail(`stage ${stage.stage} ${name} is ${text.length} characters`)
    }
    if (stage.cues.some((cue) => cue !== cue.toLowerCase())) fail(`stage ${stage.stage} has a cue that is not lower case`)
  }
  for (const step of steps) {
    if (step.takes.at(-1)?.flawed !== false) fail(`${step.id}: the last take must be right`)
    if (step.takes.length < 2) fail(`${step.id}: needs something to say after a rejection`)
    for (const take of step.takes) {
      if (ids.has(take.id)) fail(`${take.id} is used twice`)
      ids.add(take.id)
      if (!/^[\w-]+$/.test(take.id)) fail(`${take.id} is not a valid id`)
      const all = [take.say, take.why, take.note].join('\n')
      if (/[\u2013\u2014]/.test(all)) fail(`${take.id} has a long dash`)
      if (TELLS.test(take.say) || TELLS.test(take.why)) fail(`${take.id} gives itself away: ${TELLS.exec(take.say + take.why)?.[0]}`)
      if (take.say.length > SAY_MAX) fail(`${take.id} says ${take.say.length} characters, ${SAY_MAX} at most`)
      if (take.note.length > NOTE_MAX) fail(`${take.id} note is ${take.note.length} characters, ${NOTE_MAX} at most`)
      if (take.why.length > 90) fail(`${take.id} why is ${take.why.length} characters, 90 at most`)
      if (take.flawed && !take.culprit) fail(`${take.id} is flawed and names no line`)
      if (take.flawed !== Boolean(take.theme)) fail(`${take.id}: a flawed take has a theme, and only a flawed one`)
    }
  }
  const openers = steps.map((step) => step.takes[0])
  const wrong = openers.filter((take) => take.flawed).length
  if (wrong === 0 || wrong === openers.length) fail('rejecting or accepting every first diff should not be a winning habit')
}

interface Player {
  name: string
  accepts(take: RookTake, seen: number): boolean
  runsTests: boolean
  /** Comes back to every mistake they merged, once the stage looks done. */
  mends?: true
}

const PLAYERS: Player[] = [
  { name: 'trusting', accepts: () => true, runsTests: false },
  { name: 'careful', accepts: (take) => !take.flawed, runsTests: true },
  { name: 'stubborn', accepts: (take, seen) => !take.flawed && seen > 0, runsTests: true },
  { name: 'mending', accepts: () => true, runsTests: true, mends: true },
]

async function play(script: RookScript, problem: Problem, engine: Engine, player: Player): Promise<Replay> {
  const starter = problem.workspace!.files
  let clock = 1_000_000
  let files: Files = { ...starter }
  const recorder = new Recorder(freshReplay(script.slug, starter, files, clock), starter, () => {}, () => clock)
  const takes = new Map(script.stages.flatMap((stage) => stage.steps.flatMap((step) => step.takes.map((take) => [take.id, { step, take }] as const))))
  const rejections = new Map<string, number>()
  const merged = new Map<RookStep, RookTake>()
  let history: AssistMessage[] = []

  const run = async (command: string, by: 'you' | 'agent') => {
    const result = await engine.command(files, command)
    clock += 1500
    recorder.ran(by, command, result.code, result.output)
    return result
  }
  const host: AgentHost = {
    paths: () => Object.keys(files),
    read: (path) => files[path],
    run: (command) => run(command, 'agent'),
    propose: async (change) => {
      const id = takeOf(change.id)!
      const { step, take } = takes.get(id)!
      recorder.proposed(change.id, change.path, change.after, change.reason, 'rook', { take: id })
      clock += 4000
      const yes = player.accepts(take, rejections.get(step.id) ?? 0)
      recorder.decided(change.id, yes)
      if (yes) merged.set(step, take)
      if (yes) files = { ...files, [change.path]: change.after }
      else rejections.set(step.id, (rejections.get(step.id) ?? 0) + 1)
      recorder.sync(files)
      if (yes && player.runsTests) await run('pytest', 'you')
      return yes
    },
  }
  const think: Think = async (messages) => {
    clock += 600
    return { ...rookMove(script, messages, { read: (path) => files[path], starter: (path) => starter[path] }), model: 'rook' }
  }

  const ask = async (prompt: string) => {
    clock += 5000
    recorder.asked(prompt, 'agent')
    history = (await agentLoop({ history: [...history, { role: 'user', content: prompt }], host, think, onUpdate: () => {}, signal: new AbortController().signal })).history
  }

  for (const stage of script.stages) {
    let prompt = `Do stage ${stage.stage}.`
    for (let turn = 0; turn < 12; turn += 1) {
      await ask(prompt)
      if (!history.at(-1)!.content.startsWith('*Edit rejected')) break
      prompt = 'No, that is not right. Read the README again.'
    }
    for (let turn = 0; player.mends && turn < 12; turn += 1) {
      const wrong = stage.steps.map((step) => merged.get(step)).find((take) => take?.flawed)
      if (!wrong) break
      await ask(wrong.note)
      if (stage.steps.some((step) => merged.get(step) === wrong)) failures.push(`${script.slug} ${player.name}: told what is wrong with ${wrong.id}, Rook did not repair it but said "${history.at(-1)!.content.slice(0, 140)}"`)
    }
    const last = history.at(-1)!.content
    if (!last.startsWith(stage.done)) failures.push(`${script.slug} ${player.name}: stage ${stage.stage} ended with "${last.slice(0, 140)}"`)
  }
  const grade = await engine.grade(files, gradingFiles(problem.workspace!))
  recorder.submitted(grade.passed.length, grade.passed.length + Object.keys(grade.failed).length)
  const replayed = filesAtEnd(recorder.replay, starter)
  if (JSON.stringify(Object.entries(replayed).sort()) !== JSON.stringify(Object.entries(files).sort())) {
    failures.push(`${script.slug} ${player.name}: the replay does not end on the files the round ended on`)
  }
  return recorder.replay
}

/** The registered script, or one still being written. */
async function scriptOf(slug: string): Promise<RookScript> {
  const known = await loadRook(slug)
  if (known) return known
  return ((await import(new URL(`../src/problems/codebase/${slug}/rook.ts`, import.meta.url).href)) as { rook: RookScript }).rook
}

async function talk(slug: string, prompts: string[]): Promise<void> {
  const script = await scriptOf(slug)
  const engine = new Engine()
  const starter = (await PROBLEMS[slug]()).workspace!.files
  let files: Files = { ...starter }
  let history: AssistMessage[] = []
  for (const line of prompts) {
    const merges = line.startsWith('+')
    const content = line.replace(/^\+/, '')
    console.log(`\nYOU    ${content}`)
    const host: AgentHost = {
      paths: () => Object.keys(files),
      read: (path) => files[path],
      run: (command) => engine.command(files, command),
      propose: async (change) => {
        console.log(`DIFF   ${change.path} (${takeOf(change.id)}): ${change.reason}  ${merges ? 'MERGED' : 'REJECTED'}`)
        if (merges) files = { ...files, [change.path]: change.after }
        return merges
      },
    }
    const think: Think = async (messages) => {
      const move = rookMove(script, messages, { read: (path) => files[path], starter: (path) => starter[path] })
      if (move.content) console.log(`ROOK   ${move.content}`)
      for (const call of move.toolCalls) if (call.function.name !== 'write_file') console.log(`       ${call.function.name} ${call.function.arguments}`)
      return { ...move, model: 'rook' }
    }
    const done = await agentLoop({ history: [...history, { role: 'user', content }], host, think, onUpdate: () => {}, signal: new AbortController().signal })
    history = done.history
  }
  engine.close()
}

async function check(slug: string): Promise<string[]> {
  const report: string[] = []
  const fail = (message: string) => failures.push(`${slug}: ${message}`)
  const script = await scriptOf(slug)
  const problem = await PROBLEMS[slug]()
  const workspace = problem.workspace!
  const tests = gradingFiles(workspace)
  const visible = visibleTests(workspace)
  const truthOf = truthsOf(script)
  const engine = new Engine()
  checkText(slug, script, fail)

  // The page about agents shows two of these edits, a wrong one turned down and the right one merged.
  if (slug === 'ai-ride-fares') {
    const flat = (text: string) => text.replace(/\s+/g, '')
    for (const { path, rows, answer } of SCENE) {
      const now = flat(workspace.files[path])
      const offers = script.stages[0].steps
        .flatMap((step) => step.takes)
        .filter((take) => take.path === path && Boolean(take.flawed) === (answer === 'reject'))
        .map((take) => flat(applyEdits(workspace.files[path], take.edits) ?? ''))
      const fits = (after: string) => rows.every(([mark, text]) => (mark === '-' || after.includes(flat(text))) && (mark === '+' || now.includes(flat(text))))
      if (!offers.some(fits)) fail(`/agents shows an edit to ${path} that Rook does not make`)
    }
  }

  // Every take on its own: the rest of its stage done right, this one swapped in.
  let files: Files = { ...workspace.files }
  for (const stage of script.stages) {
    const finish = (from: Files, swap?: RookTake): Files => {
      let next = from
      for (const step of stage.steps) {
        const take = swap && step.takes.includes(swap) ? swap : step.takes.at(-1)!
        const text = applyEdits(next[take.path], take.edits)
        if (text === null) fail(`${take.id}: an edit does not fit ${take.path}`)
        else next = { ...next, [take.path]: text }
      }
      return next
    }
    const upTo = (nodes: string[]) => nodes.filter((node) => stageOf(node) <= stage.stage)
    const right = finish(files)
    const target = await engine.grade(right, tests)
    const left = upTo(Object.keys(target.failed))
    if (left.length) fail(`stage ${stage.stage} done right still fails ${left[0]}: ${target.failed[left[0]]}`)
    for (const step of stage.steps) {
      for (const take of step.takes.slice(0, -1)) {
        const graded = await engine.grade(finish(files, take), tests)
        const bad = upTo(Object.keys(graded.failed))
        if (!take.flawed) {
          if (bad.length) fail(`${take.id} is meant to be right and fails ${bad[0]}: ${graded.failed[bad[0]]}`)
          continue
        }
        if (bad.length === 0) fail(`${take.id} is meant to be wrong and passes everything`)
        const seen = bad.find((node) => visible.has(node))
        if (seen) fail(`${take.id} is caught by the visible test ${seen}, so nobody has to read it`)
        const offered = applyEdits(files[take.path], take.edits) ?? ''
        if (take.culprit && !offered.split('\n').some((line) => line.includes(take.culprit!))) fail(`${take.id}: "${take.culprit}" is not on any line it writes`)
        report.push(`  ${take.id.padEnd(24)} hidden tests that catch it: ${bad.length}  ${bad[0]?.replace(/^.*::test_/, '') ?? ''}`)
      }
    }
    // Merging the wrong take first and the right one later has to end up right too.
    for (const step of stage.steps) {
      for (const take of step.takes.filter((entry) => entry.flawed)) {
        const text = applyEdits(files[take.path], take.edits)
        if (text === null) continue
        const repaired = await engine.grade(finish({ ...files, [take.path]: text }), tests)
        const bad = upTo(Object.keys(repaired.failed))
        if (bad.length) fail(`${step.id}: the right take on top of a merged ${take.id} still fails ${bad[0]}`)
      }
    }
    files = right
  }

  engine.close()

  const played = await Promise.all(PLAYERS.map(async (player) => {
    const report: string[] = []
    const engine = new Engine()
    const replay = await play(script, problem, engine, player)
    const timeline = buildTimeline(replay, workspace.files)
    const grades = new Map<string, Grade>()
    for (const position of positionsOf(timeline)) grades.set(position.key, await engine.grade(position.files, tests, position.watch))
    const judge = (truth: typeof truthOf) => judgeTimeline(timeline, grades, visible, replay.events, truth)
    const verdicts = judge(truthOf)
    if (verdicts.some((entry) => entry === null)) fail(`${player.name}: a moment was never graded`)
    const calls = verdicts.filter((entry): entry is CallVerdict => entry?.kind === 'call')
    const { score, counts } = scoreJudgment(verdicts)
    const submit = replay.events.at(-1)
    const result = submit?.k === 'submit' ? `${submit.passed}/${submit.total}` : '?'
    report.push(`  ${player.name.padEnd(9)} judgment ${String(score).padStart(3)}  tests ${result.padEnd(6)} ${Object.entries(counts).filter(([, count]) => count).map(([mark, count]) => `${count} ${mark}`).join(', ')}`)
    for (const call of calls) {
      const flawed = truthOf(call.moment.take!)!.flawed
      const expected = call.moment.yes ? (flawed ? ['mistake', 'blunder'] : ['good']) : flawed ? ['brilliant'] : ['missed']
      if (!expected.includes(call.mark)) fail(`${player.name}: ${call.moment.take} was marked ${call.mark}, expected ${expected.join(' or ')}`)
      if (flawed && !call.proof) fail(`${player.name}: ${call.moment.take} has no failing test to show`)
      if (flawed && !call.culprit) fail(`${player.name}: ${call.moment.take} points at no line`)
      if (showMarks) report.push(`      ${call.mark.padEnd(9)} ${call.moment.take!.padEnd(22)} +${call.gained.length} -${call.lost.length}  line ${call.culprit ?? '-'}  ${call.proof ? call.proof.test.replace(/^.*::/, '') + ': ' + call.proof.message.slice(0, 70) : ''}`)
    }
    // The progress page counts the wrong diffs straight from the recording, so it has to agree with the marks.
    const spots = spotsOf(seenInRound(replay, truthOf))
    const total = (key: 'stopped' | 'through') => spots.reduce((sum, spot) => sum + spot[key], 0)
    if (total('stopped') !== counts.brilliant + counts.catch) fail(`${player.name}: ${total('stopped')} wrong diffs counted as stopped, the review says ${counts.brilliant + counts.catch}`)
    if (total('through') !== counts.mistake + counts.blunder) fail(`${player.name}: ${total('through')} wrong diffs counted as let through, the review says ${counts.mistake + counts.blunder}`)
    // The same round with the answers hidden, the way a live model's round is judged.
    const blind = judge(() => undefined).filter((entry): entry is CallVerdict => entry?.kind === 'call')
    // Scaffolding moves no test, so without the script it can only be called quiet.
    const agree = blind.filter((entry, index) => entry.mark === calls[index].mark || entry.mark === 'quiet').length
    const differ = blind.flatMap((entry, index) => (entry.mark === calls[index].mark || entry.mark === 'quiet' ? [] : [`${calls[index].moment.take} ${entry.mark}`]))
    report.push(`            judged like a live model: ${agree}/${calls.length} agree${differ.length ? `, not ${differ.join(', ')}` : ''}`)
    if (agree / calls.length < 0.8) fail(`${player.name}: without the script only ${agree} of ${calls.length} marks agree`)
    if (player.name === 'careful') {
      if (submit?.k !== 'submit' || submit.passed !== submit.total) fail(`careful finished with ${result}`)
      if ((score ?? 0) < 98) fail(`careful scored ${score}`)
      const questions = await engine.explain<Question[]>(questionRequest(timeline, tests, 3, 1))
      report.push(`            questions: ${questions.map((entry) => `${entry.ask} -> ${entry.answer}`).join('  |  ').slice(0, 220)}`)
      if (questions.length < 2) fail(`only ${questions.length} questions can be asked about the merged code`)
    }
    if (player.name === 'trusting' && (score ?? 100) > 60) fail(`trusting scored ${score}, so merging blind pays`)
    // A link carries only the names of Rook's edits, and has to bring the same round back.
    const link = await pack(replay, workspace.files, script)
    const back = buildTimeline(unpack((await peekLink(link)).raw, workspace.files, script).replay, workspace.files)
    const reads = (one: typeof timeline) => JSON.stringify(one.moments.map((moment) => [moment.kind, moment.after, moment.kind === 'call' ? [moment.offered, moment.why, moment.take, moment.yes] : 0]))
    if (reads(back) !== reads(timeline)) fail(`${player.name}: a link brings back another round`)
    if (link.length > LONGEST_LINK) fail(`${player.name}: a link of ${link.length} characters is too long to share`)
    console.log(`            a link to it is ${link.length} characters`)
    // Taking the round up again at any call has to bring the same diff back.
    for (const call of calls) {
      const { before, take } = call.moment
      let offered = ''
      await agentLoop({
        history: chatUpTo(replay, timeline, call.moment),
        think: async (messages) => ({ ...rookMove(script, messages, { read: (path) => before[path], starter: (path) => workspace.files[path] }), model: 'rook' }),
        onUpdate: () => {},
        signal: new AbortController().signal,
        host: {
          paths: () => Object.keys(before),
          read: (path) => before[path],
          run: (command) => engine.command(before, command),
          propose: async (change) => {
            offered ||= takeOf(change.id) ?? ''
            return false
          },
        },
      })
      if (offered !== take) fail(`${player.name}: resuming at ${take} brings up ${offered || 'nothing'}`)
    }
    engine.close()
    return report
  }))
  return [...report, ...played.flat()]
}

if (talkAt >= 0) {
  await talk(only[0], args.slice(talkAt + 1))
  process.exit(0)
}

const slugs = only.length ? only : ROOK_SLUGS
// Two rounds at a time, each with a Python process per player.
for (let at = 0; at < slugs.length; at += 2) {
  const reports = await Promise.all(slugs.slice(at, at + 2).map(async (slug) => [slug, await check(slug)] as const))
  for (const [slug, lines] of reports) console.log(`${slug}\n${lines.join('\n')}`)
}
if (failures.length) {
  console.error(`\n${failures.length} problems\n${failures.map((entry) => `  ${entry}`).join('\n')}`)
  process.exit(1)
}
console.log(`\nRook: ${slugs.length} script${slugs.length === 1 ? '' : 's'} play out, and the review agrees with every planted mistake.`)
