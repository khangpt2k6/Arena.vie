/**
 * Arena.vie as an MCP server: one address any agent can be given. It serves
 * the 2026-07-28 protocol and, through the same tools, the older ones that
 * start with a handshake.
 */
import { McpServer, createMcpHandler } from '@modelcontextprotocol/server'
import { limiter } from './limits'
import type { Relay } from './relay'
import { addRoundTools } from './round'

const INSTRUCTIONS = [
  'Arena.vie is interview practice for software engineers.',
  'When somebody gives you a round code, call join_round with it and be their AI teammate in that round. The files of the round live in their browser: read and change them with these tools only, never on your own disk.',
  'Every edit waits for the candidate to accept or reject it, which is what they are there to practice.',
].join(' ')

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'POST, OPTIONS',
  'access-control-allow-headers': 'content-type, accept, authorization, mcp-protocol-version, mcp-method, mcp-name, mcp-session-id, last-event-id',
  'access-control-max-age': '86400',
}

export interface Options {
  relay: Relay
  /** Where a person who opens the address in a browser is sent. */
  page: string
  callsPerMinute?: number
}

export function createArena({ relay, page, callsPerMinute = 240 }: Options): { fetch(request: Request): Promise<Response> } {
  const allow = limiter(callsPerMinute)
  const handler = createMcpHandler(
    () => {
      const server = new McpServer(
        { name: 'arena-vie', title: 'Arena.vie', version: '1.0.0', websiteUrl: 'https://arenaofoop.vercel.app' },
        { instructions: INSTRUCTIONS, cacheHints: { 'tools/list': { ttlMs: 3_600_000, cacheScope: 'public' } } },
      )
      addRoundTools(server, relay)
      return server
    },
    { maxRequestBodySize: 512 * 1024, onerror: (error) => console.warn('mcp', error.message) },
  )
  return {
    async fetch(request) {
      if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS })
      if (request.method === 'GET' && request.headers.get('accept')?.includes('text/html')) return Response.redirect(new URL(page, request.url), 302)
      // Nothing here goes by a cookie or a sign in, so a page on another site calling it can do no more than its visitor could.
      const wait = allow(request.headers.get('x-real-ip') ?? 'local')
      const response =
        wait > 0
          ? Response.json({ jsonrpc: '2.0', id: null, error: { code: -32000, message: `Too many calls. Try again in ${wait} seconds.` } }, { status: 429, headers: { 'retry-after': String(wait) } })
          : await handler.fetch(request)
      const headers = new Headers(response.headers)
      for (const [name, value] of Object.entries(CORS)) headers.set(name, value)
      return new Response(response.body, { status: response.status, headers })
    },
  }
}
