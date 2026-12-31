/**
 * Types about a thousand messages at Rook and checks what it does with each.
 *
 * The messages were written by people trying to confuse it: complaints with
 * no "wrong" in them, questions that are orders, words from another stage.
 * Each is sent in the state it was written for, and the answer has to be the
 * edit, or at least the stage, the message was about.
 *
 *   npx tsx --import ./scripts/register-hooks.mjs scripts/check_rook_talk.ts [slug] [--misses]
 */
import { readFileSync } from 'node:fs'
import type { AssistMessage } from '../src/lib/ai/assistant'
import { agentLoop } from '../src/lib/ai/loop'
import { loadRook, rookMove, takeOf } from '../src/lib/rook'
import type { RookScript } from '../src/lib/rook'
import type { Files } from '../src/lib/replay/types'
import { PROBLEMS } from './check_rook_rounds'
import { Engine } from './engine'

interface Entry {
  /**
   * What happened before: "start" for nothing, "no x" when edit x was just
   * turned down, "yes x" when it was merged and the turn went on, and
   * "trusting 2" when everything through Stage 2 was merged unread.
   */
  when: string
  /** The edit it has to bring up, */
  take?: string
  /** or the stage it is about, 0 when it is about none. */
  stage?: number
  say: string[]
}

/** Out of a hundred, how many have to land. People are vague, so not all of them can. */
const FLOOR = 95

interface Talk {
  files: Files
  history: AssistMessage[]
}

async function talk(slug: string, entries: Entry[]) {
  const script = (await loadRook(slug))!
  const starter = (await PROBLEMS[slug]()).workspace!.files
  const engine = new Engine()
  const ran = new Map<string, Promise<{ output: string; code: number }>>()
  const run = (files: Files, command: string) => {
    const key = `${command}\n${JSON.stringify(files)}`
    if (!ran.has(key)) ran.set(key, engine.command(files, command))
    return ran.get(key)!
  }
  const takes = new Map(script.stages.flatMap((stage) => stage.steps.flatMap((step) => step.takes.map((take) => [take.id, { ...take, stage: stage.stage }] as const))))

  /** One message, answered to the end of the turn or to the first no. */
  async function say({ files, history }: Talk, content: string, merges: (take: string) => boolean): Promise<Talk & { offered: string[] }> {
    const offered: string[] = []
    const done = await agentLoop({
      history: [...history, { role: 'user', content }],
      think: async (messages) => ({ ...rookMove(script, messages, { read: (path) => files[path], starter: (path) => starter[path] }), model: 'rook' }),
      onUpdate: () => undefined,
      signal: new AbortController().signal,
      host: {
        paths: () => Object.keys(files),
        read: (path) => files[path],
        run: (command) => run(files, command),
        propose: async (change) => {
          const id = takeOf(change.id)!
          offered.push(id)
          const yes = merges(id)
          if (yes) files = { ...files, [change.path]: change.after }
          return yes
        },
      },
    })
    return { files, history: done.history, offered }
  }

  async function reach(when: string): Promise<Talk> {
    let now: Talk = { files: { ...starter }, history: [] }
    const [how, target] = when.split(' ')
    if (how === 'start') return now
    if (how === 'trusting') {
      for (let stage = 1; stage <= Number(target); stage += 1) now = await say(now, `do stage ${stage}`, () => true)
      return now
    }
    for (const { stage } of script.stages) {
      for (let turn = 0; turn < 10; turn += 1) {
        const next = await say(now, turn ? 'No, that is not right. Try again.' : `do stage ${stage}`, (take) => (take === target ? how === 'yes' : !takes.get(take)!.flawed))
        now = next
        if (next.offered.includes(target)) return now
        if (!next.history.at(-1)!.content.startsWith('*Edit rejected')) break
      }
    }
    throw new Error(`${slug}: never got to ${target}`)
  }

  let landed = 0
  let all = 0
  const misses: string[] = []
  for (const { when, take, stage, say: messages } of entries) {
    const state = await reach(when)
    for (const message of messages) {
      const { offered, history } = await say(state, message, () => false)
      const words = history.at(-1)!.content
      const kept = /^I would keep that one\. ([\s\S]*)$/.exec(words)?.[1]
      const about = offered.length
        ? takes.get(offered[0])!.stage
        : kept
          ? [...takes.values()].find((entry) => entry.say.includes(kept))?.stage
          : script.stages.find((entry) => words.includes(entry.explain) || words.startsWith(entry.done))?.stage
      const got = offered[0] ?? `(${words.replace(/\s+/g, ' ').slice(0, 80)})`
      // A message about nothing in particular must not send Rook off to a later stage.
      const ok = take ? offered[0] === take : stage === 0 ? about === undefined || about === 1 : about === stage
      all += 1
      if (ok) landed += 1
      else misses.push(`  ${when.padEnd(22)} "${message}"\n${' '.repeat(26)}wants ${take ?? `stage ${stage}`}, got ${got}`)
    }
  }
  engine.close()
  return { slug, landed, all, misses }
}

const args = process.argv.slice(2)
const only = args.find((entry) => !entry.startsWith('--'))
const table = JSON.parse(readFileSync(new URL('./fixtures/rook-talk.json', import.meta.url), 'utf-8')) as Record<string, Entry[]>
const results = await Promise.all(
  Object.entries(table)
    .filter(([slug]) => !only || slug === only)
    .map(([slug, entries]) => talk(slug, entries)),
)
let low = false
for (const { slug, landed, all, misses } of results) {
  const share = (100 * landed) / all
  console.log(`${slug}: ${landed} of ${all} messages land, ${share.toFixed(1)}%`)
  if (args.includes('--misses')) console.log(misses.join('\n'))
  if (share < FLOOR) low = true
}
if (low) {
  console.error(`\nRook has to follow ${FLOOR} of 100 messages. Run with --misses to see the rest.`)
  process.exit(1)
}
