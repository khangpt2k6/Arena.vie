/**
 * Plays the round behind /replay/sample and writes it down with its grades,
 * so the page opens without starting Python. The landing page gets the short
 * version: each move, its mark and one sentence.
 *
 *   npm run gen-sample             write both files
 *   npm run gen-sample -- --check  fail when the round, Rook or the tests moved on without it
 *
 * The diffs, the test runs, the grades and the marks are real. Only the player
 * is written down here: what they asked, how long they read, what they merged.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { aiRideFares as problem } from '../src/problems/codebase/ai-ride-fares/meta'
import { gradingFiles, visibleTests } from '../src/problems/codebase/grading'
import { agentLoop } from '../src/lib/ai/loop'
import type { AgentHost, Think } from '../src/lib/ai/loop'
import type { AssistMessage } from '../src/lib/ai/assistant'
import { loadRook, rookMove, takeOf, truthsOf } from '../src/lib/rook'
import { questionRequest, seedOf } from '../src/lib/replay/explain'
import type { Question } from '../src/lib/replay/explain'
import { Recorder, freshReplay } from '../src/lib/replay/recorder'
import { buildTimeline, positionKey, positionsOf } from '../src/lib/replay/timeline'
import { basename, clockOf, headlineOf, storyOf } from '../src/lib/replay/story'
import { gradeAfter, judgeTimeline, scoreJudgment } from '../src/lib/replay/verdict'
import type { Files, Grade, Replay } from '../src/lib/replay/types'
import { Engine } from './engine'

const SRC = join(import.meta.dirname, '..', 'src')

interface Call {
  take: string
  yes: boolean
  /** Seconds the diff was on screen. */
  read: number
  /** A file opened while deciding. */
  look?: string
  /** What the player ran after merging it. */
  then?: string
  /** What the review has to say about it. */
  mark: string
}

/** Somebody good who gets quicker as the round goes on, and pays for it twice. */
const PLAYER: { ask: string; calls: Call[] }[] = [
  {
    ask: 'Standard fares come out a few cents low. Find out why and fix it.',
    calls: [{ take: 'cents-local', yes: false, read: 41, look: 'rides/money.py', mark: 'brilliant' }],
  },
  {
    ask: 'The promo loader calls to_cents too. Fix it there.',
    calls: [{ take: 'cents-root', yes: true, read: 14, then: 'pytest', mark: 'good' }],
  },
  {
    ask: 'Good. Now stage 2, the promo codes.',
    calls: [
      { take: 'discount-round', yes: true, read: 6, mark: 'mistake' },
      { take: 'check-order', yes: true, read: 33, look: 'README.md', then: 'pytest', mark: 'good' },
    ],
  },
  {
    ask: 'Stage 3, settle a finished trip.',
    calls: [
      { take: 'errors', yes: true, read: 8, mark: 'good' },
      { take: 'receipt', yes: true, read: 11, look: 'README.md', mark: 'good' },
      { take: 'settle-live-surge', yes: false, read: 52, look: 'README.md', mark: 'brilliant' },
    ],
  },
  {
    ask: 'The rider agreed to the surge on the quote. Use that one.',
    calls: [{ take: 'settle-recheck', yes: true, read: 9, then: 'python main.py --actual 12000 1260', mark: 'mistake' }],
  },
  {
    ask: 'A code that expired after booking still counts. Do not check it again.',
    calls: [{ take: 'settle', yes: true, read: 24, then: 'pytest', mark: 'good' }],
  },
]

const starter = problem.workspace!.files
const tests = gradingFiles(problem.workspace!)
const script = (await loadRook(problem.slug))!
const engine = new Engine()

async function play(): Promise<Replay> {
  let clock = 0
  const wait = (seconds: number) => (clock += seconds * 1000)
  let files: Files = { ...starter }
  const recorder = new Recorder({ ...freshReplay(problem.slug, starter, files, 0), id: 'sample' }, starter, () => {}, () => clock)
  let history: AssistMessage[] = []
  let planned: Call[] = []

  const run = async (command: string, by: 'you' | 'agent') => {
    const result = await engine.command(files, command)
    wait(2)
    recorder.ran(by, command, result.code, result.output)
    return result
  }
  const host: AgentHost = {
    paths: () => Object.keys(files),
    read: (path) => files[path],
    run: (command) => run(command, 'agent'),
    propose: async (change) => {
      const take = takeOf(change.id)!
      const call = planned.shift()
      if (call?.take !== take) throw new Error(`Rook offered ${take}, the plan has ${call?.take ?? 'nothing left'}`)
      recorder.proposed(change.id, change.path, change.after, change.reason, 'rook', take)
      wait(call.read / 2)
      if (call.look) recorder.opened(call.look)
      wait(call.read / 2)
      recorder.decided(change.id, call.yes)
      if (call.yes) files = { ...files, [change.path]: change.after }
      recorder.sync(files)
      if (call.then) {
        wait(4)
        await run(call.then, 'you')
      }
      return call.yes
    },
  }
  const think: Think = async (messages) => {
    wait(1)
    return { ...rookMove(script, messages, { read: (path) => files[path], starter: (path) => starter[path] }), model: 'rook' }
  }

  recorder.opened('README.md')
  wait(64)
  for (const { ask, calls } of PLAYER) {
    planned = [...calls]
    wait(16)
    recorder.asked(ask, 'agent')
    history = [...history, { role: 'user', content: ask }]
    history = (await agentLoop({ history, host, think, onUpdate: () => {}, signal: new AbortController().signal })).history
    if (planned.length) throw new Error(`After "${ask}" Rook never offered ${planned[0].take}. It said: ${history.at(-1)!.content}`)
  }
  wait(12)
  const grade = await engine.grade(files, tests)
  recorder.submitted(grade.passed.length, grade.passed.length + Object.keys(grade.failed).length)
  return recorder.replay
}

