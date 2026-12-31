/**
 * Checks the merge queue: what a call is worth, how the rating moves, what
 * comes up next, the daily and its streak, a shift, and what survives in
 * storage.
 *
 * The real bank is checked line by line. The rules that depend on its size run
 * on made up banks as well, from empty to three hundred, because the real one
 * will keep growing.
 *
 *   npx tsx --import ./scripts/register-hooks.mjs scripts/check_queue.ts
 *   npx tsx --import ./scripts/register-hooks.mjs scripts/check_queue.ts --show
 *
 * --show prints the first ten and where every culprit was found.
 */
import { isDeepStrictEqual } from 'node:util'
import { culpritLine, fixHunk, isFairLine, scoreCall, statementAt } from '../src/lib/queue/call'
import type { Score } from '../src/lib/queue/call'
import { AHEAD, NO_REPEAT, dailies, dailyFor, dayNumber, dayOf, isPlayed, shareText, streakOn, withoutDailies } from '../src/lib/queue/daily'
import { missed, nextUp, openingTen } from '../src/lib/queue/order'
import { START, rate, rateAnswer, ratingText } from '../src/lib/queue/rating'
import { INCIDENTS, PENALTY_MS, SHIFT_MS, isOver, shiftDeck, startShift, take, timeLeft } from '../src/lib/queue/shift'
import { EMPTY, parse, reduce, untilRated } from '../src/lib/queue/state'
import type { QueueState } from '../src/lib/queue/state'
import { addedLines } from '../src/lib/replay/timeline'
import { seenInQueue, spotsOf } from '../src/lib/spots'
import { THEME_LABELS, code, fixedText } from '../src/problems/diffs/types'
import type { DiffPuzzle, DiffTheme } from '../src/problems/diffs/types'
import { loadDiffs } from '../src/problems/diffs'

const show = process.argv.includes('--show')
const failures: string[] = []
const fail = (message: string) => failures.push(message)
const is = (what: string, got: unknown, want: unknown) => {
  if (!isDeepStrictEqual(got, want)) fail(`${what}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`)
}
const near = (what: string, got: number, want: number, slack: number) => {
  if (Math.abs(got - want) > slack) fail(`${what}: got ${got}, want ${want}`)
}

/** The same numbers every run, so a failure can be found again. */
let seed = 11
const random = (below: number) => {
  seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff
  return Math.floor((seed / 0x80000000) * below)
}

const THEMES = Object.keys(THEME_LABELS) as DiffTheme[]
function madeUp(size: number): DiffPuzzle[] {
  return Array.from({ length: size }, (_, at) => ({
    id: `made-up-${at}`,
    title: '',
    ask: '',
    claim: '',
    path: 'a.py',
    before: 'x = 1\n',
    after: 'x = 2\n',
    tests: { path: 'tests/test_a.py', text: '' },
    verdict: random(2) ? 'merge' : 'reject',
    culprit: 'x = 2',
    proof: { setup: '', call: 'x', want: '1', got: '2' },
    why: '',
    theme: THEMES[random(THEMES.length)],
    rating: 800 + 50 * random(26),
  }))
}
const SIZES = [0, 1, 2, 3, 7, 10, 11, 20, 21, 25, 30, 31, 32, 50, 120, 300]

const bank = await loadDiffs()

// ---------------------------------------------------------------- the rating

// The example in Glickman's paper: 1500 beats 1400, then loses to 1550 and 1700.
const paper = rate({ rating: 1500, deviation: 200 }, [
  { rating: 1400, deviation: 30, score: 1 },
  { rating: 1550, deviation: 100, score: 0 },
  { rating: 1700, deviation: 300, score: 0 },
])
near('the rating in the paper', paper.rating, 1464.1, 0.1)
near('the deviation in the paper', paper.deviation, 151.4, 0.1)

for (const against of [800, 1200, 2000]) {
  const [lost, half, won] = [0, 0.5, 1].map((score) => rateAnswer(START, against, score))
  if (!(lost.rating < half.rating && half.rating < won.rating)) fail(`against ${against} a better score has to end higher`)
  if (!(won.rating > START.rating && lost.rating < START.rating)) fail(`against ${against} a win goes up and a loss goes down`)
  if (won.deviation >= START.deviation || lost.deviation !== won.deviation) fail(`against ${against} the deviation shrinks, win or lose`)
}

