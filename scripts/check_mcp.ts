/**
 * The MCP server end to end, without the network: the official client on one
 * side, the round's own code on the other, and a relay in memory between.
 * Both protocol generations have to see the same tools and get the same work done.
 * What a pull request looks like in a chat is held up by check_card.ts.
 */
import { Client, StreamableHTTPClientTransport } from '@modelcontextprotocol/client'
import { another } from '../server/mcp/queue'
import { companyCalled } from '../server/mcp/practice'
import { createArena } from '../server/mcp/server'
import type { Relay } from '../server/mcp/relay'
import { CARD_URI, SITE, readDealt } from '../src/card/wire'
import { COMPANY_TAGS } from '../src/data/companyTags'
import { LOOPS } from '../src/data/loops'
import { Desk } from '../src/lib/agent/desk'
import type { DeskHost } from '../src/lib/agent/desk'
import { codeOf, newCode, readCall } from '../src/lib/agent/wire'
import type { AssistMessage } from '../src/lib/ai/assistant'
import type { Answered, ProposedWrite } from '../src/lib/ai/loop'
import { culpritLine } from '../src/lib/queue/call'
import { AHEAD, dailyFor, dayNumber } from '../src/lib/queue/daily'
import { problems } from '../src/problems/cards'
import { ALL_DIFFS } from '../src/problems/diffs/all'
import { THEME_LABELS } from '../src/problems/diffs/types'

let failed = 0
function check(what: string, ok: boolean, detail?: unknown): void {
  if (ok) return
  failed += 1
  console.error(`FAIL ${what}${detail === undefined ? '' : `\n     ${JSON.stringify(detail)?.slice(0, 600)}`}`)
}

// ------------------------------------------------------------- the round

/** A round with nobody in front of it: files in a map, and a queue of answers to its diffs. */
function round() {
  const files = new Map([
    ['README.md', '# Cart\n\nMake the total right.'],
    ['src/cart.py', 'def total(items):\n    return sum(items) + 1\n'],
  ])
  const seen: ProposedWrite[] = []
  const steps: AssistMessage[] = []
  const joined: string[] = []
  let decide: ((answer: Answered) => void) | null = null
  const host: DeskHost = {
    title: 'Cart',
    paths: () => [...files.keys()],
    read: (path) => files.get(path),
    joined: (name) => void joined.push(name),
    said: () => {},
    run: async (command) => ({ output: `ran ${command}\n${files.get('src/cart.py')}`, code: 0 }),
    propose: (change) => {
      seen.push(change)
      return new Promise((resolve) => {
        decide = (answer) => {
          if (answer === true || answer === 'auto') files.set(change.path, change.after)
          decide = null
          resolve(answer)
        }
      })
    },
  }
  const desk = new Desk(host, (step) => void steps.push(step))
  return { files, seen, steps, joined, desk, arrived: 0, answer: (answer: Answered) => decide?.(answer), asking: () => decide !== null }
}

/** Passes calls straight to open rounds, over the same checks a tab makes. */
function memoryRelay(open: Map<string, ReturnType<typeof round>>, waitMs = 60): Relay {
  return {
    async ask(code, call) {
      const there = open.get(code)
      const read = readCall(JSON.parse(JSON.stringify(call)))
      if (!there || !read) return { state: 'nobody' }
      there.arrived += 1
      const late = new Promise<null>((resolve) => setTimeout(() => resolve(null), waitMs))
      const text = await Promise.race([there.desk.take(read), late])
      return text === null ? { state: 'waiting' } : { state: 'answered', text }
    },
  }
}

const until = async (what: () => boolean) => {
  for (let tries = 0; tries < 200 && !what(); tries += 1) await new Promise((resolve) => setTimeout(resolve, 5))
}

/** A round's relay and nothing in it, for what needs none. */
const page = { page: '/agents', card: '<p>The card</p>', icon: 'data:image/png;base64,AAAA' }

