/**
 * Checks the recording of a round without running any of its code.
 *
 * Random rounds are played on a pretend page: typing, creating and deleting
 * files, diffs that are accepted, turned down, left unanswered or typed over
 * while they are on screen, and a reload in the middle. Whatever happened, the
 * files rebuilt from the tape have to be the files the page ended with, or
 * every verdict after that is about code nobody wrote. The same goes for a
 * round that travelled in a link, and a link that was tampered with has to be
 * turned away rather than half read.
 *
 *   npx tsx --import ./scripts/register-hooks.mjs scripts/check_replay.ts
 */
import { AFTER_A_NO, agentLoop, writeOutcome } from '../src/lib/ai/loop'
import type { AssistMessage } from '../src/lib/ai/assistant'
import { settle } from '../src/lib/ai/agent'
import { ROOK_SLUGS, loadRook, rookMove, takeOf } from '../src/lib/rook'
import type { RookScript, RookTake } from '../src/lib/rook'
import { stageIn } from '../src/lib/rook/words'
import { LONGEST_LINK, isCurrent, pack, peekLink, unpack } from '../src/lib/replay/pack'
import { fingerprint, land, patchOf, patched } from '../src/lib/replay/patch'
import { Recorder, filesAtEnd, freshReplay } from '../src/lib/replay/recorder'
import { SAMPLE } from '../src/lib/replay/sample.gen'
import { buildTimeline } from '../src/lib/replay/timeline'
import type { Timeline } from '../src/lib/replay/timeline'
import type { Files, Replay } from '../src/lib/replay/types'

const failures: string[] = []
const fail = (message: string) => {
  if (failures.length < 12) failures.push(message)
}

/** The same rounds every time, so a failure can be found again. */
let seed = 7
const random = (below: number) => {
  seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff
  return Math.floor((seed / 0x80000000) * below)
}
const pick = <T>(from: T[]): T => from[random(from.length)]
const same = (a: Files, b: Files) => fingerprint(a) === fingerprint(b) && JSON.stringify(Object.entries(a).sort()) === JSON.stringify(Object.entries(b).sort())

const WORDS = ['total', 'rate', 'return x', 'if not', '\u00e9t\u00e9', '\ud83e\udd89', '    pass', '# note', '', 'def f():']
const line = () => pick(WORDS) + (random(3) ? '' : ` ${random(9)}`)

function scramble(text: string): string {
  const lines = text.split('\n')
  const at = random(lines.length + 1)
  const kind = random(4)
  if (kind === 0) lines.splice(at, 0, line())
  else if (kind === 1) lines.splice(at, 1 + random(3))
  else if (kind === 2 && lines.length) lines[Math.min(at, lines.length - 1)] += random(2) ? ' x' : '\ud83e\udd89'
  else lines.splice(at, 1, line(), line())
  return lines.join('\n')
}

/** What a review reads, and nothing it does not. */
const essence = (timeline: Timeline) =>
  JSON.stringify(
    timeline.moments.map((moment) => [
      moment.kind,
      moment.turn,
      fingerprint(moment.before),
      fingerprint(moment.after),
      moment.kind === 'call' ? [moment.yes, moment.auto, moment.path, moment.why, moment.offered, moment.lines] : moment.kind === 'hand' ? moment.paths : [moment.passed, moment.total],
    ]),
  )

async function travels(number: number, replay: Replay, starter: Files) {
  const { slug, raw } = await peekLink(await pack(replay, starter, null))
  const back = unpack(raw, starter, null)
  if (slug !== replay.slug || back.replay.id !== replay.id) fail(`round ${number}: a link says it is another round`)
  if (essence(buildTimeline(back.replay, starter)) !== essence(buildTimeline(replay, starter))) fail(`round ${number}: a link brings back another round`)
  return raw
}

/** Changes one thing somewhere in a link. Whatever it was, reading it is safe. */
function tampered(raw: unknown, starter: Files) {
  const copy = JSON.parse(JSON.stringify(raw)) as Record<string, unknown>
  const junk = () => pick<unknown>([null, -1, 1e12, 0.5, '', '../../etc/passwd', 'judge/test_grading.py', '/abs.py', 'a\u0000b', [], {}, [[]], true, 'x'.repeat(300_000)])
  let at: unknown = copy
  for (let depth = random(5); depth >= 0; depth -= 1) {
    const keys = Object.keys(at as object)
    if (!keys.length) break
    const key = pick(keys)
    const next = (at as Record<string, unknown>)[key]
    if (depth === 0 || typeof next !== 'object' || next === null) {
      ;(at as Record<string, unknown>)[key] = junk()
      break
    }
    at = next
  }
  let replay: Replay
  try {
    replay = unpack(copy, starter, null).replay
  } catch (error) {
    // Turned away on purpose. A TypeError would mean it stumbled.
    if ((error as Error).message !== 'not a round') fail(`a tampered link fails with ${(error as Error).name}: ${(error as Error).message}`)
    return
  }
  const paths = [...Object.keys(replay.base ?? {}), ...replay.events.flatMap((event) => ('p' in event ? [event.p.path] : []))]
  const bad = paths.find((path) => path.includes('..') || path.startsWith('/') || path.startsWith('judge/') || path.includes('\u0000'))
  if (bad !== undefined) fail(`a tampered link writes to ${JSON.stringify(bad)}`)
  buildTimeline(replay, starter)
}