// Somebody who really stands at 1500 has to end up near it, and be told so with fewer than forty answers.
for (const truth of [900, 1500, 1900]) {
  let player = { ...START }
  let guesses = 0
  for (let answer = 0; answer < 40; answer += 1) {
    const against = player.rating + random(300) - 150
    const wins = random(1000) / 1000 < 1 / (1 + 10 ** ((against - truth) / 400))
    if (ratingText(player).endsWith('?')) guesses += 1
    player = rateAnswer(player, against, wins ? 1 : 0)
  }
  near(`a player worth ${truth} after 40 answers`, player.rating, truth, 200)
  if (guesses < 8 || guesses > 20) fail(`the question mark stayed for ${guesses} answers`)
}
is('the question mark goes under 110', [ratingText({ rating: 1243.4, deviation: 110 }), ratingText({ rating: 1243.4, deviation: 109.9 })], ['1243?', '1243'])

// ---------------------------------------------------------------- what a call is worth

for (const puzzle of bank) {
  const at = (message: string) => `${puzzle.id}: ${message}`
  const last = puzzle.after.trimEnd().split('\n').length
  const lines = Array.from({ length: last }, (_, index) => index + 1)
  if (puzzle.verdict === 'merge') {
    if (culpritLine(puzzle) !== undefined || lines.some((line) => isFairLine(puzzle, line))) fail(at('a good one has no line to point at'))
    is(at('merged'), scoreCall(puzzle, { verdict: 'merge' }), 1)
    is(at('sent back'), scoreCall(puzzle, { verdict: 'reject', line: 1 }), 0)
    continue
  }
  const culprit = culpritLine(puzzle)
  if (culprit === undefined || !addedLines(puzzle.before, puzzle.after).lines.includes(culprit)) {
    fail(at('the culprit is not on a line the diff added'))
    continue
  }
  const text = puzzle.after.split('\n')
  if (!text[culprit - 1].includes(puzzle.culprit!)) fail(at(`line ${culprit} is not the culprit`))
  const [first, final] = statementAt(puzzle.after, culprit)
  if (first > culprit || final < culprit || final - first > 14) fail(at(`the statement of line ${culprit} came out as ${first} to ${final}`))

  for (let line = first; line <= final; line += 1) is(at(`line ${line} of the statement`), scoreCall(puzzle, { verdict: 'reject', line }), 1)
  for (const line of [culprit - 1, culprit + 1]) is(at(`next to it, line ${line}`), scoreCall(puzzle, { verdict: 'reject', line }), 1)
  for (const also of puzzle.also ?? []) {
    const spots = lines.filter((line) => text[line - 1].trim() === also || text[line - 1].includes(also))
    if (!spots.some((line) => scoreCall(puzzle, { verdict: 'reject', line }) === 1)) fail(at(`"${also}" does not count`))
  }
  if (lines.every((line) => isFairLine(puzzle, line))) fail(at('every line counts, so pointing means nothing'))
  is(at('pointing at nothing'), scoreCall(puzzle, { verdict: 'reject' }), 0.5)
  const off = lines.find((line) => !isFairLine(puzzle, line))
  if (off) is(at(`pointing elsewhere, line ${off}`), scoreCall(puzzle, { verdict: 'reject', line: off }), 0.5)
  is(at('merged'), scoreCall(puzzle, { verdict: 'merge' }), 0)
  const fix = fixHunk(puzzle)
  is(at('the fix as it is shown'), puzzle.after.replace(fix.before, () => fix.after), fixedText(puzzle))
  if (fix.before === fix.after || fix.before.split('\n').length + fix.after.split('\n').length > 24) fail(at('the fix shown is empty, or half the file'))
  if (show) console.log(`${puzzle.id.padEnd(28)} ${String(culprit).padStart(3)}${first === final ? '' : ` in ${first}-${final}`}  ${text[culprit - 1].trim()}`)
}

// Lines that are only added are shown under the one they follow, past any blank ones.
const added: DiffPuzzle = { ...madeUp(1)[0], after: 'a = 1\n\nc = 3\n', fix: [{ find: 'c = 3', put: 'b = 2\n\nc = 3' }] }
is('a fix that only adds lines', fixHunk(added), { before: 'a = 1', after: 'a = 1\n\nb = 2' })