type Era = 'modern' | 'legacy'

async function connect(era: Era, server: ReturnType<typeof createArena>) {
  const client = new Client(
    { name: 'claude-code', version: '9.9.9' },
    { versionNegotiation: { mode: era === 'modern' ? { pin: '2026-07-28' } : 'legacy' } },
  )
  const transport = new StreamableHTTPClientTransport(new URL('http://arena.test/mcp'), {
    fetch: (url, init) => server.fetch(new Request(url, { ...init, headers: { ...Object.fromEntries(new Headers(init?.headers)), 'user-agent': 'claude-code/9.9.9 (cli)' } })),
  })
  await client.connect(transport)
  const call = async (name: string, args: Record<string, unknown>) => {
    const result = await client.callTool({ name, arguments: args })
    const [first] = result.content as { type: string; text?: string }[]
    return { text: first?.text ?? '', failed: result.isError === true, dealt: readDealt(result._meta), forModel: result.structuredContent }
  }
  return { client, call }
}

// ---------------------------------------------------------------- checks

for (const typed of ['k7qf2-9mxtb', ' K7QF2 9MXTB ', 'K7QF29MXTB']) check(`${typed} is a code`, codeOf(typed) === 'K7QF2-9MXTB')
check('letters that look alike are read as what they look like', codeOf('OIL00-00000') === '01100-00000')
for (const typed of ['', 'K7QF2', 'K7QF2-9MXTB1', 'K7QF2-9MXT!']) check(`"${typed}" is not a code`, codeOf(typed) === null)
const codes = new Set(Array.from({ length: 2000 }, newCode))
check('codes do not repeat', codes.size === 2000)
check('every new code reads back', [...codes].every((code) => codeOf(code) === code))

for (const bad of [null, 1, {}, { id: 'x' }, { id: 'abcd', tool: 'read_file' }, { id: '../..', tool: 'read_file', args: {} }, { id: 'abcd', tool: 5, args: {} }])
  check(`${JSON.stringify(bad)} is not a call`, readCall(bad) === null)
check('a caller with no name still has one', readCall({ id: 'abcd', tool: 'x', args: {} })?.by.name === 'Your agent')
check('a long name is cut', readCall({ id: 'abcd', tool: 'x', args: {}, by: { name: 'n'.repeat(500) } })?.by.name.length === 40)

