/**
 * The coding agent in an AI-assisted round.
 *
 * The model only decides. Every tool it calls runs here in the browser
 * against the solver's live workspace: reads come from the editor's files,
 * writes wait for the solver to accept the diff, and commands go to the same
 * Python runtime as the terminal. The loop ends when the model answers
 * without asking for a tool, or after MAX_STEPS calls.
 */
import { ASSIST_LIMITS, completeAssist } from './assistant'
import type { AiSettings, AssistMessage, ToolCall } from './assistant'

export interface ProposedWrite {
  path: string
  /** Null when the file is new. */
  before: string | null
  after: string
  reason: string
}

/** What the agent can touch, supplied by the page that owns the files. */
export interface AgentHost {
  paths(): string[]
  read(path: string): string | undefined
  /** Shows the diff and resolves with whether the solver accepted it, and whether by auto-accept. */
  propose(change: ProposedWrite): Promise<boolean | 'auto'>
  run(command: string): Promise<{ output: string; code: number }>
}

const MAX_STEPS = 16
const TOOL_OUTPUT_CHARS = 12_000
/** Tool results from earlier turns are cut this short before they are sent again. */
const OLD_TOOL_OUTPUT_CHARS = 1_500
const STORE_PREFIX = 'oop-arena.ai-agent.v1:'

export const ALLOWED_COMMAND = /^(pytest|python)(\s|$)/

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

/** How a write ended, read back from its tool result. */
export function writeOutcome(result: string | undefined): 'pending' | 'accepted' | 'auto-accepted' | 'rejected' | 'unchanged' {
  if (result === undefined) return 'pending'
  if (result.startsWith('Applied without review')) return 'auto-accepted'
  if (result.startsWith('The candidate accepted')) return 'accepted'
  if (result.startsWith('No change')) return 'unchanged'
  return 'rejected'
}

async function runTool(call: ToolCall, host: AgentHost): Promise<string> {
  const { path, content, reason, command } = toolArgs(call)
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
      const accepted = await host.propose({ path, before, after: content, reason: reason ?? '' })
      if (accepted === 'auto') return `Applied without review (the candidate turned on auto-accept). ${path} now has the new content.`
      return accepted
        ? `The candidate accepted the change. ${path} now has the new content.`
        : `The candidate rejected the change to ${path}. The file is unchanged. Ask what they want instead of retrying.`
    }
    case 'run_command': {
      const line = (command ?? '').trim()
      if (!ALLOWED_COMMAND.test(line)) return 'Error: only pytest and python <file> can be run here.'
      const { output, code } = await host.run(line)
      return `exit code ${code}\n${clip(output, TOOL_OUTPUT_CHARS)}`
    }
    default:
      return `Error: there is no tool called ${call.function.name}.`
  }
}

/**
 * What is sent: old tool output cut short, then whole turns dropped from the
 * front until the history fits the server's limits.
 */
export function compact(history: AssistMessage[]): AssistMessage[] {
  const lastUser = history.map((message) => message.role).lastIndexOf('user')
  let messages = history.map((message, index) =>
    message.role === 'tool' && index < lastUser ? { ...message, content: clip(message.content, OLD_TOOL_OUTPUT_CHARS) } : message,
  )
  const size = (list: AssistMessage[]) =>
    list.reduce(
      (sum, message) => sum + message.content.length + (message.tool_calls ?? []).reduce((n, call) => n + call.function.arguments.length, 0),
      0,
    )
  while (messages.length > ASSIST_LIMITS.agentMessages || size(messages) > ASSIST_LIMITS.agentChars) {
    const nextTurn = messages.findIndex((message, index) => index > 0 && message.role === 'user')
    if (nextTurn <= 0) break
    messages = messages.slice(nextTurn)
  }
  return messages
}

/**
 * Runs the agent on the solver's newest message, the last entry of `history`.
 * `onUpdate` receives the whole history each time it grows. Resolves with the
 * final history and the model that answered.
 */
export async function runAgent({
  problem,
  readme,
  history,
  settings,
  host,
  onUpdate,
  signal,
}: {
  problem: string
  readme: string | undefined
  history: AssistMessage[]
  settings: AiSettings
  host: AgentHost
  onUpdate: (history: AssistMessage[]) => void
  signal: AbortSignal
}): Promise<{ history: AssistMessage[]; model: string }> {
  let messages = history
  let model = ''
  const push = (message: AssistMessage) => {
    messages = [...messages, message]
    onUpdate(messages)
  }

  for (let step = 0; step < MAX_STEPS; step += 1) {
    const started = Date.now()
    const answer = await completeAssist(
      {
        kind: 'agent',
        problem,
        files: readme === undefined ? {} : { 'README.md': readme },
        paths: host.paths().sort().slice(0, ASSIST_LIMITS.paths),
        messages: compact(messages),
      },
      settings,
      signal,
    )
    model = answer.model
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
      const result = await runTool(call, host)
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
  push({ role: 'assistant', content: `*(Stopped after ${MAX_STEPS} steps. Tell the agent how to continue.)*` })
  return { history: messages, model }
}

/**
 * Gives every tool call a result. Stop can land between a call and its
 * result, and the API refuses a history with a call left unanswered.
 */
export function settle(history: AssistMessage[]): AssistMessage[] {
  const settled: AssistMessage[] = []
  history.forEach((message, index) => {
    settled.push(message)
    if (message.role !== 'assistant' || !message.tool_calls?.length) return
    const answered = new Set<string>()
    for (let next = index + 1; next < history.length && history[next].role === 'tool'; next += 1) {
      answered.add(history[next].tool_call_id ?? '')
    }
    for (const call of message.tool_calls) {
      if (!answered.has(call.id)) settled.push({ role: 'tool', tool_call_id: call.id, content: 'Stopped by the candidate before this ran.' })
    }
  })
  return settled
}

function isMessage(entry: unknown): entry is AssistMessage {
  if (typeof entry !== 'object' || entry === null) return false
  const { role, content } = entry as Record<string, unknown>
  return (role === 'user' || role === 'assistant' || role === 'tool') && typeof content === 'string'
}

export function loadAgentChat(slug: string): AssistMessage[] {
  try {
    const raw = localStorage.getItem(STORE_PREFIX + slug)
    const parsed = raw ? (JSON.parse(raw) as unknown) : []
    return Array.isArray(parsed) ? settle(parsed.filter(isMessage)) : []
  } catch {
    return []
  }
}

export function saveAgentChat(slug: string, messages: AssistMessage[]): void {
  try {
    if (messages.length === 0) {
      localStorage.removeItem(STORE_PREFIX + slug)
      return
    }
    // Start at a turn so a reload never resumes on an orphaned tool result.
    let kept = messages.slice(-ASSIST_LIMITS.agentMessages)
    const firstUser = kept.findIndex((message) => message.role === 'user')
    kept = firstUser > 0 ? kept.slice(firstUser) : kept
    localStorage.setItem(STORE_PREFIX + slug, JSON.stringify(compact(kept)))
  } catch {
    /* Full or blocked. The run still works, it just will not survive a reload. */
  }
}
