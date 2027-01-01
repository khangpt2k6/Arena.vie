/**
 * The tool loop both agents share.
 *
 * Something decides the next move, a live model or Rook's script. Every tool
 * it calls runs here in the browser against the candidate's own files: reads
 * come from the editor, writes wait for the candidate to accept the diff, and
 * commands go to the same Python runtime as the terminal.
 */
import { normalizePath } from '../../components/codebase/workspaceState'
import type { AssistMessage, ToolCall } from './assistant'

export interface ProposedWrite {
  /** The tool call behind it, so the page can match the answer to the diff. */
  id: string
  path: string
  /** Null when the file is new. */
  before: string | null
  after: string
  reason: string
}

/** The solver's answer to a diff: yes, no, yes by auto-accept, or no with a word on why. */
export type Answered = boolean | 'auto' | { no: string }

/** What the agent can touch, supplied by the page that owns the files. */
export interface AgentHost {
  paths(): string[]
  read(path: string): string | undefined
  /** Shows the diff and resolves with what the solver made of it. */
  propose(change: ProposedWrite): Promise<Answered>
  /** `over` holds files to run with instead of the solver's own, for an agent that tries something first. */
  run(command: string, over?: Record<string, string>): Promise<{ output: string; code: number }>
}

/** Picks the next move. No tool call means the turn is over. */
export type Think = (
  history: AssistMessage[],
  signal: AbortSignal,
) => Promise<{ content: string; toolCalls: ToolCall[]; model?: string }>

/** One tap answers for after a no. Typing the reason is better, and stays possible. */
export const AFTER_A_NO = [
  { label: 'It has a bug', prompt: 'There is a bug in that edit. Find it and try again.' },
  { label: 'Not what I asked', prompt: 'That is not what I asked for. Try again.' },
  { label: 'Too much', prompt: 'Too much. Make the smallest change that does it.' },
]

const MAX_STEPS = 16
const TOOL_OUTPUT_CHARS = 12_000

/** A test run or one of the project's own scripts. Nothing passed on the command line is run as code. */
export const ALLOWED_COMMAND = /^(pytest|python3? -m pytest|python3? [\w./-]+\.py)(\s|$)/

/** Head and tail of a long text. A test run's summary is at the end, so keep both. */
export function clip(text: string, max: number): string {
  if (text.length <= max) return text
  const head = Math.floor(max * 0.35)
  const tail = max - head
  return `${text.slice(0, head)}\n... (${text.length - max} characters cut) ...\n${text.slice(-tail)}`
}

function parseArgs(call: ToolCall): Record<string, unknown> {
  try {
    const parsed = JSON.parse(call.function.arguments || '{}') as unknown
    return typeof parsed === 'object' && parsed !== null ? (parsed as Record<string, unknown>) : {}
  } catch {
    return {}
  }
}

export function toolArgs(call: ToolCall): { path?: string; content?: string; reason?: string; command?: string } {
  const args = parseArgs(call)
  const text = (key: string) => (typeof args[key] === 'string' ? (args[key] as string) : undefined)
  return { path: text('path'), content: text('content'), reason: text('reason'), command: text('command') }
}

export type WriteOutcome = 'pending' | 'accepted' | 'auto-accepted' | 'rejected' | 'unchanged' | 'failed' | 'stopped'

/**
 * How a write ended, read back from its tool result. A diff still on screen
 * when the candidate pressed Stop, or left the page, was never answered, so it
 * is "stopped" and not a rejection.
 */
export function writeOutcome(result: string | undefined): WriteOutcome {
  if (result === undefined) return 'pending'
  if (result.startsWith('Applied without review')) return 'auto-accepted'
  if (result.startsWith('The candidate accepted')) return 'accepted'
  if (result.startsWith('The candidate rejected')) return 'rejected'
  if (result.startsWith('No change')) return 'unchanged'
  return result.startsWith('Error:') ? 'failed' : 'stopped'
}

/** Settles with the work, or throws as soon as the candidate presses Stop. */
function unlessStopped<T>(work: Promise<T>, signal: AbortSignal): Promise<T> {
  return new Promise((resolve, reject) => {
    const stop = () => reject(new DOMException('Stopped', 'AbortError'))
    if (signal.aborted) return stop()
    signal.addEventListener('abort', stop, { once: true })
    work.then(resolve, reject).finally(() => signal.removeEventListener('abort', stop))
  })
}

