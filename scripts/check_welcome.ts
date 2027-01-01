/**
 * Checks what the landing page says about the rest of the site: every link and
 * suggested question of its Owl (src/components/landing/welcomeAgent.ts) leads
 * somewhere, and every stage (rounds.ts) has its problem and its recordings.
 *
 *   npm run check-welcome
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { GREETING, FALLBACK, route } from '../src/components/landing/welcomeAgent'
import type { WelcomeReply } from '../src/components/landing/welcomeAgent'
import { ROUNDS } from '../src/components/landing/rounds'
import { loopOf } from '../src/data/loops'
import { getProblem } from '../src/problems'
import { isRarelyAsked } from '../src/problems/tiers'

/** A question a visitor may well type, and what should answer it. */
const ASKED: [string, string][] = [
  ['What is an AI-assisted interview?', 'ai-round'],
  ["What is Stripe's loop?", 'loop'],
  ['stripe', 'loop'],
  ['how many rounds does google have', 'loop'],
  ['What does the interview process at Amazon look like?', 'loop'],
  ['quy trinh phong van', 'loop'],
  ['What is the merge queue?', 'queue'],
  ['would you merge this?', 'queue'],
  ['Draw the agent loop', 'diagram'],
  ['Draw a URL shortener', 'diagram'],
  ['Make a Big-O cheat sheet', 'image'],
  ['Show a video walkthrough', 'video'],
  ['Show a system design video', 'video'],
  ['Plan two weeks of prep', 'plan'],
  ['Plan it for Rippling', 'plan'],
  ['Chat or agent mode?', 'modes'],
  ['Can I bring my own agent?', 'own-agent'],
  ['does it work with claude code', 'own-agent'],
  ['do you have an mcp server', 'own-agent'],
  ['Can I use a local model?', 'local-model'],
  ['does this work with ollama', 'local-model'],
  ['run a model on my computer', 'local-model'],
  ['How is it scored?', 'scoring'],
  ['Assessment tips', 'tips'],
  ['Start an assessment', 'start'],
  ['How is this built?', 'built'],
  ['is it free?', 'pricing'],
  ['do you support java', 'languages'],
  ['can I practice with a friend', 'mock'],
  ['hello', 'greeting'],
]

const root = new URL('../', import.meta.url)
const read = (path: string) => readFileSync(new URL(path, root), 'utf-8')
const app = read('src/App.tsx') + read('src/AppShell.tsx')
const routes = new Set([...app.matchAll(/path="([^"]+)"/g)].map((match) => (match[1].startsWith('/') ? match[1] : `/${match[1]}`)))
const landing = readdirSync(new URL('src/components/landing/', root))
  .filter((file) => file.endsWith('.tsx'))
  .map((file) => read(`src/components/landing/${file}`))
  .join('\n')

const problems: string[] = []
const seen = new Set<string>()

function leads(to: string): boolean {
  if (to.startsWith('#')) return landing.includes(`id="${to.slice(1)}"`)
  const [, page, name] = to.split('/')
  if (page === 'problem') {
    const problem = getProblem(name)
    return problem !== undefined && !isRarelyAsked(problem)
  }
  if (page === 'loop') return loopOf(name) !== undefined
  return routes.has(to)
}

/** A reply's links, then the questions it suggests, one level after another. */
function follow(reply: WelcomeReply, from: string) {
  const links = [...reply.text.matchAll(/\]\(([^)]+)\)/g)].map((match) => match[1])
  for (const to of [...links, ...(reply.actions ?? []).map((action) => action.to)]) {
    if (!leads(to)) problems.push(`"${from}" links to ${to}, which is not there`)
  }
  if (/[\u2013\u2014]/.test(reply.text)) problems.push(`long dash in the answer to "${from}"`)
  for (const question of reply.suggestions ?? []) {
    if (seen.has(question)) continue
    seen.add(question)
    const next = route(question)
    if (next) follow(next.reply, question)
    else problems.push(`nothing answers "${question}", which "${from}" suggests`)
  }
}

follow(GREETING, 'the greeting')
follow(FALLBACK, 'the fallback')
for (const [question, intent] of ASKED) {
  const got = route(question)
  if (got?.reply.intent !== intent) problems.push(`"${question}" goes to ${got?.reply.intent ?? 'nothing'}, not ${intent}`)
  if (got) follow(got.reply, question)
}

for (const round of ROUNDS) {
  if (!leads(`/problem/${round.sample}`)) problems.push(`${round.id}: ${round.sample} is not a problem in the list`)
  for (const file of [`${round.clip}.mp4`, `${round.clip}.webp`, `${round.clip}-dark.mp4`, `${round.clip}-dark.webp`]) {
    if (!existsSync(new URL(`public/landing/${file}`, root))) problems.push(`${round.id}: public/landing/${file} is missing`)
  }
}

for (const problem of problems) console.error(problem)
if (problems.length) process.exit(1)
console.log(`${seen.size} suggested questions and ${ASKED.length} typed ones answered, ${ROUNDS.length} stages with their recordings`)
