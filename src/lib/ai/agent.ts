/**
 * The live coding agent in an AI-assisted round: a model decides, and the
 * shared loop in loop.ts carries it out against the solver's workspace.
 */
import { ASSIST_LIMITS, completeAssist } from './assistant'
import type { AiSettings, AssistMessage } from './assistant'
import { agentLoop, clip } from './loop'
import type { AgentHost } from './loop'

export { ALLOWED_COMMAND, clip, toolArgs, writeOutcome } from './loop'
export type { AgentHost, ProposedWrite } from './loop'

/** Tool results from earlier turns are cut this short before they are sent again. */
const OLD_TOOL_OUTPUT_CHARS = 1_500
const STORE_PREFIX = 'oop-arena.ai-agent.v1:'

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
 * Runs the live agent on the solver's newest message, the last entry of
 * `history`. `onUpdate` receives the whole history each time it grows.
 * Resolves with the final history and the model that answered.
 */
export function runAgent({
  problem,
  readme,
  settings,
  host,
  ...rest
}: {
  problem: string
  readme: string | undefined
  history: AssistMessage[]
  settings: AiSettings
  host: AgentHost
  onUpdate: (history: AssistMessage[]) => void
  signal: AbortSignal
}): Promise<{ history: AssistMessage[]; model: string }> {
  return agentLoop({
    ...rest,
    host,
    think: (messages, signal) =>
      completeAssist(
        {
          kind: 'agent',
          problem,
          files: readme === undefined ? {} : { 'README.md': readme },
          paths: host.paths().sort().slice(0, ASSIST_LIMITS.paths),
          messages: compact(messages),
        },
        settings,
        signal,
      ),
  })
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

/** The candidate's own agent keeps its timeline apart: what it did is no conversation another agent could go on with. */
export const ownChat = (slug: string) => `${slug}:own`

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