async function bomb() {
  const stream = new Blob([new Uint8Array(50_000_000)]).stream().pipeThrough(new CompressionStream('deflate-raw'))
  const data = Buffer.from(await new Response(stream).arrayBuffer()).toString('base64url')
  const refused = await peekLink(data).then(
    () => false,
    () => true,
  )
  if (!refused) fail('a link that unpacks into 50 MB was read')
}

async function round(number: number) {
  const starter: Files = { 'a.py': Array.from({ length: 5 + random(12) }, line).join('\n'), 'b.py': line(), 'README.md': 'Read me' }
  let files: Files = random(3) ? { ...starter } : { ...starter, 'a.py': scramble(starter['a.py']), 'own.py': 'mine' }
  let clock = 1000
  let replay: Replay = freshReplay('x', starter, files, clock)
  const open = () => new Recorder(JSON.parse(JSON.stringify(replay)) as Replay, starter, (next) => (replay = next), () => clock)
  let recorder = open()
  let ids = 0

  const type = () => {
    const path = pick([...Object.keys(files), 'new.py'])
    files = { ...files, [path]: scramble(files[path] ?? '') }
    recorder.sync(files)
  }
  for (let step = 0; step < 40; step += 1) {
    clock += random(9000)
    const what = random(10)
    if (what < 4) type()
    else if (what === 4 && Object.keys(files).length > 1) {
      const next = { ...files }
      delete next[pick(Object.keys(next))]
      files = next
      recorder.sync(files)
    } else if (what === 5) recorder.opened(pick(Object.keys(files)))
    else if (what === 6) {
      // A reload. Everything the page knows comes back out of the tape.
      recorder = open()
      recorder.sync(files)
    } else {
      const path = random(5) ? pick(Object.keys(files)) : 'made.py'
      const before = files[path]
      const after = scramble(before ?? '')
      if (after === before) continue
      const id = `d${ids++}`
      recorder.proposed(id, path, after, 'why', 'rook')
      for (let typed = random(3); typed > 0; typed -= 1) {
        clock += random(6000)
        type()
      }
      clock += random(20_000)
      const answer = random(5)
      if (answer === 0) continue
      const yes = answer < 4
      recorder.decided(id, yes)
      if (yes) {
        // What the page writes on a yes. See `landing` in OfferPane.tsx.
        const { text } = land(patchOf(path, before, after)!, before, files[path])
        files = { ...files, [path]: text! }
        recorder.sync(files)
      }
    }
  }
  const saved = JSON.parse(JSON.stringify(replay)) as Replay
  if (!same(filesAtEnd(saved, starter), files)) fail(`round ${number}: the tape ends on other files than the page`)
  const timeline = buildTimeline(saved, starter)
  if (!same(timeline.end, files)) fail(`round ${number}: the timeline ends on other files than the page`)
  timeline.moments.forEach((moment, index) => {
    const before = index ? timeline.moments[index - 1].after : timeline.start
    if (!same(moment.before, before)) fail(`round ${number}: moment ${index} does not start where the last one ended`)
  })
  const accepted = saved.events.filter((event) => event.k === 'call' && event.yes).length
  const strays = saved.events.filter((event, index) => event.k === 'edit' && saved.events[index - 1]?.k === 'call' && event.t === saved.events[index - 1].t)
  if (accepted && strays.length) fail(`round ${number}: an accepted diff was also recorded as typing`)
  if (number % 5 === 0) {
    const raw = await travels(number, saved, starter)
    for (let index = 0; index < 20; index += 1) tampered(raw, starter)
  }
}

/** An edit on another line survives a yes, and one on the same line is reported. */
function landing() {
  for (let index = 0; index < 20_000; index += 1) {
    const lines = Array.from({ length: 6 + random(20) }, (_, k) => `line ${k} ${random(5)}`)
    const agentLine = random(lines.length)
    const myLine = random(lines.length)
    const before = lines.join('\n')
    const after = lines.map((text, k) => (k === agentLine ? `AGENT ${random(9)}` : text)).join('\n')
    const mine = random(3)
    const edit = (source: string[]) =>
      mine === 0
        ? source.map((text, k) => (k === myLine ? `${text} MINE` : text))
        : mine === 1
          ? [...source.slice(0, myLine), 'MINE', ...source.slice(myLine)]
          : source.filter((_, k) => k !== myLine)
    const now = edit(lines).join('\n')
    const offer = patchOf('f', before, after)
    if (!offer) continue
    const { text, clash } = land(offer, before, now)
    if (clash) {
      if (Math.abs(agentLine - myLine) > 1) fail(`lines ${agentLine} and ${myLine} do not touch, but the diff was called a clash`)
      if (text !== patched(before, offer)) fail('a clash has to leave the file the way the agent wrote it')
      continue
    }
    const want = edit(after.split('\n')).join('\n')
    if (agentLine !== myLine && text !== want) fail(`an edit to line ${myLine} was lost under a diff to line ${agentLine}`)
  }
}