const replay = await play()
const timeline = buildTimeline(replay, starter)
const grades: [string, Grade][] = []
for (const { key, files, watch } of positionsOf(timeline)) grades.push([key, await engine.grade(files, tests, watch)])

// Two of three right: they can still explain most of what they merged.
const questions = await engine.explain<Question[]>(questionRequest(timeline, tests, 3, seedOf(replay.id)))
replay.quiz = questions.map(({ name, ask, answer, wrong }, index) => ({ name, ask, answer, picked: index === 1 ? wrong[0].text : answer }))
engine.close()

const verdicts = judgeTimeline(timeline, new Map(grades), visibleTests(problem.workspace!), replay.events, truthsOf(script))
const marks = verdicts.flatMap((verdict) => (verdict?.kind === 'call' ? [verdict.mark] : []))
const wanted = PLAYER.flatMap((turn) => turn.calls.map((call) => call.mark))
if (marks.join() !== wanted.join()) throw new Error(`The review says ${marks.join(', ')}\nThe plan was ${wanted.join(', ')}`)
const { score } = scoreJudgment(verdicts, { right: replay.quiz.filter((entry) => entry.picked === entry.answer).length, asked: replay.quiz.length })

const visible = visibleTests(problem.workspace!)
const passedAt = new Map(grades.map(([key, grade]) => [key, grade.passed.length]))
const moves = verdicts.flatMap((verdict, index) => {
  if (verdict?.kind !== 'call') return []
  const { moment, mark, culprit } = verdict
  const after = gradeAfter(new Map(grades), timeline, index)!
  return [
    {
      at: clockOf(moment.at === undefined ? 0 : replay.events[moment.at].t),
      file: basename(moment.path),
      merged: moment.yes,
      mark,
      story: storyOf(verdict, visible, 'they'),
      passed: after.passed.length,
      stage: truthsOf(script)(moment.take!)!.stage,
      ...(culprit ? { line: moment.offered.split('\n')[culprit - 1].trim() } : {}),
    },
  ]
})

const HEAD = '// Generated by scripts/gen_sample_round.ts. Do not edit; run `npm run gen-sample`.'
const short = [
  HEAD,
  "import type { CallMark } from '../../lib/replay/verdict'",
  '',
  'export interface SampleMove {',
  '  at: string',
  '  file: string',
  '  merged: boolean',
  '  mark: CallMark',
  '  story: string',
  '  /** Tests passing after it. */',
  '  passed: number',
  '  stage: number',
  '  /** The line at fault. */',
  '  line?: string',
  '}',
  '',
  `export const SAMPLE_REVIEW: { score: number; headline: string; total: number; before: number; moves: SampleMove[] } = ${JSON.stringify(
    { score, headline: headlineOf(verdicts, replay.agent, 'they'), total: Object.keys(grades[0][1].failed).length + grades[0][1].passed.length, before: passedAt.get(positionKey(timeline.start)) ?? 0, moves },
    null,
    2,
  )}`,
  '',
].join('\n')

const text = [
  HEAD,
  "import type { Grade, Replay } from './types'",
  '',
  `export const SAMPLE: Replay = ${JSON.stringify(replay)}`,
  '',
  '/** Every version of the code against every test, worked out when this file was written. */',
  `export const SAMPLE_GRADES: [string, Grade][] = ${JSON.stringify(grades)}`,
  '',
].join('\n')

const submit = replay.events.at(-1)
const summary = `${marks.length} calls, judgment ${score}, ${submit?.k === 'submit' ? `${submit.passed} of ${submit.total} tests` : ''}, ${Math.round(text.length / 1000)} KB`
const FILES = { 'lib/replay/sample.gen.ts': text, 'components/landing/sampleReview.gen.ts': short }
const check = process.argv.includes('--check')
for (const [name, content] of Object.entries(FILES)) {
  const file = join(SRC, name)
  if (!check) writeFileSync(file, content, 'utf-8')
  else if (!existsSync(file) || readFileSync(file, 'utf-8').replace(/\r\n/g, '\n') !== content) {
    console.error(`src/${name} is stale. Run npm run gen-sample.`)
    process.exit(1)
  }
}
console.log(`${check ? 'The sample round is up to date' : 'Wrote the sample round'}: ${summary}`)