const SAMPLE = code`
  def a(x):
      """Two lines (one of them
      with an open bracket."""
      y = call(
          x,  # a ) in a comment
          "a ( in a string",
      )
      if x and \
              y:
          return {
              "k": [1,
                    2],
          }
      return y
`
const statements: [number, [number, number]][] = [[1, [1, 1]], [2, [2, 3]], [3, [2, 3]], [4, [4, 7]], [6, [4, 7]], [7, [4, 7]], [8, [8, 9]], [9, [8, 9]], [11, [10, 13]], [14, [14, 14]]]
for (const [line, want] of statements) is(`the statement of line ${line} in the sample`, statementAt(SAMPLE, line), want)

// ---------------------------------------------------------------- what comes up next

/** Plays the whole queue the way the page does and returns the order it came in. */
function playThrough(from: DiffPuzzle[], answer: (puzzle: DiffPuzzle) => Score): { order: DiffPuzzle[]; state: QueueState } {
  let state = EMPTY
  const order: DiffPuzzle[] = []
  for (let next = nextUp(from, state.met, state.rating); next && order.length <= from.length; next = nextUp(from, state.met, state.rating)) {
    if (nextUp(from, state.met, state.rating) !== next) fail('a reload would show another one')
    order.push(next)
    state = reduce(state, { type: 'answer', id: next.id, score: answer(next), at: order.length, against: next.rating })
  }
  return { order, state }
}

for (const [name, from] of [['the real bank', bank], ...SIZES.map((size) => [`a bank of ${size}`, madeUp(size)] as const)] as const) {
  const good = playThrough([...from], () => 1)
  const poor = playThrough([...from], () => 0)
  const mixed = playThrough([...from], () => ([0, 0.5, 1] as const)[random(3)])
  const ten = openingTen(from).map(({ id }) => id)
  if (new Set(ten).size !== Math.min(10, from.length)) fail(`${name}: the first ten are ${ten.length}`)
  for (const run of [good, poor, mixed]) {
    is(`${name}: the first ten`, run.order.slice(0, 10).map(({ id }) => id), ten)
    if (new Set(run.order).size !== from.length || run.order.length !== from.length) fail(`${name}: met ${run.order.length} of ${from.length}`)
  }
  const [low, high] = [poor, good].map(({ order }) => order.slice(10, 20).reduce((sum, { rating }) => sum + rating, 0) / 10)
  if (from.length >= 50 && high < low + 200) fail(`${name}: after ten, the best player gets ${high} on average and the worst ${low}`)

  // Near the player, but not always the nearest.
  if (from.length < 120) continue
  let state = mixed.state
  state = { ...state, met: Object.fromEntries(openingTen(from).map(({ id }) => [id, { score: 1 as Score, rated: true, at: 0 }])) }
  const gaps: number[] = []
  for (let rating = 1000; rating < 1900; rating += 7) gaps.push(nextUp(from, state.met, rating)!.rating - rating)
  if (Math.max(...gaps.map(Math.abs)) > 200) fail(`${name}: one was ${Math.max(...gaps.map(Math.abs))} away from the player`)
  if (Math.max(...gaps) < 75 || Math.min(...gaps) > -75) fail(`${name}: no spread, ${Math.min(...gaps)} to ${Math.max(...gaps)}`)
}

// A bank that has grown has another first ten. They are for somebody new, not for a player who is long past them.
for (let round = 0; round < 20; round += 1) {
  const from = madeUp(100)
  const { state } = playThrough(from.slice(0, 40), () => 1)
  const next = nextUp(from, state.met, state.rating)!
  const nearest = Math.min(...from.filter(({ id }) => !(id in state.met)).map(({ rating }) => Math.abs(rating - state.rating)))
  if (Math.abs(next.rating - state.rating) > nearest + 200) fail(`the bank grew, and a player at ${Math.round(state.rating)} got one of ${next.rating}`)
}

const ten = openingTen(bank)
if (show) console.log(`\nThe first ten\n${ten.map((puzzle) => `  ${puzzle.verdict.padEnd(6)} ${puzzle.rating}  ${puzzle.theme.padEnd(12)} ${puzzle.id}`).join('\n')}\n`)
if (bank.length >= 40) {
  const easy = [...bank].sort((a, b) => a.rating - b.rating)[Math.floor(bank.length / 4)].rating
  if (ten.slice(0, 3).some(({ rating }) => rating > easy)) fail(`the first three are ${ten.slice(0, 3).map(({ rating }) => rating)}, and a quarter of the bank is ${easy} or under`)
  if (new Set(ten.slice(0, 3).map(({ verdict }) => verdict)).size < 2) fail('the first three all have the same answer')
  const good = ten.filter(({ verdict }) => verdict === 'merge').length
  if (good < 4 || good > 6) fail(`${good} of the first ten are fine`)
  if (/(mmm|rrr|mrmrm|rmrmr)/.test(ten.map(({ verdict }) => verdict[0]).join(''))) fail('the first ten answers follow a pattern')
  if (new Set(ten.map(({ theme }) => theme)).size < 6) fail('the first ten keep coming back to the same themes')
}

