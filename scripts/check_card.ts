/**
 * The merge queue's card, from the two sides it has to fit: its bridge
 * (src/card/host.ts) against the official library that hosts are built with,
 * and the page it is built into against what a chat's frame allows. How it
 * looks and plays is not in here.
 */
import { Client, StreamableHTTPClientTransport } from '@modelcontextprotocol/client'
import { AppBridge } from '@modelcontextprotocol/ext-apps/app-bridge'
import { bundleCard } from './card-bundle.mjs'
import { createArena } from '../server/mcp/server'
import { Host } from '../src/card/host'
import type { HostContext, ToolResult } from '../src/card/host'
import { contextOf, questionAbout } from '../src/card/story'
import { SITE, readDealt } from '../src/card/wire'
import { culpritLine } from '../src/lib/queue/call'
import { ALL_DIFFS } from '../src/problems/diffs/all'

let failed = 0
function check(what: string, ok: boolean, detail?: unknown): void {
  if (ok) return
  failed += 1
  console.error(`FAIL ${what}${detail === undefined ? '' : `\n     ${JSON.stringify(detail)?.slice(0, 600)}`}`)
}
const soon = () => new Promise((resolve) => setTimeout(resolve, 20))

// ------------------------------------------------------------ the bridge

type Hear = (event: { source: unknown; data: unknown }) => void

/** A frame and its chat in one process. Everything between them is copied, as it is between two windows. */
function frame() {
  const heard = new Set<Hear>()
  const transport = {
    onmessage: undefined as ((message: unknown) => void) | undefined,
    start: async () => {},
    close: async () => {},
    send: async (message: unknown) => void setTimeout(() => heard.forEach((hear) => hear({ source: parent, data: structuredClone(message) }))),
  }
  const parent = { postMessage: (message: unknown) => void setTimeout(() => transport.onmessage?.(structuredClone(message))) }
  const page = { style: { height: '' }, getBoundingClientRect: () => ({ height: 640.2 }) }
  Object.assign(globalThis, {
    window: { parent, innerWidth: 720, setTimeout, addEventListener: (_: string, hear: Hear) => heard.add(hear), removeEventListener: (_: string, hear: Hear) => heard.delete(hear) },
    document: { documentElement: page, body: page },
    requestAnimationFrame: (draw: () => void) => setTimeout(draw),
    cancelAnimationFrame: clearTimeout,
    ResizeObserver: class {
      constructor(private changed: () => void) {}
      observe() { this.changed() }
      disconnect() {}
    },
  })
  return { transport, heard, tell: (data: unknown, source: unknown = parent) => heard.forEach((hear) => hear({ source, data })) }
}

const arena = createArena({ relay: { ask: async () => ({ state: 'nobody' }) }, page: '/', card: '', callsPerMinute: 1000 })
const client = new Client({ name: 'a-chat', version: '1.0.0' })
await client.connect(new StreamableHTTPClientTransport(new URL('http://arena.test/mcp'), { fetch: (url, init) => arena.fetch(new Request(url, init)) }))

const { transport, heard, tell } = frame()
const log: Record<string, unknown[]> = { size: [], open: [], said: [], told: [], mode: [], context: [], result: [], cancelled: [] }
const chat = new AppBridge(
  client as never,
  { name: 'a-chat', version: '1.0.0' },
  { openLinks: {}, serverTools: {}, updateModelContext: { text: {} }, message: { text: {} } },
  { hostContext: { theme: 'dark', displayMode: 'inline', availableDisplayModes: ['inline', 'fullscreen'], containerDimensions: { width: 720, maxHeight: 900 } } },
)
let takesIt = true
chat.onsizechange = (size) => void log.size.push(size)
chat.onopenlink = async ({ url }) => (log.open.push(url), {})
chat.onmessage = async (message) => (log.said.push(message), takesIt ? {} : { isError: true })
chat.onupdatemodelcontext = async (update) => (log.told.push(update), {})
chat.onrequestdisplaymode = async ({ mode }) => (log.mode.push(mode), { mode: takesIt ? mode : 'inline' })
let ready = 0
chat.oninitialized = () => void (ready += 1)
await chat.connect(transport as never)

const card = new Host({
  onContext: (context: HostContext) => void log.context.push(context),
  onResult: (result: ToolResult) => void log.result.push(result),
  onCancelled: () => void log.cancelled.push(true),
})
await card.connect(2000)
await soon()
check('the two shake hands', ready === 1 && chat.getAppVersion()?.name === 'arena-vie-pull-request', chat.getAppVersion())
check('the chat learns that the card can go full screen', chat.getAppCapabilities()?.availableDisplayModes?.includes('fullscreen') === true, chat.getAppCapabilities())
check('the card learns what the chat looks like', card.context.theme === 'dark' && card.context.containerDimensions?.maxHeight === 900, card.context)
check('and what it may do there', Boolean(card.allowed.serverTools && card.allowed.openLinks && card.allowed.message && card.allowed.updateModelContext), card.allowed)
check('the chat hears how tall the card is', JSON.stringify(log.size) === JSON.stringify([{ width: 720, height: 641 }]), log.size)

