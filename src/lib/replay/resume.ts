/**
 * Takes a round up again from the middle: the files as they stood before a
 * moment, and the conversation that led there. Rook reads its place back out
 * of the conversation, so it offers the same diff it offered then.
 */
import { encodeDraft } from '../../components/codebase/workspaceState'
import { saveAgentChat } from '../ai/agent'
import { saveChat } from '../ai/assistant'
import type { AssistMessage, ToolCall } from '../ai/assistant'
import { saveDraft } from '../storage'
import { closeRound, openRound } from './store'
import type { Moment, Timeline } from './timeline'
import type { Files, Replay } from './types'

export function chatUpTo(replay: Replay, timeline: Timeline, moment: Moment): AssistMessage[] {
  const offers = new Map(timeline.moments.flatMap((entry) => (entry.kind === 'call' ? [[entry.id, entry] as const] : [])))
  // The diff in question goes too, with what was said above it. Both are about to be made again.
  const shown = moment.kind === 'call' ? replay.events.findIndex((event) => event.k === 'diff' && event.id === moment.id) : -1
  const until = shown < 0 ? moment.at : replay.events[shown - 1]?.k === 'say' ? shown - 1 : shown
  const chat: AssistMessage[] = []
  const at = (t: number) => replay.startedAt + t
  const used = (t: number, name: string, args: Record<string, string>, id: string, result: string) => {
    const call = { id, type: 'function', function: { name, arguments: JSON.stringify(args) } } as ToolCall
    chat.push({ role: 'assistant', content: '', at: at(t), tool_calls: [call] }, { role: 'tool', tool_call_id: id, content: result })
  }
  replay.events.slice(0, until).forEach((event, index) => {
    if (event.k === 'ask' && event.to === 'agent') chat.push({ role: 'user', content: event.text, at: at(event.t) })
    else if (event.k === 'say') chat.push({ role: 'assistant', content: event.text, at: at(event.t) })
    else if (event.k === 'run' && event.by === 'agent') {
      const counts = event.failed === undefined ? '' : `\n${event.failed} failed, ${event.passed ?? 0} passed`
      used(event.t, 'run_command', { command: event.cmd }, `past-${index}`, `exit code ${event.code}${counts}`)
    } else if (event.k === 'call') {
      const offer = offers.get(event.id)
      if (!offer) return
      const result = event.yes
        ? `The candidate accepted the change. ${offer.path} now has the new content.`
        : `The candidate rejected the change to ${offer.path}. The file is unchanged. Ask what they want instead of retrying.`
      used(event.t, 'write_file', { path: offer.path, content: offer.offered, reason: offer.why }, event.id, result)
    }
  })
  // A conversation starts with somebody asking.
  const first = chat.findIndex((entry) => entry.role === 'user')
  return first < 0 ? [] : chat.slice(first)
}

/**
 * Puts a round back to just before a moment and leaves it open to be played.
 * It replaces the code and the conversation kept for the problem. The round it
 * came from stays recorded.
 */
export async function takeUpFrom(replay: Replay, timeline: Timeline, moment: Moment, starter: Files): Promise<void> {
  const open = await openRound(replay.slug)
  if (open) await closeRound(open.id)
  saveDraft(replay.slug, 'python', encodeDraft(starter, moment.before))
  saveChat(replay.slug, [])
  saveAgentChat(replay.slug, chatUpTo(replay, timeline, moment))
}
