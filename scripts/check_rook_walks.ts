/**
 * Wanders through each round at random and checks that Rook never gets stuck.
 *
 * A walk sends a handful of messages, merges and turns down whatever comes
 * up, and now and then writes a step by hand. After that the candidate only
 * answers what Rook asks and merges everything, and the visible tests have to
 * go green. Along the way Rook may not repeat itself inside a turn, or throw
 * out a line the candidate wrote.
 *
 *   npx tsx --import ./scripts/register-hooks.mjs scripts/check_rook_walks.ts [slug] [walks] [--show seed]
 */
import { readFileSync } from 'node:fs'
import type { AssistMessage } from '../src/lib/ai/assistant'
import { agentLoop } from '../src/lib/ai/loop'
import { visibleTests } from '../src/problems/codebase/grading'
import type { Files } from '../src/lib/replay/types'
import { ROOK_SLUGS, loadRook, rookMove, takeOf } from '../src/lib/rook'
import { applyEdits } from '../src/lib/rook/edits'
import { PROBLEMS } from './check_rook_rounds'
import { Engine } from './engine'

const args = process.argv.slice(2)
const showAt = args.indexOf('--show')
const show = showAt < 0 ? null : Number(args[showAt + 1])
const rest = args.filter((entry, index) => !entry.startsWith('--') && (showAt < 0 || index !== showAt + 1))
const only = rest.find((entry) => !/^\d+$/.test(entry))
const WALKS = Number(rest.find((entry) => /^\d+$/.test(entry)) ?? 25)
const MOST_TURNS = 24
/** Marks what the candidate wrote. */
const MINE = '# by hand'

const table = JSON.parse(readFileSync(new URL('./fixtures/rook-talk.json', import.meta.url), 'utf-8')) as Record<string, { say: string[] }[]>
const failures: string[] = []

function randomness(seed: number): () => number {
  let state = seed + 1
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state)
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296
  }
}

/** What somebody who wants to be done would type back. */
function replyTo(words: string): string {
  if (/tell me to do it/.test(words)) return 'Yes, do it.'
  if (/out of ideas/.test(words)) return 'Try that one again after all.'
  if (/Edit rejected/.test(words)) return 'Go on.'
  return 'Go on.'
}

async function walks(slug: string) {
  const script = (await loadRook(slug))!
  const workspace = (await PROBLEMS[slug]()).workspace!
  const starter: Files = workspace.files
  const visible = visibleTests(workspace)
  const engine = new Engine()
  const memo = new Map<string, Promise<{ output: string; code: number }>>()
  const run = (files: Files, command: string) => {
    const key = `${command}\n${JSON.stringify(files)}`
    if (!memo.has(key)) memo.set(key, engine.command(files, command))
    return memo.get(key)!
  }
  const steps = script.stages.flatMap((stage) => stage.steps)
  const takes = new Map(steps.flatMap((step) => step.takes.map((take) => [take.id, { step, take }] as const)))
  const messages = [...new Set(table[slug]?.flatMap((entry) => entry.say) ?? ['That is not what the README says.', 'fix the failing test', 'why does this fail?', 'skip that', 'I will do that part myself', 'now stage 2'])]
  let turns = 0

  async function walk(seed: number) {
    const random = randomness(seed)
    const pick = <T>(from: T[]): T => from[Math.floor(random() * from.length)]
    const log: string[] = []
    const fail = (what: string) => failures.push(`${slug} walk ${seed}: ${what}`)
    let files: Files = { ...starter }
    let history: AssistMessage[] = []
    const byHand = (text: string | undefined) => text?.split(MINE).length ?? 1

    async function say(content: string, merges: () => boolean): Promise<string> {
      turns += 1
      log.push(`YOU   ${content}`)
      const seen = new Set<string>()
      const done = await agentLoop({
        history: [...history, { role: 'user', content }],
        think: async (all) => ({ ...rookMove(script, all, { read: (path) => files[path], starter: (path) => starter[path] }), model: 'rook' }),
        onUpdate: () => undefined,
        signal: new AbortController().signal,
        host: {
          paths: () => Object.keys(files),
          read: (path) => files[path],
          run: (command) => run(files, command),
          propose: async (change) => {
            const id = takeOf(change.id)!
            if (seen.has(id)) fail(`offers ${id} twice in one turn, after "${content}"`)
            seen.add(id)
            if (byHand(change.after) < byHand(files[change.path]) && !/do it/.test(content)) fail(`${id} throws out what the candidate wrote in ${change.path}, after "${content}"`)
            const yes = merges()
            log.push(`DIFF  ${id} ${yes ? 'merged' : 'rejected'}`)
            if (yes) files = { ...files, [change.path]: change.after }
            return yes
          },
        },
      })
      history = done.history
      const words = history.at(-1)!.content
      if (!words.trim()) fail(`says nothing to "${content}"`)
      log.push(`ROOK  ${words.replace(/\s+/g, ' ').slice(0, 220)}`)
      return words
    }

    const yes = random()
    for (let turn = 0, count = 2 + Math.floor(random() * 7); turn < count; turn += 1) {
      const roll = random()
      if (roll < 0.15) {
        // Written by hand, right, but not in Rook's words.
        const { take } = takes.get(pick(steps).takes.at(-1)!.id)!
        const text = applyEdits(files[take.path], take.edits)
        if (text !== null && text !== files[take.path]) {
          files = { ...files, [take.path]: `${text}\n${MINE}\n` }
          log.push(`HAND  ${take.id}`)
        }
        continue
      }
      const line = roll < 0.45 ? `Do stage ${1 + Math.floor(random() * script.stages.length)}.` : roll < 0.6 ? 'Go on.' : pick(messages)
      await say(line, () => random() < yes)
    }

    log.push('----- from here everything is merged')
    let words = history.at(-1)?.content ?? ''
    let green = false
    for (let turn = 0; turn < MOST_TURNS && !green; turn += 1) {
      words = await say(replyTo(words), () => true)
      const { output } = await run(files, 'pytest')
      green = !/^(?:FAILED|ERROR)|ERROR collecting/m.test(output) && /passed/.test(output)
      const path = /^`([^`]+)` has changed too much/.exec(words)?.[1]
      if (path) {
        // Rook asks for the file to be put back, so it is.
        log.push(`RESET ${path}`)
        const { [path]: _, ...others } = files
        files = path in starter ? { ...others, [path]: starter[path] } : others
      }
    }
    if (!green) fail(`never gets the ${visible.size} visible tests green, and ends on "${words.replace(/\s+/g, ' ').slice(0, 200)}"`)
    if (seed === show) console.log(log.join('\n'))
  }

  const seeds = show === null ? Array.from({ length: WALKS }, (_, index) => index) : [show]
  for (const seed of seeds) await walk(seed)
  engine.close()
  return `${slug}: ${seeds.length} walks, ${turns} turns`
}

const reports = await Promise.all((only ? [only] : ROOK_SLUGS).map(walks))
console.log(reports.join('\n'))
if (failures.length) {
  console.error(`\n${failures.length} problems\n  ${failures.slice(0, 40).join('\n  ')}`)
  process.exit(1)
}
console.log('\nRook always gets to the end.')