const result = await client.callTool({ name: 'daily_pull_request', arguments: {} })
await chat.sendToolResult(result as never)
await soon()
check('a result gets there with the pull request in it', readDealt((log.result[0] as ToolResult)?._meta)?.puzzle.id === readDealt(result._meta)?.puzzle.id && log.result.length === 1, log.result)
chat.setHostContext({ ...card.context, theme: 'light' } as never)
await soon()
check('a change of theme gets there, and nothing is lost by it', card.context.theme === 'light' && card.context.containerDimensions?.maxHeight === 900, card.context)
await chat.sendToolCancelled({ reason: 'stopped' })
await soon()
check('so does a stop', log.cancelled.length === 1)

const next = await card.callTool('next_pull_request', { seen: [], rating: 1500 })
check('the card gets the next one by itself', readDealt(next._meta) !== null, next)
await card.tellModel('They merged it.')
check('it tells the model', JSON.stringify(log.told) === JSON.stringify([{ content: [{ type: 'text', text: 'They merged it.' }] }]), log.told)
check('it writes to the chat', (await card.say('How could I have caught that?')) && JSON.stringify(log.said[0]) === JSON.stringify({ role: 'user', content: [{ type: 'text', text: 'How could I have caught that?' }] }), log.said)
await card.open(`${SITE}/queue`)
check('it opens the site', log.open[0] === `${SITE}/queue`, log.open)
check('it goes full screen', (await card.show('fullscreen')) && card.context.displayMode === 'fullscreen')
takesIt = false
check('a chat that will not have it is heard', (await card.say('x')) === false && (await card.show('fullscreen')) === false && card.context.displayMode === 'inline')

check('it answers when asked whether it is there', await chat.teardownResource({}).then(() => true, () => false))
const before = log.result.length
tell({ jsonrpc: '2.0', method: 'ui/notifications/tool-result', params: {} }, {})
tell('hello')
tell(null)
tell({ jsonrpc: '2.0', id: 999, result: {} })
check('nobody but the chat is listened to', log.result.length === before)
card.close()
check('and nothing is listened to after the end', heard.size === 0)

// A page opened on its own has nobody to shake hands with.
{
  const lonely = frame()
  lonely.transport.onmessage = () => {}
  const alone = new Host({ onContext: () => {}, onResult: () => {}, onCancelled: () => {} })
  check('without a chat it gives up', await alone.connect(30).then(() => false, () => true))
  alone.close()
}

// ----------------------------------------------------------- what it says

for (const puzzle of ALL_DIFFS) {
  const at = culpritLine(puzzle)
  const past = [{ id: 'x', title: 'Another one', rating: 1200, score: 0 as const }]
  for (const made of [{ verdict: 'merge' as const, score: at ? (0 as const) : (1 as const), ms: 900 }, { verdict: 'reject' as const, line: at ?? 1, score: at ? (1 as const) : (0 as const), ms: 61_000 }]) {
    const told = contextOf(puzzle, made, past)
    const asked = questionAbout(puzzle, made)
    check(`${puzzle.id}: the model hears the call, the answer and why`, told.includes(puzzle.why) && told.includes(made.score ? 'That was right.' : 'That was the wrong call.') && told.includes('"Another one" wrong'), told)
    check(`${puzzle.id}: a question to the chat names the pull request`, asked.includes(puzzle.title) && asked.length < 1000 && !/undefined|``/.test(asked + told), asked)
  }
}

// -------------------------------------------------------------- the page

const html = await bundleCard()
const asks = [...new Set([...html.matchAll(/https?:\/\/[^\s"'`)<>\\]+/g)].map((match) => match[0]))]
const fromSite = asks.filter((url) => url.startsWith(`${SITE}/assets/`))
check('the page asks the site for its typeface and nothing else', fromSite.length === 1 && /\/unbounded-latin-[\w-]+\.woff2$/.test(fromSite[0]), fromSite)
check('it loads no script and no stylesheet', !/<script[^>]+src=|<link|@import/.test(html))
check('it runs no text as code, which the frame forbids', !/\beval\(|new Function\(/.test(html))
check('it has no React for developers in it', !/jsxDEV|react-dom\.development/.test(html))
check('it is no bigger than it has to be', html.length < 330_000, html.length)

console.log(failed ? `${failed} checks failed` : `The card fits the official host library, in one page of ${Math.round(html.length / 1000)} KB`)
process.exit(failed ? 1 : 0)
