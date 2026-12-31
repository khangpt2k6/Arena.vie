/**
 * Arena.vie as an MCP server: one address any agent can be given. It serves
 * the 2026-07-28 protocol and, through the same tools, the older ones that
 * start with a handshake.
 */
import { McpServer, createMcpHandler } from '@modelcontextprotocol/server'
import { SITE } from '../../src/card/wire'
import { limiter } from './limits'
import { addPracticeTools } from './practice'
import { addQueueTools } from './queue'
import type { Relay } from './relay'
import { addRoundTools } from './round'

const INSTRUCTIONS = [
  'Arena.vie is interview practice for software engineers. find_problems finds something to practise, and company_interview tells how a company interviews, with the sources.',
  'The merge queue is practice in reviewing what an AI agent wrote: daily_pull_request shows a pull request, the person merges it or sends it back, and only then is it of use to them to hear what was wrong with it.',
  'When somebody gives you a round code, call join_round with it and be their AI teammate in that round. The files of the round live in their browser: read and change them with these tools only, never on your own disk.',
  'Every edit waits for the candidate to accept or reject it, which is what they are there to practice.',
].join(' ')

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'POST, OPTIONS',
  'access-control-allow-headers': 'content-type, accept, authorization, mcp-protocol-version, mcp-method, mcp-name, mcp-session-id, last-event-id',
  'access-control-max-age': '86400',
}

/** Everybody who uses a chat app calls from that app's few addresses. */
const CALLS_PER_MINUTE = 600

export interface Options {
  relay: Relay
  /** Where a person who opens the address in a browser is sent. */
  page: string
  /** The page a pull request is shown on in apps that show cards. */
  card: string
  /** The owl, as a data: address. */
  icon?: string
  callsPerMinute?: number
}

export function createArena({ relay, page, card, icon, callsPerMinute = CALLS_PER_MINUTE }: Options): { fetch(request: Request): Promise<Response> } {
  const allow = limiter(callsPerMinute)
  const handler = createMcpHandler(
    () => {
      const server = new McpServer(
        {
          name: 'arena-vie',
          title: 'Arena.vie',
          version: '1.0.0',
          description: 'Interview practice for software engineers: judge what an AI wrote, or have your own agent join a round.',
          websiteUrl: SITE,
          ...(icon ? { icons: [{ src: icon, mimeType: 'image/png', sizes: ['96x96'] }] } : {}),
        },
        { instructions: INSTRUCTIONS, cacheHints: { 'tools/list': { ttlMs: 3_600_000, cacheScope: 'public' } } },
      )
      addRoundTools(server, relay)
      addQueueTools(server, card)
      addPracticeTools(server)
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
