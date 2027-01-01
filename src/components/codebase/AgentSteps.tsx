import { useState } from 'react'
import type { KeyboardEvent, ReactNode } from 'react'
import { toolArgs, writeOutcome } from '../../lib/ai/agent'
import type { ProposedWrite } from '../../lib/ai/agent'
import type { AssistMessage, ToolCall } from '../../lib/ai/assistant'
import { DiffCount, DiffView } from '../diff/DiffView'
import { ClashNote, landing } from './OfferPane'
import type { Decision } from './OfferPane'
import { Answer } from './AssistantPanel'
import { TimelineItem, UserPrompt } from './assistantUi'
import type { Dot } from './assistantUi'

/** What an agent does in a round, step by step, and the prompt its edits wait at. Every kind of agent is shown with these. */

/** Lines shown of a tool's output before "+N lines". */
const PREVIEW_LINES = 4

function DiffLines({ path, before, after, max = 'max-h-72' }: { path: string; before: string; after: string; max?: string }) {
  return (
    <div className="overflow-hidden rounded-md border border-line">
      <div className="border-b border-line bg-surface-alt/60 px-2.5 py-0.5">
        <DiffCount before={before} after={after} />
      </div>
      <div className={`${max} overflow-auto`}>
        <DiffView path={path} before={before} after={after} numbers={false} className="text-[11.5px]!" />
      </div>
    </div>
  )
}

/** The IN / OUT box under a step, its output cut to a few lines until clicked. */
function InOut({ input, output }: { input?: string; output?: string }) {
  const [open, setOpen] = useState(false)
  const lines = (output ?? '').replace(/\s+$/, '').split('\n')
  const hidden = lines.length - PREVIEW_LINES
  const shown = open || hidden <= 0 ? lines : lines.slice(0, PREVIEW_LINES)
  return (
    <div className="mt-1 overflow-hidden rounded-md border border-line font-mono text-[11px] leading-[1.5]">
      {input !== undefined && (
        <div className="flex gap-3 border-b border-line px-2.5 py-1">
          <span className="w-7 shrink-0 text-[10px] font-bold text-muted">IN</span>
          <span className="min-w-0 break-all text-ink">{input}</span>
        </div>
      )}
      {output !== undefined && (
        <button type="button" onClick={() => setOpen((value) => !value)} className="flex w-full gap-3 px-2.5 py-1 text-left hover:bg-surface-alt/50">
          <span className="w-7 shrink-0 text-[10px] font-bold text-muted">OUT</span>
          <span className="min-w-0 flex-1 whitespace-pre-wrap break-all text-ink-soft">
            {shown.join('\n')}
            {!open && hidden > 0 && <span className="block text-muted">... +{hidden} lines (click to expand)</span>}
          </span>
        </button>
      )}
    </div>
  )
}

interface StepView {
  dot: Dot
  verb: string
  target: string
  body: ReactNode
}

function stepView(call: ToolCall, result: string | undefined, diff: { before: string; after: string } | undefined): StepView {
  const { path, command, reason, content } = toolArgs(call)
  const running = result === undefined
  const failed = result?.startsWith('Error:') ?? false
  switch (call.function.name) {
    case 'list_files':
      return {
        dot: running ? 'busy' : failed ? 'fail' : 'ok',
        verb: 'List',
        target: 'files',
        body: result !== undefined && <InOut output={`${result.split('\n').length} files`} />,
      }
    case 'read_file':
      return {
        dot: running ? 'busy' : failed ? 'fail' : 'ok',
        verb: 'Read',
        target: path ?? '?',
        body: result !== undefined && <InOut output={failed ? result : `Read ${result.split('\n').length} lines`} />,
      }
    case 'run_command': {
      const code = /^exit code (\d+)/.exec(result ?? '')?.[1]
      const output = result?.replace(/^exit code \d+\n?/, '')
      return {
        dot: running ? 'busy' : code === '0' ? 'ok' : 'fail',
        verb: 'Run',
        target: command ?? '?',
        body: <InOut input={command} output={running ? undefined : `${output || '(no output)'}${code && code !== '0' ? `\nexit code ${code}` : ''}`} />,
      }
    }
    default: {
      const outcome = writeOutcome(result)
      const label = {
        pending: 'waiting for you',
        accepted: 'accepted',
        'auto-accepted': 'auto-accepted',
        rejected: 'rejected',
        unchanged: 'no change',
        failed: 'did not work',
        stopped: 'not answered',
      }[outcome]
      return {
        dot: outcome === 'pending' ? 'ask' : outcome === 'rejected' || outcome === 'failed' ? 'fail' : outcome === 'stopped' ? 'text' : 'ok',
        verb: 'Edit',
        target: `${path ?? '?'}  (${label})`,
        body: (
          <div className="mt-1 flex flex-col gap-1">
            {reason && <p className="text-[12px] text-muted">{reason}</p>}
            {outcome !== 'pending' && (diff ? <DiffLines path={path ?? ''} {...diff} max="max-h-48" /> : content !== undefined && <InOut output={content} />)}
          </div>
        ),
      }
    }
  }
}

