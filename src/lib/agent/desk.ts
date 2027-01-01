/**
 * The round's side of somebody's own agent: takes its calls, does the work on
 * the round's files, and keeps every answer so a late one can be fetched.
 */
import { normalizePath } from '../../components/codebase/workspaceState'
import type { AssistMessage, ToolCall } from '../ai/assistant'
import { runTool } from '../ai/loop'
import type { AgentHost } from '../ai/loop'
import { MAX_FILE_CHARS } from './wire'
import type { Call } from './wire'

/** Answers kept for an agent that stopped waiting for one. */
const KEPT = 60
const MESSAGE_CHARS = 4000

export interface DeskHost extends AgentHost {
  /** What the problem is called. */
  title: string
  /** An agent asked to join, with the name its client gives itself. */
  joined(name: string): void
  /** The agent has something to say to the candidate. */
  said(text: string): void
}

/** All an agent needs to start, handed over when it joins. */
export function briefing(host: Pick<DeskHost, 'title' | 'paths' | 'read'>): string {
  return [
    `You joined "${host.title}", a practice interview round on Arena.vie, as the candidate's AI teammate.`,
    '',
    'How to work here:',
    '- The files live in the candidate\'s browser. Read and change them with these tools only, never on your own disk, and pass the round code every time.',
    '- write_file and edit_file show the candidate a diff and wait for their yes or no. They are graded on how well they judge your edits, so keep each edit small, say in `reason` what it does and why, and say so when you are unsure.',
    '- After a no, read what they said. If they gave no reason, ask before you try again.',
    '- run_command runs pytest, or python <file>.py, on the files as they stand. With pytest --calls you also see what the first failing test called, with arguments and results.',
    '- The candidate leads. Do the part they ask for, not the whole task at once. If they have not asked for anything yet, say you are in and ask where to start.',
    '',
    `Files:\n${host.paths().sort().join('\n')}`,
    '',
    `README.md:\n${host.read('README.md') ?? '(there is none)'}`,
  ].join('\n')
}

const textOf = (args: Record<string, unknown>, key: string) => (typeof args[key] === 'string' ? (args[key] as string) : undefined)

export class Desk {
  private readonly answers = new Map<string, Promise<string>>()
  /** One diff on screen at a time. The next is worked out from the files as the last one left them. */
  private writes: Promise<unknown> = Promise.resolve()
  /** One command at a time, the round has one Python. */
  private runs: Promise<unknown> = Promise.resolve()
  /** Nobody presses Stop here. The agent is stopped in its own window. */
  private readonly signal = new AbortController().signal

  constructor(
    private readonly host: DeskHost,
    private readonly onStep: (message: AssistMessage) => void,
  ) {}

  /** The answer to a call, when there is one. A call that arrives twice is done once. */
  take(call: Call): Promise<string> {
    const known = this.answers.get(call.id)
    if (known) return known
    const answer = this.work(call).catch((error: unknown) => `Error: ${error instanceof Error ? error.message : String(error)}`)
    this.answers.set(call.id, answer)
    if (this.answers.size > KEPT) this.answers.delete(this.answers.keys().next().value!)
    return answer
  }

  private work({ id, tool, args, by }: Call): Promise<string> {
    switch (tool) {
      case 'join_round':
        this.host.joined(by.name)
        return Promise.resolve(briefing(this.host))
      case 'post_message': {
        const text = textOf(args, 'text')?.trim().slice(0, MESSAGE_CHARS)
        if (!text) return Promise.resolve('Error: post_message needs a text.')
        this.host.said(text)
        this.onStep({ role: 'assistant', content: text, at: Date.now() })
        return Promise.resolve('The candidate can read it in the round.')
      }
      case 'wait_for_answer':
        return (
          this.answers.get(textOf(args, 'id') ?? '') ??
          Promise.resolve('Error: nothing is waiting under that id. The page was probably reloaded. Read the file again, and propose the edit again if it is not in.')
        )
      case 'write_file':
      case 'edit_file':
        return this.inTurn('writes', () => this.write(id, tool, args))
      case 'run_command':
        return this.inTurn('runs', () => this.step(id, tool, args))
      default:
        return this.step(id, tool, args)
    }
  }

  private inTurn(line: 'writes' | 'runs', work: () => Promise<string>): Promise<string> {
    const next = this[line].then(work, work)
    this[line] = next
    return next
  }

  /** Runs one of the shared tools and puts it on the timeline. */
  private async step(id: string, name: string, args: Record<string, unknown>): Promise<string> {
    const call: ToolCall = { id, type: 'function', function: { name, arguments: JSON.stringify(args) } }
    this.onStep({ role: 'assistant', content: '', at: Date.now(), tool_calls: [call] })
    const content = await runTool(call, this.host, this.signal).catch((error: unknown) => `Error: ${error instanceof Error ? error.message : String(error)}`)
    this.onStep({ role: 'tool', tool_call_id: id, content })
    return content
  }

  /** An edit of part of a file is a write of the whole of it, worked out when its turn comes. */
  private write(id: string, tool: string, args: Record<string, unknown>): Promise<string> {
    const reason = textOf(args, 'reason') ?? ''
    const path = textOf(args, 'path') ?? ''
    let content = textOf(args, 'content')
    if (tool === 'edit_file') {
      const old = textOf(args, 'old_text') ?? ''
      const now = this.host.read(normalizePath(path) ?? path)
      if (now === undefined) return Promise.resolve(`Error: there is no file ${path}. Call list_files to see what exists.`)
      const found = old ? now.split(old).length - 1 : 0
      if (found !== 1) return Promise.resolve(`Error: old_text is in ${path} ${found} times and has to be there exactly once. Read the file again, the candidate may have changed it.`)
      const fresh = textOf(args, 'new_text') ?? ''
      content = now.replace(old, () => fresh)
    }
    if (content !== undefined && content.length > MAX_FILE_CHARS) return Promise.resolve('Error: that file is too long for this round.')
    return this.step(id, 'write_file', { path, ...(content === undefined ? {} : { content }), reason })
  }
}