// The wrong ones again: the one just answered goes to the back, a right one leaves.
{
  const from = madeUp(6)
  let { state } = playThrough(from, () => 0)
  let last = ''
  for (let turn = 0; turn < 20; turn += 1) {
    const next = missed(from, state.met)[0]
    if (next.id === last) fail('the same one twice in a row')
    last = next.id
    state = reduce(state, { type: 'answer', id: next.id, score: 0, at: 100 + turn })
  }
  const rating = state.rating
  for (let turn = 0; turn < 6; turn += 1) state = reduce(state, { type: 'answer', id: missed(from, state.met)[0].id, score: 1, at: 200 + turn })
  is('all put right', missed(from, state.met), [])
  is('a replay leaves the rating alone', state.rating, rating)
  if (Object.values(state.met).some(({ score }) => score !== 0)) fail('a replay changed a first answer')
}

// ---------------------------------------------------------------- the daily

const plus = (day: string, days: number) => new Date((dayNumber(day) + days) * 86_400_000).toISOString().slice(0, 10)
for (const from of [bank, ...SIZES.map(madeUp)]) {
  if (!from.length) {
    is('the daily of an empty bank', dailyFor(from, '2026-12-30'), null)
    continue
  }
  const days = dailies(from, '2026-12-30', 800).map(({ id }) => id)
  const apart = Math.min(NO_REPEAT + 1, from.length)
  days.forEach((id, at) => {
    const again = days.indexOf(id, at + 1)
    if (again > 0 && again - at < apart) fail(`a bank of ${from.length}: ${id} comes back after ${again - at} days`)
  })
  for (const at of [0, 1, 60, 799]) is(`a bank of ${from.length}: day ${at} by itself`, dailyFor([...from], plus('2026-12-30', at))?.id, days[at])
  if (from.length > 10 + NO_REPEAT && openingTen(from).some(({ id }) => days.includes(id))) fail('the daily used up one of the first ten')

  // The queue and a shift are played without the coming ones, or they would give them away. Nothing else changes.
  for (const ahead of [1, AHEAD]) {
    const coming = new Set(days.slice(0, ahead))
    const rest = withoutDailies(from, '2026-12-30', ahead)
    is(`the bank without ${ahead} dailies`, [rest.length, rest.some(({ id }) => coming.has(id))], [from.length - coming.size, false])
    if (from.length > 10 + NO_REPEAT) is(`the first ten without ${ahead} dailies`, openingTen(rest), openingTen(from))
  }
}

// The bank grows. One more pull request may be the daily of a day, and has to leave the other days alone.
for (const from of [bank, madeUp(60), madeUp(120)]) {
  const [now, then] = [from, [...from, { ...from[0], id: 'one-more', rating: 2400 }]].map((some) => dailies(some, '2026-12-30', 200).map(({ id }) => id))
  const moved = now.filter((id, at) => id !== then[at]).length
  if (moved > 30) fail(`one more in a bank of ${from.length} moves ${moved} of 200 dailies`)
}
if (!dailyFor(bank, '9999-12-31') || !dailyFor(bank, '1970-01-01')) fail('no daily for a clock that is far off')

// Midnight is the player's own, whatever the zone does with its clocks.
const zone = process.env.TZ
for (const tz of ['America/New_York', 'America/Los_Angeles', 'Asia/Ho_Chi_Minh', 'Pacific/Kiritimati', 'Pacific/Pago_Pago', 'Asia/Kathmandu', 'Africa/Casablanca']) {
  process.env.TZ = tz
  let streak: { day: string; streak: number } | null = null
  // Two years of evenings, five to midnight and five past. Every one has to be a day of its own.
  for (let at = 0; at < 730; at += 1) {
    const late = new Date(2026, 0, 1 + at, 23, 55)
    const early = new Date(2026, 0, 2 + at, 0, 5)
    if (dayNumber(dayOf(early)) - dayNumber(dayOf(late)) !== 1) fail(`${tz}: ${dayOf(late)} is not followed by ${dayOf(early)}`)
    if (isPlayed(dayOf(late), streak)) fail(`${tz}: ${dayOf(late)} counts as played already`)
    streak = { day: dayOf(late), streak: streakOn(dayOf(late), streak) + 1 }
  }
  is(`${tz}: two years without a miss`, streak?.streak, 730)
}
process.env.TZ = zone ?? ''