function Step({ call, result, diff, last }: { call: ToolCall; result: string | undefined; diff?: { before: string; after: string }; last: boolean }) {
  const view = stepView(call, result, diff)
  return (
    <TimelineItem dot={view.dot} last={last}>
      <div className="flex min-w-0 items-baseline gap-1.5 text-[12.5px]">
        <span className="font-bold text-ink">{view.verb}</span>
        <span className="min-w-0 truncate font-mono text-[11.5px] text-ink-soft" title={view.target}>
          {view.target}
        </span>
      </div>
      {view.body}
    </TimelineItem>
  )
}

export function seconds(ms: number): string {
  return ms < 60_000 ? `${Math.max(1, Math.round(ms / 1000))}s` : `${Math.floor(ms / 60_000)}m ${Math.round((ms % 60_000) / 1000)}s`
}

/** The edit permission prompt, the way a coding agent asks before touching a file. */
export function Permission({
  change,
  now,
  name,
  onDecide,
  onShow,
}: {
  change: ProposedWrite
  /** The file as it stands, which the candidate may have edited since. */
  now: string | undefined
  /** What the agent is called in the middle of a sentence. */
  name: string
  onDecide: (choice: Decision) => void
  /** Brings up the full size diff in the editor. Without it the diff is shown here. */
  onShow?: () => void
}) {
  const options: { key: Decision; label: string }[] = [
    { key: 'yes', label: 'Yes' },
    { key: 'always', label: "Yes, and don't ask again this session" },
    { key: 'no', label: `No, and tell ${name} what to do instead` },
  ]
  const { before, after, clash } = landing(change, now)
  return (
    <div className="animate-slide-in flex flex-col gap-2 rounded-lg border border-brand-ring bg-surface p-2.5 shadow-sm">
      <div className="text-[12.5px] text-ink">
        <span className="font-bold">{change.before === null ? 'Create' : 'Edit'}</span>{' '}
        <span className="font-mono text-[11.5px]">{change.path}</span>
        {change.reason && <p className="mt-0.5 text-[12px] text-muted">{change.reason}</p>}
      </div>
      {onShow ? (
        <button type="button" onClick={onShow} className="press flex items-center gap-2 rounded-md border border-line px-2.5 py-1.5 text-left text-[12px] font-semibold text-brand-dark hover:bg-surface-alt">
          <span className="flex-1">Read the diff</span>
          <DiffCount before={before} after={after} />
        </button>
      ) : (
        <>
          <DiffLines path={change.path} before={before} after={after} />
          {clash && <ClashNote />}
        </>
      )}
      <p className="text-[12.5px] font-semibold text-ink">Do you want to make this edit?</p>
      <div className="flex flex-col gap-1">
        {options.map((option, index) => (
          <button
            key={option.key}
            type="button"
            onClick={() => onDecide(option.key)}
            className={`press flex items-center gap-2 rounded-md px-2 py-1.5 text-left text-[12.5px] ring-1 ring-inset ${index === 0 ? 'bg-brand-soft text-ink ring-brand-ring' : 'text-ink-soft ring-line hover:bg-surface-alt hover:text-ink'}`}
          >
            <span className="font-mono text-[11px] text-muted">{index + 1}</span>
            {option.label}
          </button>
        ))}
      </div>
    </div>
  )
}

