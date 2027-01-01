/** What the app's window can ask of the computer. Everything else it does like any website. */

/** An agent the app knows how to start. */
export type AgentKey = 'claude' | 'codex'

export interface FoundAgent {
  key: AgentKey
  name: string
  version: string | null
}

/** One tool call of an agent, and the round it is for. */
export interface RoundCall {
  code: string
  call: unknown
}

export interface ArenaDesktop {
  version: string
  platform: string
  /** The agents that are installed on this computer. */
  agents(): Promise<FoundAgent[]>
  /** Starts one in a terminal of its own, on the round with this code. Resolves to the terminal's number. */
  start(agent: AgentKey, code: string, size: { cols: number; rows: number }): Promise<number>
  write(terminal: number, data: string): void
  resize(terminal: number, size: { cols: number; rows: number }): void
  stop(terminal: number): void
  onOutput(listener: (terminal: number, data: string) => void): () => void
  onExit(listener: (terminal: number, code: number) => void): () => void
  /** Calls of agents on this computer. They reach the round without leaving it. */
  onCall(listener: (call: RoundCall) => void): () => void
  seen(id: string): void
  answer(id: string, text: string): void
  /** Opens a sign in page in the browser. What it comes back with arrives through onLink. */
  openSignIn(url: string): void
  /** Links that open the app: `arena-vie://...`. One that started it is kept until somebody listens. */
  onLink(listener: (url: string) => void): () => void
}

export const CHANNEL = {
  agents: 'agents',
  start: 'start',
  write: 'write',
  resize: 'resize',
  stop: 'stop',
  output: 'output',
  exit: 'exit',
  call: 'call',
  seen: 'seen',
  answer: 'answer',
  signIn: 'sign-in',
  link: 'link',
  listening: 'listening',
} as const