/** A diff that was on screen when Stop was pressed comes back, and is not a no. */
async function stopped(slug: string) {
  const script = (await loadRook(slug))!
  const { problems } = await import('../src/problems')
  const files = problems.find((entry) => entry.slug === slug)!.workspace!.files
  const read = (path: string) => files[path]
  const think = async (history: AssistMessage[]) => ({ ...rookMove(script, history, { read, starter: read }), model: 'rook' })
  const run = async () => ({ output: 'FAILED tests/test_x.py::test_stage1_a\n=== 1 failed in 0.01s ===', code: 1 })
  const offered: string[] = []
  let latest: AssistMessage[] = [{ role: 'user', content: 'Do Stage 1.' }]
  for (let turn = 0; turn < 2; turn += 1) {
    const controller = new AbortController()
    await agentLoop({
      history: latest,
      think,
      signal: controller.signal,
      onUpdate: (next) => (latest = next),
      host: {
        paths: () => Object.keys(files),
        read,
        run,
        propose: async (change) => {
          offered.push(takeOf(change.id)!)
          controller.abort()
          return false
        },
      },
    }).catch((error: Error) => {
      if (error.name !== 'AbortError') throw error
    })
    latest = settle(latest)
    const write = latest.findLast((entry) => entry.role === 'tool')
    if (writeOutcome(write?.content) !== 'stopped') fail(`${slug}: a stopped diff reads as "${writeOutcome(write?.content)}"`)
    latest = [...latest, { role: 'user', content: 'Carry on.' }]
  }
  if (offered.length !== 2 || offered[0] !== offered[1]) fail(`${slug}: after Stop, Rook moved from ${offered[0]} to ${offered[1]}`)
  for (const { prompt } of AFTER_A_NO) {
    const named = stageIn(prompt, script)
    if (named) fail(`${slug}: "${prompt}" is taken for Stage ${named.stage}`)
  }
}

/** A link carries Rook's edits by name, so it holds for as long as those edits do, whatever else is reworded. */
async function lasts() {
  const script = (await loadRook(SAMPLE.slug))!
  const { problems } = await import('../src/problems')
  const { files } = problems.find((entry) => entry.slug === SAMPLE.slug)!.workspace!
  const link = await pack(SAMPLE, files, script)
  const { raw } = await peekLink(link)
  if (essence(buildTimeline(unpack(raw, files, script).replay, files)) !== essence(buildTimeline(SAMPLE, files))) fail('the sample round comes back from its link as another round')
  const used = new Set(SAMPLE.events.flatMap((event) => (event.k === 'diff' && event.take ? [event.take] : [])))
  const changed = (change: (take: RookTake) => RookTake): RookScript => ({
    ...script,
    stages: script.stages.map((stage) => ({ ...stage, steps: stage.steps.map((step) => ({ ...step, takes: step.takes.map(change) })) })),
  })
  const edited = (take: RookTake): RookTake => ({ ...take, edits: [...take.edits, { kind: 'append', code: '# more' }] })
  const cases: [string, boolean, RookScript | null, Files][] = [
    ['nothing changed', true, script, files],
    ['a note was reworded', true, changed((take) => ({ ...take, say: 'Done.', note: 'Reworded.' })), files],
    ['an edit it does not use changed', true, changed((take) => (used.has(take.id) ? take : edited(take))), files],
    ['an edit it uses changed', false, changed((take) => (used.has(take.id) ? edited(take) : take)), files],
    ['the script is gone', false, null, files],
    ['the repository changed', false, script, { ...files, 'README.md': 'Another task.' }],
  ]
  for (const [what, want, now, starter] of cases) if (isCurrent(raw, starter, now) !== want) fail(`${what}, and a link made before it ${want ? 'no longer opens' : 'still opens'}`)
  if (link.length > LONGEST_LINK) fail(`the sample round makes a link of ${link.length} characters`)
}

const ROUNDS = 1500
for (let number = 0; number < ROUNDS; number += 1) await round(number)
landing()
await bomb()
await Promise.all([lasts(), ...ROOK_SLUGS.map(stopped)])

if (failures.length) {
  console.error(failures.join('\n'))
  process.exit(1)
}
console.log(`${ROUNDS} recorded rounds rebuild exactly, diffs land right over later edits, and links come back whole or not at all.`)