for (const era of ['modern', 'legacy'] as const) {
  const code = newCode()
  const here = round()
  const server = createArena({ relay: memoryRelay(new Map([[code, here]])), ...page })
  const { client, call } = await connect(era, server)
  const said = (what: string) => `${era}: ${what}`
  const spoken = client.getNegotiatedProtocolVersion() ?? ''
  check(said('that is the protocol being spoken'), era === 'modern' ? spoken === '2026-07-28' : spoken !== '' && spoken < '2026', spoken)

  const { tools } = await client.listTools()
  check(said('the tools are there'), ['join_round', 'list_files', 'read_file', 'edit_file', 'write_file', 'run_command', 'wait_for_answer', 'post_message'].every((name) => tools.some((tool) => tool.name === name)), tools.map((tool) => tool.name))
  // What the app directories of Claude and ChatGPT turn a server down for.
  for (const { name, title, description, annotations } of tools) {
    check(said(`${name} has a title that fits`), Boolean(title) && title!.length <= 60, title)
    check(said(`${name} says what it is`), Boolean(description) && description!.length <= 1024)
    check(said(`${name} says what it does to things`), [annotations?.readOnlyHint, annotations?.destructiveHint, annotations?.openWorldHint].every((hint) => typeof hint === 'boolean'), annotations)
  }
  const { prompts } = await client.listPrompts()
  check(said('the prompts are there'), ['join', 'daily'].every((name) => prompts.some((prompt) => prompt.name === name)))
  check(said('the owl comes along'), client.getServerVersion()?.icons?.[0]?.src === page.icon, client.getServerVersion())

  const join = await call('join_round', { code: code.toLowerCase().replace('-', ' ') })
  check(said('joining hands over the task'), !join.failed && join.text.includes('Make the total right.') && join.text.includes('src/cart.py'), join)
  check(said('the round knows who joined'), here.joined[0] === 'Claude Code', here.joined)

  check(said('files are listed'), (await call('list_files', { code })).text === 'README.md\nsrc/cart.py')
  check(said('a file is read'), (await call('read_file', { code, path: 'src/cart.py' })).text.includes('+ 1'))
  check(said('a missing file is an error'), (await call('read_file', { code, path: 'src/nope.py' })).failed)
  check(said('a path out of the round is an error'), (await call('read_file', { code, path: '../secret' })).failed)
  check(said('only tests and scripts run'), (await call('run_command', { code, command: 'rm -rf /' })).failed)
  check(said('tests run'), (await call('run_command', { code, command: 'pytest' })).text.startsWith('exit code 0'))

  // An edit that is answered while the agent waits.
  const yes = call('edit_file', { code, path: 'src/cart.py', old_text: ' + 1', new_text: '', reason: 'The total was one too high.' })
  await until(here.asking)
  check(said('the diff is the whole file with one change'), here.seen[0]?.after === 'def total(items):\n    return sum(items)\n' && here.seen[0].reason === 'The total was one too high.', here.seen[0])
  check(said('nothing is written before the answer'), here.files.get('src/cart.py')!.includes('+ 1'))
  here.answer(true)
  check(said('a yes reaches the agent'), (await yes).text.startsWith('The candidate accepted'))
  check(said('and is written'), !here.files.get('src/cart.py')!.includes('+ 1'))

  // One that takes longer than the agent waits.
  const slow = await call('write_file', { code, path: 'src/new.py', content: 'x = 1\n', reason: 'A new file.' })
  const id = /id "(\w+)"/.exec(slow.text)?.[1]
  check(said('a slow answer is said to be on its way'), !slow.failed && id !== undefined, slow)
  const still = await call('wait_for_answer', { code, id })
  check(said('and stays under the same id'), still.text.includes(`"${id}"`), still)
  const waiting = call('wait_for_answer', { code, id })
  here.answer({ no: 'We do not need this file.' })
  const no = await waiting
  check(said('a no comes with the reason'), no.text.startsWith('The candidate rejected') && no.text.includes('We do not need this file.'), no)
  check(said('and nothing is written'), !here.files.has('src/new.py'))
  check(said('the answer can be read again'), (await call('wait_for_answer', { code, id })).text === no.text)
  check(said('an unknown id is an error'), (await call('wait_for_answer', { code, id: 'zzzz9999' })).failed)

  // Two at once: the second waits its turn, and is worked out from what the first left.
  here.files.set('src/cart.py', 'a = 1\nb = 2\n')
  const first = call('edit_file', { code, path: 'src/cart.py', old_text: 'a = 1', new_text: 'a = 10', reason: 'one' })
  await until(here.asking)
  const before = here.arrived
  const second = call('edit_file', { code, path: 'src/cart.py', old_text: 'b = 2', new_text: 'b = 20', reason: 'two' })
  await until(() => here.arrived > before)
  check(said('one diff is on screen at a time'), here.seen.at(-1)?.reason === 'one')
  here.answer(true)
  await first
  await until(here.asking)
  here.answer(true)
  await second
  check(said('two edits at once both land'), here.files.get('src/cart.py') === 'a = 10\nb = 20\n', here.files.get('src/cart.py'))
  check(said('text that is not there cannot be replaced'), (await call('edit_file', { code, path: 'src/cart.py', old_text: 'c = 3', new_text: '', reason: '' })).failed)
  here.files.set('src/cart.py', 'x\nx\n')
  check(said('nor text that is there twice'), (await call('edit_file', { code, path: 'src/cart.py', old_text: 'x', new_text: 'y', reason: '' })).failed)
  check(said('writing what is there already asks nobody'), (await call('write_file', { code, path: 'src/cart.py', content: 'x\nx\n', reason: '' })).text.startsWith('No change'))

  check(said('a message lands on the timeline'), !(await call('post_message', { code, text: 'Looking at the cart first.' })).failed && here.steps.some((step) => step.content === 'Looking at the cart first.'))
  const calls = here.steps.filter((step) => step.tool_calls).map((step) => step.tool_calls![0].id)
  check(said('every step on the timeline has its result'), calls.length > 0 && calls.every((call) => here.steps.some((step) => step.tool_call_id === call)))

  check(said('a round nobody has open is an error'), (await call('list_files', { code: newCode() })).failed)
  const typo = await call('list_files', { code: 'hello' })
  check(said('something that is not a code is told apart'), typo.failed && typo.text.includes('is not a round code'), typo)
  await client.close()
}