const STREAKS: [string, string, number][] = [
  ['the same day', '2026-12-30', 6],
  ['the next day', '2026-12-31', 6],
  ['one missed, over the new year', '2027-01-01', 6],
  ['two missed in a row', '2027-01-02', 0],
  ['a month later', '2027-01-30', 0],
  ['a flight west, a day earlier', '2026-12-29', 6],
  ['a clock that was years ahead', '2020-01-01', 0],
]
for (const [what, day, want] of STREAKS) is(`the streak on ${what}`, streakOn(day, { day: '2026-12-30', streak: 6 }), want)
is('one missed, over the end of February', streakOn('2027-03-01', { day: '2027-02-27', streak: 3 }), 3)
is('two missed, over the end of February', streakOn('2027-03-02', { day: '2027-02-27', streak: 3 }), 0)
is('a leap day counts', streakOn('2028-03-01', { day: '2028-02-28', streak: 3 }), 3)
is('played', ['2026-12-29', '2026-12-30', '2026-12-31', '2020-01-01'].map((day) => isPlayed(day, { day: '2026-12-30', streak: 1 })), [true, true, false, false])

{
  const from = madeUp(30)
  const answer = { id: from[4].id, verdict: 'reject', line: 3, score: 1, ms: 42_000 } as const
  const first = reduce(EMPTY, { type: 'daily', answer: { ...answer, day: '2026-12-30' }, at: 5 })
  is('the daily does not move the rating', [first.rating, first.deviation], [EMPTY.rating, EMPTY.deviation])
  is('the daily is out of the queue, unrated', [first.met[answer.id].rated, playThroughFrom(first, from).includes(answer.id)], [false, false])
  is('the daily once a day', reduce(first, { type: 'daily', answer: { ...answer, score: 0, day: '2026-12-30' }, at: 6 }), first)
  is('the streak goes up', reduce(first, { type: 'daily', answer: { ...answer, day: '2027-01-01' }, at: 7 }).daily?.streak, 2)
}

function playThroughFrom(state: QueueState, from: DiffPuzzle[]): string[] {
  const order: string[] = []
  let now = state
  for (let next = nextUp(from, now.met, now.rating); next; next = nextUp(from, now.met, now.rating)) {
    order.push(next.id)
    now = reduce(now, { type: 'answer', id: next.id, score: 1, at: 9, against: next.rating })
  }
  return order
}

// The shared text is the same whatever the answer was, so it cannot give it away.
const shared = (right: boolean) => shareText({ day: '2026-12-30', right, ms: 42_900, streak: 5, url: 'https://example.com/queue?mode=daily' })
is('the shared text', shared(true), 'Arena.vie merge queue, December 30, 2026\nRight call in 00:42\nStreak: 5 days\nhttps://example.com/queue?mode=daily')
if (/\b(merged|rejected|sent back|line|bug|fine)\b/i.test(shared(true) + shared(false))) fail('the shared text gives the answer away')

// ---------------------------------------------------------------- a shift

{
  const from = madeUp(40)
  const [good, bad] = (['merge', 'reject'] as const).map((verdict) => from.find((puzzle) => puzzle.verdict === verdict)!)
  let shift = startShift(1000)
  shift = take(take(shift, good, 'merge'), bad, 'reject')
  is('two handled right', [shift.handled, timeLeft(shift, 1000)], [2, SHIFT_MS])
  shift = take(shift, good, 'reject')
  is('a good one sent back costs time and nothing else', [shift.handled, shift.incidents.length, timeLeft(shift, 1000)], [2, 0, SHIFT_MS - PENALTY_MS])
  is('over when the time is up', [isOver(shift, 1000 + SHIFT_MS - PENALTY_MS - 1), isOver(shift, 1000 + SHIFT_MS - PENALTY_MS)], [false, true])
  for (let bug = 0; bug < INCIDENTS; bug += 1) {
    if (isOver(shift, 1000)) fail(`over after ${bug} incidents`)
    shift = take(shift, bad, 'merge')
  }
  is('over at the third incident', [isOver(shift, 1000), shift.incidents], [true, [bad.id, bad.id, bad.id]])
  is('the best one is kept', [3, 9, 4].reduce((state, handled) => reduce(state, { type: 'shift', handled }), EMPTY).bestShift, 9)
}
for (const from of [bank, ...SIZES.map(madeUp)]) {
  for (const met of [{}, playThrough([...from].slice(0, 15), () => 1).state.met]) {
    const deck = shiftDeck(from, met, 'monday')
    if (from.length && deck.length < 60) fail(`a bank of ${from.length} runs dry after ${deck.length}`)
    if (from.length > 1 && deck.some((puzzle, at) => puzzle === deck[at + 1])) fail(`a bank of ${from.length}: the same one twice in a row`)
    if (from.length >= 50 && !Object.keys(met).length && deck.some((puzzle) => openingTen(from).includes(puzzle))) fail('a shift used up one of the first ten')
  }
}

