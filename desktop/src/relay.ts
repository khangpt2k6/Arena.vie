/**
 * The MCP server of the website, on this computer. An agent that the app
 * started calls it, and the call goes straight to the window with the round.
 */
import { randomBytes } from 'node:crypto'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import card from 'arena:card'
import { nodeHandler } from '../../scripts/node-handler.mjs'
import type { Relay } from '../../server/mcp/relay'
import { createArena } from '../../server/mcp/server'
import { UNNAMED } from '../../src/lib/agent/wire'
import type { RoundCall } from './bridge'

/** The window answers at once that it has the call, and a code nobody has open gets no answer. */
const UNSEEN_MS = 2_000

interface Waiting {
  seen(): void
  answered(text: string): void
}

export interface LocalArena {
  /** The address to give an agent. */
  url: string
  seen(id: string): void
  answer(id: string, text: string): void
  close(): void
}

/** `started` names the agent the app started, because an older one introduces itself once and not with each call. */
export async function localArena(send: (call: RoundCall) => void, started: () => string | null): Promise<LocalArena> {
  const waiting = new Map<string, Waiting>()
  const relay: Relay = {
    ask: (code, call, waitMs, signal) =>
      new Promise((resolve, reject) => {
        let seen = false
        const timers = [setTimeout(() => !seen && finish(() => resolve({ state: 'nobody' })), UNSEEN_MS), setTimeout(() => finish(() => resolve({ state: 'waiting' })), waitMs)]
        const finish = (how: () => void) => {
          timers.forEach(clearTimeout)
          waiting.delete(call.id)
          signal?.removeEventListener('abort', gone)
          how()
        }
        const gone = () => finish(() => reject(new Error('The agent hung up.')))
        if (signal?.aborted) return gone()
        signal?.addEventListener('abort', gone, { once: true })
        waiting.set(call.id, { seen: () => (seen = true), answered: (text) => finish(() => resolve({ state: 'answered', text })) })
        send({ code, call: call.by.name === UNNAMED ? { ...call, by: { ...call.by, name: started() ?? UNNAMED } } : call })
      }),
  }
  const arena = createArena({ relay, page: '/', card, callsPerMinute: 6_000 })
  const handle = nodeHandler(arena.fetch)
  // Any website can send a request to a port on this computer, and none of them knows this.
  const path = `/mcp/${randomBytes(18).toString('base64url')}`
  const server = createServer((request, response) => {
    const { port } = server.address() as AddressInfo
    if (request.url !== path || request.headers.host !== `127.0.0.1:${port}`) {
      response.writeHead(404).end()
      return
    }
    handle(request, response).catch(() => response.destroy())
  })
  await new Promise<void>((resolve, reject) => {
    server.once('error', reject)
    server.listen(0, '127.0.0.1', resolve)
  })
  return {
    url: `http://127.0.0.1:${(server.address() as AddressInfo).port}${path}`,
    seen: (id) => waiting.get(id)?.seen(),
    answer: (id, text) => waiting.get(id)?.answered(text),
    close: () => void server.close(),
  }
}