// ------------------------------------------------------- the merge queue

const today = new Date().toISOString().slice(0, 10)
const dayAfter = (day: string, days: number) => new Date(Date.parse(day) + days * 86_400_000).toISOString().slice(0, 10)

for (const era of ['modern', 'legacy'] as const) {
  const { client, call } = await connect(era, createArena({ relay: memoryRelay(new Map()), ...page, callsPerMinute: 10_000 }))
  const said = (what: string) => `${era}: ${what}`

  const { resources } = await client.listResources()
  const { contents } = await client.readResource({ uri: CARD_URI })
  const [sheet] = contents as { mimeType?: string; text?: string; _meta?: { ui?: { csp?: { resourceDomains?: string[] } } } }[]
  check(said('the card is on the list'), resources.some(({ uri }) => uri === CARD_URI))
  check(said('and is a page chat apps know how to show'), sheet.mimeType === 'text/html;profile=mcp-app' && sheet.text === page.card, sheet)
  check(said('that may ask the site for its typeface'), sheet._meta?.ui?.csp?.resourceDomains?.includes(SITE) === true, sheet._meta)
  const { tools } = await client.listTools()
  const shows = tools.filter((tool) => (tool._meta?.ui as { resourceUri?: string } | undefined)?.resourceUri === CARD_URI).map(({ name }) => name)
  check(said('it comes up with the two tools that deal one'), shows.sort().join() === 'daily_pull_request,next_pull_request', shows)

  const daily = await call('daily_pull_request', {})
  check(said('the daily needs no arguments, and says it guessed the day'), daily.dealt?.puzzle.id === dailyFor(ALL_DIFFS, today)!.id && daily.dealt.day === today && typeof daily.dealt.guessedAt === 'number', daily.dealt)
  for (const date of [today, dayAfter(today, 1), '2026-12-30', '2026-12-31']) {
    if (dayNumber(date) > dayNumber(today) + 1) continue
    const one = await call('daily_pull_request', { date })
    check(said(`the one of ${date} is the one on the site`), one.dealt?.puzzle.id === dailyFor(ALL_DIFFS, date)!.id && one.dealt.guessedAt === undefined, one.dealt?.puzzle.id)
  }
  for (const date of ['tomorrow', '2026-02-30', '2026-13-01', '2026-12-29', dayAfter(today, 2), '']) {
    const no = await call('daily_pull_request', { date })
    check(said(`there is none for "${date}"`), no.failed && !no.dealt, no.text)
  }

  // Through the whole queue without an answer to be seen, and then each one judged every way there is.
  const seen: string[] = []
  for (;;) {
    const next = await call('next_pull_request', { seen, rating: 1200 })
    if (!next.dealt) {
      check(said('the end of the queue is no error'), !next.failed && next.text.startsWith('That was all of them'), next.text)
      break
    }
    const { puzzle } = next.dealt
    check(said(`${puzzle.id} comes up once`), !seen.includes(puzzle.id))
    if (seen.includes(puzzle.id)) break
    seen.push(puzzle.id)
    const open = [puzzle.after, puzzle.context?.text, puzzle.ask, puzzle.claim].join('\n')
    check(said(`${puzzle.id} keeps its answer from the model`), next.forModel === undefined && ![puzzle.why, `about ${THEME_LABELS[puzzle.theme].toLowerCase()}`, ...(open.includes(puzzle.proof.call) ? [] : [puzzle.proof.call])].some((part) => next.text.includes(part)), next.text)
    check(said(`${puzzle.id} can be read without the card`), [puzzle.id, puzzle.title, puzzle.ask, puzzle.claim, puzzle.path, ...(puzzle.context ? [puzzle.context.text.trimEnd()] : [])].every((part) => next.text.includes(part)) && puzzle.after.trimEnd().split('\n').every((line, at) => !line.trim() || next.text.split('\n').some((row) => row.trimStart().startsWith(`${at + 1} `) && row.endsWith(line))))
  }
  const soon = Array.from({ length: AHEAD }, (_, days) => dailyFor(ALL_DIFFS, dayAfter(today, days))!.id)
  check(said('nothing of the coming week is given away'), soon.every((id) => !seen.includes(id)))
  check(said('and nothing else is held back'), seen.length === ALL_DIFFS.length - new Set(soon).size, [seen.length, ALL_DIFFS.length])

  for (const puzzle of ALL_DIFFS) {
    const at = culpritLine(puzzle)
    const judge = (verdict: string, line?: number) => call('judge_pull_request', { id: puzzle.id, verdict, ...(line ? { line } : {}) })
    const merged = await judge('merge')
    const sent = await judge('send_back', at ?? 1)
    const [good, bad] = at === undefined ? [merged, sent] : [sent, merged]
    check(said(`${puzzle.id}: the right call is right`), good.text.startsWith('That is the right call.') && good.text.includes(puzzle.why), good.text.slice(0, 200))
    check(said(`${puzzle.id}: the wrong one is not`), bad.text.startsWith('That is the wrong call.') && bad.text.includes(puzzle.why), bad.text.slice(0, 200))
    if (at === undefined) continue
    check(said(`${puzzle.id}: half right without the line`), (await judge('send_back')).text.startsWith('Sending it back is right, but no line was named.'))
    const past = puzzle.after.trimEnd().split('\n').length + 1
    check(said(`${puzzle.id}: a line that is not there is an error`), (await judge('send_back', past)).failed)
  }
  check(said('nor can one be judged that does not exist'), (await call('judge_pull_request', { id: 'nope', verdict: 'merge' })).failed)

  check(said('a theme is kept to'), (await call('next_pull_request', { theme: 'security' })).dealt?.puzzle.theme === 'security')
  await client.close()
}
check('the next one is close to the rating', [900, 1300, 1700].every((rating) => Math.abs(another([], rating, undefined, today, () => 0.99)!.rating - rating) <= 100))

