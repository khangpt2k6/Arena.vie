/**
 * Checks the interview loops on the company pages (src/data/loops): every
 * company has one, every problem in it is on the site and in the list, and
 * the texts fit their place. Without a company it also plays a run through
 * src/lib/loops, the drawing of its problems and what a round comes to.
 *
 *   npx tsx --import ./scripts/register-hooks.mjs scripts/check_loops.ts [company ...]
 */
import { readdirSync } from 'node:fs'
import { ALL_COMPANY_TAGS } from '../src/data/companyTags'
import { MERGED_INTO, getProblem } from '../src/problems'
import { isRarelyAsked } from '../src/problems/tiers'
import type { CompanyLoop } from '../src/data/loops/types'
import { lengthOf, spellMinutes } from '../src/lib/loops/length'
import { deal, draw, isCleared, nextUp, outcomeOf, playedMs, resultOf, scoreOf, standing } from '../src/lib/loops/play'
import { EMPTY, ahead, dayOf, daysBetween, isInRound, openRun, parse, reduce, roundAt } from '../src/lib/loops/state'
import type { LoopAction, LoopsState } from '../src/lib/loops/state'
import type { ProblemProgress, SubmissionRecord } from '../src/lib/storage'

const only = process.argv.slice(2)
const folder = new URL('../src/data/loops/', import.meta.url)
const loops: CompanyLoop[] = []
for (const file of readdirSync(folder)) {
  if (!file.endsWith('.ts') || ['types.ts', 'index.ts'].includes(file)) continue
  const module = (await import(new URL(file, folder).href)) as Record<string, unknown>
  for (const value of Object.values(module)) if (Array.isArray(value)) loops.push(...(value as CompanyLoop[]))
}

const problems: string[] = []
const LIMITS = { role: 60, gist: 170, name: 44, what: 240, basis: 130, ask: 110, label: 70 }
for (const loop of loops.filter((entry) => !only.length || only.includes(entry.company))) {
  const fail = (message: string) => problems.push(`${loop.company}: ${message}`)
  const fits = (key: keyof typeof LIMITS, text: string) => {
    if (!text.trim()) fail(`empty ${key}`)
    if (text.length > LIMITS[key]) fail(`${key} is ${text.length} characters, ${LIMITS[key]} at most: ${text.slice(0, 60)}`)
    if (/[\u2013\u2014]/.test(text)) fail(`long dash in ${key}: ${text.slice(0, 60)}`)
  }
  if (!ALL_COMPANY_TAGS.includes(loop.company)) fail('is not a company tag')
  if (loops.filter((entry) => entry.company === loop.company).length > 1) fail('has two loops')
  fits('role', loop.role)
  fits('gist', loop.gist)
  if (!/^2026-(0[1-9]|1[0-2])$/.test(loop.checked)) fail(`checked has to be a month like 2026-12, not ${loop.checked}`)
  if (loop.rounds.length < 2 || loop.rounds.length > 7) fail(`${loop.rounds.length} rounds, 2 to 7 wanted`)
  if (loop.sources.length < 1 || loop.sources.length > 6) fail(`${loop.sources.length} sources, 1 to 6 wanted`)
  for (const source of loop.sources) {
    fits('label', source.label)
    if (!/^https:\/\/[^\s]+$/.test(source.url)) fail(`not a link: ${source.url}`)
  }
  const used = loop.rounds.flatMap((round) => round.practice)
  for (const slug of new Set(used)) {
    if (used.filter((entry) => entry === slug).length > 1) fail(`${slug} is in two rounds`)
    const problem = getProblem(slug)
    if (!problem) fail(MERGED_INTO[slug] ? `${slug} was merged into ${MERGED_INTO[slug]}` : `no problem called ${slug}`)
    else if (isRarelyAsked(problem)) fail(`${slug} is not in the list a visitor sees`)
  }
  for (const round of loop.rounds) {
    fits('name', round.name)
    fits('what', round.what)
    fits('basis', round.basis)
    for (const question of round.ask ?? []) fits('ask', question)
    if (round.minutes !== undefined && (round.minutes < 10 || round.minutes > 480)) fail(`${round.name}: ${round.minutes} minutes`)
    if (round.times !== undefined && (!Number.isInteger(round.times) || round.times < 2 || round.times > 5)) fail(`${round.name}: ${round.times} times`)
    if (round.kind === 'talk') {
      if (round.practice.length) fail(`${round.name}: a talk has no problems to play`)
      if (!round.ask || round.ask.length < 2 || round.ask.length > 5) fail(`${round.name}: a talk needs 2 to 5 questions in ask`)
    } else {
      if (!round.practice.length) fail(`${round.name}: nothing to play for it`)
      if (round.ask) fail(`${round.name}: only a talk has ask`)
    }
    if (round.practice.length > 8) fail(`${round.name}: ${round.practice.length} problems, 8 at most`)
  }
}
if (!only.length) for (const company of ALL_COMPANY_TAGS) if (!loops.some((loop) => loop.company === company)) problems.push(`${company}: no loop`)

