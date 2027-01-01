/**
 * What the server at /mcp and the round in the browser say to each other.
 *
 * The server keeps nothing. A tool call from somebody's own agent goes out as
 * a broadcast on a channel named by the round's code. The tab that has the
 * round open does the work on its own files, and the answer comes back the
 * same way. Both sides import this file, so they cannot drift apart.
 */

/** No I, L, O or U, so a code read aloud or typed by hand comes out right. */
const LETTERS = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'
/** Fifty bits. The code is all that stands between a stranger and the round, so it is not a short one. */
const LENGTH = 10

function draw(count: number): string {
  return [...crypto.getRandomValues(new Uint8Array(count))].map((byte) => LETTERS[byte % LETTERS.length]).join('')
}

export function newCode(): string {
  const letters = draw(LENGTH)
  return `${letters.slice(0, 5)}-${letters.slice(5)}`
}

/** The code in what somebody typed or pasted, or null. */
export function codeOf(text: string): string | null {
  const letters = text.toUpperCase().replace(/[\s-]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1')
  if (letters.length !== LENGTH || [...letters].some((letter) => !LETTERS.includes(letter))) return null
  return `${letters.slice(0, 5)}-${letters.slice(5)}`
}

export const channelOf = (code: string) => `agent:${code}`

/** Short, because the agent has to hand it back to ask for a late answer. */
export const newCallId = () => draw(8).toLowerCase()

/** Who is calling, as their client names itself. */
export interface Caller {
  name: string
  version?: string
}

/** One tool call on its way to the round. */
export interface Call {
  id: string
  tool: string
  args: Record<string, unknown>
  by: Caller
}

export interface Answer {
  id: string
  text: string
}

export const EVENT = {
  /** Server to tab. */
  call: 'call',
  /** Tab to server, at once, so a code with nobody behind it is told apart from a slow answer. */
  seen: 'seen',
  /** Tab to server, when the work is done or the candidate has decided. */
  answer: 'answer',
  /** Tab to tab: this round is open here now. The older one steps back. */
  here: 'here',
} as const

export const MAX_FILE_CHARS = 100_000
export const MAX_NAME_CHARS = 40
/** What an agent is called that never said its name. */
export const UNNAMED = 'Your agent'

/** A call as it came off the channel, or null when it is not one. Anybody with the code can send, so nothing is taken on trust. */
export function readCall(payload: unknown): Call | null {
  if (typeof payload !== 'object' || payload === null) return null
  const { id, tool, args, by } = payload as Record<string, unknown>
  if (typeof id !== 'string' || !/^[0-9a-z]{4,20}$/.test(id) || typeof tool !== 'string' || typeof args !== 'object' || args === null) return null
  const { name, version } = (typeof by === 'object' && by !== null ? by : {}) as Record<string, unknown>
  return {
    id,
    tool,
    args: args as Record<string, unknown>,
    by: {
      name: typeof name === 'string' && name.trim() ? name.trim().slice(0, MAX_NAME_CHARS) : UNNAMED,
      ...(typeof version === 'string' ? { version: version.slice(0, MAX_NAME_CHARS) } : {}),
    },
  }
}

export function readAnswer(payload: unknown): Answer | null {
  if (typeof payload !== 'object' || payload === null) return null
  const { id, text } = payload as Record<string, unknown>
  return typeof id === 'string' && typeof text === 'string' ? { id, text } : null
}