// ------------------------------------------------------- what to practise

{
  const { client, call } = await connect('modern', createArena({ relay: memoryRelay(new Map()), ...page, callsPerMinute: 10_000 }))
  const slugsIn = (text: string) => [...text.matchAll(/\/problem\/([a-z0-9-]+)(?=\n|$)/g)].map((match) => match[1])
  const cardOf = (slug: string) => problems.find((card) => card.slug === slug)

  for (const about of ['sliding window', 'graphs', 'rate limiter', 'LRU cache', 'sql', 'typescript?']) {
    const { text } = await call('find_problems', { about, limit: 20 })
    const found = slugsIn(text)
    check(`"${about}" finds problems that are there, or says so`, found.length ? found.every((slug) => cardOf(slug)) : text.startsWith('Nothing fits'), text.slice(0, 200))
  }
  for (const [about, slug] of [['parking lot', 'parking-lot'], ['rate limiter', 'rate-limiter'], ['tic tac toe', 'tic-tac-toe'], ['hit counter', 'hit-counter'], ['LRU cache', 'lru-cache']]) check(`"${about}" finds ${slug} first`, slugsIn((await call('find_problems', { about })).text)[0] === slug)
  const google = slugsIn((await call('find_problems', { company: 'google', difficulty: 'Medium', minutes: 40, limit: 20 })).text)
  check('every filter is kept to', google.length > 0 && google.every((slug) => { const card = cardOf(slug)!; return card.companies?.includes('google') && card.difficulty === 'Medium' && card.budgetMinutes <= 40 }), google)
  check('six without a limit', slugsIn((await call('find_problems', {})).text).length === 6)
  const rounds = await call('find_problems', { track: 'ai' })
  check('an AI round says how the agent itself can join', rounds.text.includes('?agent=own') && slugsIn(rounds.text).every((slug) => cardOf(slug)?.category === 'ai'), rounds.text.slice(0, 300))
  check('a company nobody has heard of is said to be unknown', (await call('find_problems', { company: 'Initech' })).text.includes('Stripe'))

  for (const loop of LOOPS) {
    const { name } = COMPANY_TAGS[loop.company]
    for (const typed of [name, name.toLowerCase(), loop.company, ` ${name.toUpperCase()} `]) check(`"${typed}" is ${name}`, companyCalled(typed) === loop.company, companyCalled(typed))
    const { text } = await call('company_interview', { company: name })
    const missing = [...loop.rounds.flatMap((round) => [round.name, round.what, round.basis]), ...loop.sources.map((source) => source.url), `/loop/${loop.company}`, `not affiliated with ${name}`].filter((part) => !text.includes(part))
    check(`${name}: all of its loop is told`, missing.length === 0, missing)
    check(`${name}: every problem it names is there`, slugsIn(text).every((slug) => cardOf(slug)))
  }
  check('a company that was not looked into is said so', (await call('company_interview', { company: 'Initech' })).text.includes('has not looked into'))
  for (const typed of ['', '  ', '!!', 'a']) check(`"${typed}" is no company`, companyCalled(typed) === null)
  await client.close()
}