// ---------------------------------------------------------------- a run

let checked = 0
function is(what: string, got: unknown, want: unknown): void {
  checked++
  const [a, b] = [JSON.stringify(got), JSON.stringify(want)]
  if (a !== b) problems.push(`${what}: got ${a}, want ${b}`)
}

const MINUTE = 60_000
const sent = (at: number, levelsCleared: number, passed: number, extra: Partial<SubmissionRecord> = {}): SubmissionRecord => ({
  at,
  language: 'python',
  status: levelsCleared === 3 ? 'accepted' : 'wrong_answer',
  passed,
  total: 14,
  timeMs: 5,
  levelsCleared,
  totalLevels: 3,
  ...extra,
})
const been = (...history: SubmissionRecord[]): ProblemProgress => ({ status: 'attempted', levelsCleared: 0, attempts: history.length, history })

if (!only.length) {
  const loop: CompanyLoop = {
    company: 'stripe',
    role: 'Intern',
    gist: 'Made up for this check',
    evidence: 'thin',
    checked: '2026-12',
    sources: [],
    rounds: [
      { name: 'Call', kind: 'talk', minutes: 30, what: '', practice: [], ask: ['Why us?', 'Why now?'], basis: '' },
      { name: 'Screen', kind: 'coding', minutes: 45, what: '', practice: ['a', 'b', 'c', 'd', 'e'], basis: '' },
      { name: 'Final', kind: 'practical', what: '', practice: ['c', 'f'], basis: '' },
    ],
  }
  const play = (state: LoopsState, ...actions: LoopAction[]) => actions.reduce(reduce, state)

  // Drawing the problems.
  const rounds = deal(loop, {}, () => 0.999)
  is('a talk has no problem', rounds[0].slug, undefined)
  is('drawn from the likeliest 4', rounds[1].slug, 'd')
  is('the last round of an unlucky draw', rounds[2].slug, 'f')
  is('no problem twice in a run', deal(loop, { a: been(sent(1, 0, 1)), b: been(sent(1, 0, 1)), d: been(sent(1, 0, 1)), e: been(sent(1, 0, 1)) }, () => 0).map(({ slug }) => slug ?? null), [null, 'c', 'f'])
  is('a new problem before a known one', draw(loop.rounds[1], { a: been(sent(5, 0, 1)), c: been(sent(5, 0, 1)) }, new Set(), () => 0), 'b')
  is('all known: the one not seen the longest', draw(loop.rounds[2], { c: been(sent(9, 0, 1)), f: been(sent(4, 0, 1)) }, new Set(), () => 0), 'f')
  is('nothing left to draw', draw(loop.rounds[2], {}, new Set(['c', 'f']), () => 0), undefined)
  is('the rounds go with the run', [rounds[1].name, rounds[1].kind, rounds[1].minutes, rounds[2].minutes ?? null], ['Screen', 'coding', 45, null])

  // Playing them.
  const T = 1_800_000_000_000
  let state = play(EMPTY, { type: 'start', id: 'r1', company: 'stripe', rounds, at: T })
  is('a run starts before its first round', [openRun(state)?.id, roundAt(openRun(state)!), isInRound(openRun(state)!)], ['r1', 0, false])
  is('leaving before entering does nothing', play(state, { type: 'leave', at: T + 1 }), state)
  state = play(state, { type: 'enter', at: T + MINUTE })
  is('inside the talk', isInRound(openRun(state)!), true)
  is('entering twice keeps the first clock', play(state, { type: 'enter', at: T + 9 * MINUTE }), state)
  state = play(state, { type: 'leave', at: T + 9 * MINUTE, answers: [3 * MINUTE, 5 * MINUTE] })
  is('then the next round, not started', [roundAt(openRun(state)!), isInRound(openRun(state)!)], [1, false])
  is('a talk is only answered', outcomeOf(openRun(state)!.rounds[0]), 'talked')
  const again = parse(JSON.stringify(state))
  is('a reload changes nothing', again, state)

  const from = T + 20 * MINUTE
  state = play(state, { type: 'enter', at: from })
  const progress = been(sent(from + 40 * MINUTE, 2, 9), sent(from + 30 * MINUTE, 2, 11), sent(from + 10 * MINUTE, 1, 12), sent(from - MINUTE, 3, 14))
  const result = resultOf(progress, from, from + 45 * MINUTE)
  is('the best submission of the round, levels first', result, { submitted: 3, passed: 11, total: 14, levels: 2, ofLevels: 3 })
  is('one from before the round does not count', isCleared(result), false)
  is('nothing submitted', resultOf(undefined, from, from + 1), { submitted: 0, passed: 0, total: 0, levels: 0, ofLevels: 0 })
  state = play(state, { type: 'leave', at: from + 45 * MINUTE, result }, { type: 'enter', at: from + 60 * MINUTE })
  is('part of it', outcomeOf(openRun(state)!.rounds[1]), 'part')
  const clear = resultOf(been(sent(from + 70 * MINUTE, 3, 14)), from + 60 * MINUTE, from + 80 * MINUTE)
  state = play(state, { type: 'leave', at: from + 80 * MINUTE, result: clear })
  is('the last round ends the run', [openRun(state) ?? null, state.runs[0].endedAt], [null, from + 80 * MINUTE])
  is('one of two coding rounds cleared', scoreOf(state.runs[0]), { cleared: 1, of: 2 })
  is('breaks do not count as time', playedMs(state.runs[0]), (8 + 45 + 20) * MINUTE)
  is('nothing changes a finished run', play(state, { type: 'enter', at: 1 }, { type: 'leave', at: 2 }, { type: 'stop', at: 3 }), state)

  // Stopping, starting over, forgetting.
  const second = play(state, { type: 'start', id: 'r2', company: 'meta', rounds, at: T })
  is('a run nobody played leaves nothing', play(second, { type: 'stop', at: T }), state)
  const halfway = play(second, { type: 'enter', at: T + 1 }, { type: 'start', id: 'r3', company: 'stripe', rounds, at: T + 5 })
  is('a new run stops the one that was on', halfway.runs.map(({ id, endedAt }) => [id, endedAt ?? null]), [['r3', null], ['r2', T + 5], ['r1', from + 80 * MINUTE]])
  is('a round cut short was not played', outcomeOf(halfway.runs[1].rounds[0]), 'unplayed')
  is('forgetting one', play(halfway, { type: 'forget', id: 'r2' }).runs.map(({ id }) => id), ['r3', 'r1'])

  // The day of the real one.
  const dated = play(EMPTY, { type: 'date', company: 'stripe', day: '2027-01-20' }, { type: 'date', company: 'meta', day: '2027-01-02' }, { type: 'date', company: 'adobe', day: '2026-12-01' })
  is('the nearest day first, none that has passed', ahead(dated, '2026-12-30').map(({ company, days }) => [company, days]), [['meta', 3], ['stripe', 21]])
  is('a day can go again', play(dated, { type: 'date', company: 'meta', day: null }).dates, { stripe: '2027-01-20', adobe: '2026-12-01' })
  is('days across a clock change', daysBetween('2027-03-13', '2027-03-15'), 2)
  is('a day from the calendar on the wall', dayOf(new Date(2027, 0, 5, 23, 59)), '2027-01-05')

  // Reading back what is broken.
  is('nothing stored', parse(null), EMPTY)
  is('not JSON', parse('{'), EMPTY)
  is('another version', parse('{"v":2,"runs":[]}'), EMPTY)
  is(
    'what does not hold up is dropped',
    parse(JSON.stringify({ v: 1, runs: [{ id: 'x' }, { id: 'y', company: 'meta', startedAt: 1, rounds: [{ name: 'A', kind: 'dance' }] }, state.runs[0]], dates: { meta: 'soon', stripe: '2027-13-40', adobe: '2027-01-02' } })),
    { v: 1, runs: [state.runs[0]], dates: { adobe: '2027-01-02' } },
  )
  const two = parse(JSON.stringify({ v: 1, runs: [halfway.runs[0], { ...halfway.runs[0], id: 'r9' }], dates: {} }))
  is('two that are on: the latest stays on', two.runs.map(({ id, endedAt }) => [id, endedAt === undefined]), [['r3', true], ['r9', false]])

  // Where somebody stands.
  const solved = { a: { ...been(), status: 'solved' as const }, f: { ...been(), status: 'solved' as const } }
  is('solved in each round', standing(loop, solved), [{ solved: 0, of: 0 }, { solved: 1, of: 5 }, { solved: 1, of: 2 }])
  is('next is the thinnest round', nextUp(loop, solved), { round: 1, slug: 'b' })
  is('nothing left', nextUp({ ...loop, rounds: [loop.rounds[0]] }, {}), null)
  is('a length nobody reports is a guess', lengthOf(loop), { minutes: 120, guessed: true })
  const thrice = { ...loop, rounds: [{ ...loop.rounds[1], times: 3 }] }
  is('three in a row count three times', lengthOf(thrice), { minutes: 135, guessed: false })
  is('and are played once', deal(thrice, {}, () => 0), [{ name: 'Screen', kind: 'coding', minutes: 45, slug: 'a' }])
  is('minutes in words', [30, 60, 95, 480].map(spellMinutes), ['30 min', '1 h', '1 h 35 min', '8 h'])
}

if (problems.length) {
  console.error(`${problems.length} problems\n${problems.map((entry) => `  ${entry}`).join('\n')}`)
  process.exit(1)
}
const rounds = loops.flatMap((loop) => loop.rounds)
console.log(`${loops.length} loops, ${rounds.length} rounds, ${new Set(rounds.flatMap((round) => round.practice)).size} problems to play in them.${checked ? ` ${checked} checks of a run pass.` : ''}`)