// ---------------------------------------------------------------- themes and storage

{
  // The last one was fine and was sent back. That is a wrong call, but no bug got past anybody.
  const from: DiffPuzzle[] = madeUp(6).map((puzzle, at) => ({ ...puzzle, verdict: at === 5 ? 'merge' : 'reject', theme: at < 3 ? 'time' : 'money' }))
  const scores: Score[] = [1, 0.5, 0, 0, 0, 0]
  const met = Object.fromEntries(from.map(({ id }, at) => [id, { score: scores[at], rated: true, at }]))
  is('bugs by theme, the most let through first', spotsOf(seenInQueue(from, met)).map(({ theme, stopped, through }) => [theme, stopped, through]), [['money', 0, 2], ['time', 2, 1]])
}
is('until rated', [0, 1, 4, 5, 9].map((count) => untilRated({ ...EMPTY, met: Object.fromEntries(Array.from({ length: count }, (_, at) => [`${at}`, { score: 1, rated: true, at }])) })), [5, 4, 1, 0, 0])

const full = reduce(playThrough(madeUp(12), () => 0.5).state, {
  type: 'daily',
  answer: { day: '2026-12-30', id: 'made-up-3', verdict: 'reject', line: 7, score: 1, ms: 1234 },
  at: 77,
})
is('what is written can be read back', parse(JSON.stringify(full)), full)
for (const raw of [null, '', '{', 'null', '7', '"v"', '[]', '{}', '{"v":2,"rating":9000}', '{"v":"1"}']) is(`from ${raw}`, parse(raw), EMPTY)

const GARBAGE = [undefined, null, true, -1, 1.5, 1e999, NaN, 'NaN', '', [], [1], {}, { score: 2 }, { a: { score: 1, at: 'x', again: 9 } }, { __proto__: 1 }, '2026-99-99', { day: '2026-99-99', id: 'x', score: 1, verdict: 'merge' }]
for (let round = 0; round < 4000; round += 1) {
  const broken: Record<string, unknown> = JSON.parse(JSON.stringify(full))
  for (let hit = 0; hit <= random(4); hit += 1) broken[['rating', 'deviation', 'met', 'daily', 'bestShift'][random(5)]] = GARBAGE[random(GARBAGE.length)]
  const text = random(4) ? JSON.stringify(broken) : JSON.stringify(broken).slice(0, random(400))
  try {
    const state = parse(text)
    if (!Number.isFinite(state.rating) || !Number.isFinite(state.deviation)) fail(`a rating of ${state.rating} from ${text.slice(0, 80)}`)
    // Whatever came back has to be good enough to go on playing with.
    const next = nextUp(bank, state.met, state.rating)
    const after = next ? reduce(state, { type: 'answer', id: next.id, score: 1, at: 1, against: next.rating }) : state
    is('a repaired state', parse(JSON.stringify(after)), after)
    spotsOf(seenInQueue(bank, after.met))
    missed(bank, after.met)
    isPlayed('2026-12-30', after.daily)
  } catch (error) {
    fail(`${text.slice(0, 120)} broke it: ${String(error)}`)
  }
}

if (failures.length) {
  console.error(`${failures.length} problems\n${[...new Set(failures)].slice(0, 20).map((entry) => `  ${entry}`).join('\n')}`)
  process.exit(1)
}
const wrong = bank.filter(({ verdict }) => verdict === 'reject').length
console.log(`Merge queue rules hold. ${bank.length} pull requests registered, ${wrong} with a culprit, each found on its line.`)
