/**
 * The MCP server end to end, without the network: the official client on one
 * side, the round's own code on the other, and a relay in memory between.
 * Both protocol generations have to see the same tools and get the same work done.
 */
import { Client, StreamableHTTPClientTransport } from '@modelcontextprotocol/client'
import { createArena } from '../server/mcp/server'
import type { Relay } from '../server/mcp/relay'
import { Desk } from '../src/lib/agent/desk'
import type { DeskHost } from '../src/lib/agent/desk'
import { codeOf, newCode, readCall } from '../src/lib/agent/wire'
import type { AssistMessage } from '../src/lib/ai/assistant'
import type { Answered, ProposedWrite } from '../src/lib/ai/loop'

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
    return { text: first?.text ?? '', failed: result.isError === true }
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
  const server = createArena({ relay: memoryRelay(new Map([[code, here]])), page: '/agents' })
  const { client, call } = await connect(era, server)
  const said = (what: string) => `${era}: ${what}`
  const spoken = client.getNegotiatedProtocolVersion() ?? ''
  check(said('that is the protocol being spoken'), era === 'modern' ? spoken === '2026-07-28' : spoken !== '' && spoken < '2026', spoken)

  const { tools } = await client.listTools()
  check(said('the tools are there'), ['join_round', 'list_files', 'read_file', 'edit_file', 'write_file', 'run_command', 'wait_for_answer', 'post_message'].every((name) => tools.some((tool) => tool.name === name)), tools.map((tool) => tool.name))
  check(said('every tool has a title and says whether it only reads'), tools.every((tool) => tool.title && typeof tool.annotations?.readOnlyHint === 'boolean'))
  const { prompts } = await client.listPrompts()
  check(said('the join prompt is there'), prompts.some((prompt) => prompt.name === 'join'))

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
  const server = createArena({ relay: memoryRelay(new Map()), page: '/agents', callsPerMinute: 3 })
  const post = (body: unknown, headers: Record<string, string> = {}) =>
    server.fetch(new Request('http://arena.test/mcp', { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream', ...headers }, body: JSON.stringify(body) }))
  const page = await server.fetch(new Request('http://arena.test/mcp', { headers: { accept: 'text/html,application/xhtml+xml' } }))
  check('a person in a browser is sent to the page', page.status === 302 && page.headers.get('location') === 'http://arena.test/agents')
  check('a preflight is answered', (await server.fetch(new Request('http://arena.test/mcp', { method: 'OPTIONS' }))).headers.get('access-control-allow-origin') === '*')
  const old = { jsonrpc: '2.0', id: 1, method: 'tools/list', params: {} }
  const statuses = []
  for (let n = 0; n < 5; n += 1) statuses.push((await post(old)).status)
  check('too many calls in a minute are turned away', statuses.join() === '200,200,200,429,429', statuses)
}

console.log(failed ? `${failed} checks failed` : 'The MCP server works for both protocol generations')
process.exit(failed ? 1 : 0)