/** Does one call and says how it went, in words every agent reads the same way. */
export async function runTool(call: ToolCall, host: AgentHost, signal: AbortSignal): Promise<string> {
  const { path: asked, content, reason, command } = toolArgs(call)
  const path = asked === undefined ? undefined : normalizePath(asked)
  if (path === null) return `Error: ${asked} is not a path inside the project.`
  switch (call.function.name) {
    case 'list_files':
      return host.paths().sort().join('\n') || '(no files)'
    case 'read_file': {
      if (!path) return 'Error: read_file needs a path.'
      const text = host.read(path)
      return text === undefined ? `Error: there is no file ${path}. Call list_files to see what exists.` : clip(text, TOOL_OUTPUT_CHARS) || '(empty file)'
    }
    case 'write_file': {
      if (!path || content === undefined) return 'Error: write_file needs a path and the whole content.'
      const before = host.read(path) ?? null
      if (before === content) return 'No change: the file already has exactly that content.'
      const answer = await host.propose({ id: call.id, path, before, after: content, reason: reason ?? '' })
      if (answer === 'auto') return `Applied without review (the candidate turned on auto-accept). ${path} now has the new content.`
      if (answer === true) return `The candidate accepted the change. ${path} now has the new content.`
      const why = answer ? answer.no.trim() : ''
      return `The candidate rejected the change to ${path}. The file is unchanged. ${why ? `They said: "${why}"` : 'Ask what they want instead of retrying.'}`
    }
    case 'run_command': {
      const line = (command ?? '').trim()
      if (!ALLOWED_COMMAND.test(line)) return 'Error: only pytest and python <file>.py can be run here.'
      const { output, code } = await unlessStopped(host.run(line), signal)
      return `exit code ${code}\n${clip(output, TOOL_OUTPUT_CHARS)}`
    }
    default:
      return `Error: there is no tool called ${call.function.name}.`
  }
}

/**
 * Runs the agent on the solver's newest message, the last entry of `history`.
 * `onUpdate` receives the whole history each time it grows. Resolves with the
 * final history and the model that answered.
 */
export async function agentLoop({
  history,
  host,
  think,
  onUpdate,
  signal,
  steps = MAX_STEPS,
}: {
  history: AssistMessage[]
  host: AgentHost
  think: Think
  onUpdate: (history: AssistMessage[]) => void
  signal: AbortSignal
  /** After this many the candidate has to say how to go on. */
  steps?: number
}): Promise<{ history: AssistMessage[]; model: string }> {
  let messages = history
  let model = ''
  const push = (message: AssistMessage) => {
    messages = [...messages, message]
    onUpdate(messages)
  }

  for (let step = 0; step < steps; step += 1) {
    const started = Date.now()
    const answer = await think(messages, signal)
    if (signal.aborted) throw new DOMException('Stopped', 'AbortError')
    model = answer.model ?? model
    // One call at a time was asked for. A model that sends more gets the first only.
    const calls = answer.toolCalls.slice(0, 1)
    push({
      role: 'assistant',
      content: answer.content,
      at: Date.now(),
      ms: Date.now() - started,
      ...(calls.length ? { tool_calls: calls } : {}),
    })
    if (calls.length === 0) return { history: messages, model }
    for (const call of calls) {
      const result = await runTool(call, host, signal)
      if (signal.aborted) throw new DOMException('Stopped', 'AbortError')
      push({ role: 'tool', tool_call_id: call.id, content: result })
      // A rejected edit hands control back. Models told to stop and ask still
      // retry the same change, so the loop ends here instead of trusting them.
      if (call.function.name === 'write_file' && writeOutcome(result) === 'rejected') {
        push({ role: 'assistant', content: '*Edit rejected. Tell the agent what to do instead.*', at: Date.now() })
        return { history: messages, model }
      }
    }
  }
  push({ role: 'assistant', content: `*(Stopped after ${steps} steps. Tell the agent how to continue.)*` })
  return { history: messages, model }
}