// The same call twice, which happens when a broadcast is sent again.
{
  const here = round()
  const call = { id: 'same1234', tool: 'write_file', args: { path: 'a.py', content: 'a', reason: '' }, by: { name: 'x' } }
  const [one, two] = [here.desk.take(call), here.desk.take(call)]
  await until(here.asking)
  here.answer(true)
  await Promise.all([one, two])
  check('a call that arrives twice asks once', here.seen.length === 1)
}

// The address itself.
{
  const server = createArena({ relay: memoryRelay(new Map()), ...page, callsPerMinute: 3 })
  const post = (body: unknown, headers: Record<string, string> = {}) =>
    server.fetch(new Request('http://arena.test/mcp', { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream', ...headers }, body: JSON.stringify(body) }))
  const visit = await server.fetch(new Request('http://arena.test/mcp', { headers: { accept: 'text/html,application/xhtml+xml' } }))
  check('a person in a browser is sent to the page', visit.status === 302 && visit.headers.get('location') === 'http://arena.test/agents')
  check('a preflight is answered', (await server.fetch(new Request('http://arena.test/mcp', { method: 'OPTIONS' }))).headers.get('access-control-allow-origin') === '*')
  const old = { jsonrpc: '2.0', id: 1, method: 'tools/list', params: {} }
  const statuses = []
  for (let n = 0; n < 5; n += 1) statuses.push((await post(old)).status)
  check('too many calls in a minute are turned away', statuses.join() === '200,200,200,429,429', statuses)
}

console.log(failed ? `${failed} checks failed` : 'The MCP server works for both protocol generations')
process.exit(failed ? 1 : 0)