/** 1, 2, 3 answer the permission prompt, unless the solver is typing. */
export function answerByKey(event: KeyboardEvent<HTMLElement>, decide: (choice: Decision) => void): void {
  if (event.target instanceof HTMLTextAreaElement || !['1', '2', '3'].includes(event.key)) return
  event.preventDefault()
  decide((['yes', 'always', 'no'] as const)[Number(event.key) - 1])
}

/** Several files read one after the other, with nothing said in between. One row says it. */
function Reads({ paths, busy, last }: { paths: string[]; busy: boolean; last: boolean }) {
  return (
    <TimelineItem dot={busy ? 'busy' : 'ok'} last={last}>
      <span className="text-[12.5px] font-bold text-ink">Read {paths.length} files</span>
      <p className="mt-0.5 font-mono text-[11px] leading-[1.6] break-words text-ink-soft">{paths.join('  ')}</p>
    </TimelineItem>
  )
}

/** The files read one after the other from this message on, with nothing said in between, and the last message of that run. */
function readsFrom(messages: AssistMessage[], index: number, results: Map<string | undefined, string>): { paths: string[]; end: number } {
  const paths: string[] = []
  let end = index
  for (let at = index; at < messages.length; at += 1) {
    const { role, content, ms = 0, tool_calls: calls = [] } = messages[at]
    if (role === 'tool') continue
    const path = calls.length === 1 && calls[0].function.name === 'read_file' ? toolArgs(calls[0]).path : undefined
    if (role !== 'assistant' || !path || content || ms >= 1000 || results.get(calls[0].id)?.startsWith('Error:')) break
    paths.push(path)
    end = at
  }
  return { paths, end }
}

/** The timeline as rows. Every item in a turn shares one rail. */
export function agentRows({
  messages,
  busy,
  pending,
  diffs,
}: {
  messages: AssistMessage[]
  /** Whether more is coming, so the last row keeps its rail. */
  busy: boolean
  /** The write on screen. The prompt shows it, so the timeline leaves it out. */
  pending: ProposedWrite | null
  diffs: Record<string, { before: string; after: string }>
}): ReactNode[] {
  const results = new Map(messages.filter((message) => message.role === 'tool').map((message) => [message.tool_call_id, message.content]))
  const rows: ReactNode[] = []
  let folded = -1
  messages.forEach((message, index) => {
    if (message.role === 'tool' || index <= folded) return
    if (message.role === 'user') {
      rows.push(<UserPrompt key={`u${index}`} text={message.content} at={message.at} />)
      return
    }
    const nextUser = messages.findIndex((entry, at) => at > index && entry.role === 'user')
    const turnEnd = nextUser < 0 ? messages.length : nextUser
    const isLast = (at: number) => !messages.slice(at + 1, turnEnd).some((entry) => entry.role === 'assistant') && !(busy && nextUser < 0)
    const lastInTurn = isLast(index)
    const reads = readsFrom(messages, index, results)
    if (reads.paths.length > 2) {
      folded = reads.end
      const open = messages[reads.end].tool_calls?.some((call) => !results.has(call.id)) ?? false
      rows.push(<Reads key={`r${index}`} paths={reads.paths} busy={open} last={isLast(reads.end) && !pending} />)
      return
    }
    if (message.ms && message.ms >= 1000) {
      rows.push(
        <TimelineItem key={`t${index}`} dot="text">
          <span className="text-[12px] text-muted">Thought for {seconds(message.ms)}</span>
        </TimelineItem>,
      )
    }
    if (message.content) {
      rows.push(
        <TimelineItem key={`a${index}`} dot="text" last={lastInTurn && !message.tool_calls?.length}>
          <Answer text={message.content} />
        </TimelineItem>,
      )
    }
    message.tool_calls?.forEach((call, callIndex) => {
      if (pending?.id === call.id) return
      rows.push(
        <Step
          key={call.id}
          call={call}
          result={results.get(call.id)}
          diff={diffs[call.id]}
          last={lastInTurn && callIndex === (message.tool_calls?.length ?? 0) - 1 && !pending}
        />,
      )
    })
  })
  return rows
}
