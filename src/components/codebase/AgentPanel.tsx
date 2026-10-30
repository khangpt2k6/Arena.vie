import { useEffect, useRef, useState } from 'react'
import type { KeyboardEvent, ReactNode } from 'react'
import { loadAgentChat, runAgent, saveAgentChat, settle, toolArgs, writeOutcome } from '../../lib/ai/agent'
import type { AgentHost, ProposedWrite } from '../../lib/ai/agent'
import { ASSIST_LIMITS } from '../../lib/ai/assistant'
import type { AiSettings, AssistMessage, ToolCall } from '../../lib/ai/assistant'
import { lineDiff } from './diff'
import { Answer } from './AssistantPanel'
import { Chip, Composer, TimelineItem, UserPrompt, shortModel } from './assistantUi'
import type { Dot } from './assistantUi'

/** The page's side of the agent: its files and its runtime. Writes land only after Accept. */
export interface AgentWorkspace {
  paths(): string[]
  read(path: string): string | undefined
  write(path: string, content: string): void
  run(command: string): Promise<{ output: string; code: number }>
}

const STARTERS = [
  'Read the README and run the tests. What fails, and why?',
  'Fix the first failing test with the smallest change you can.',
  'Explain how the code for Stage 1 fits together before we change it.',
]

/** Lines shown of a tool's output before "+N lines". */
const PREVIEW_LINES = 4

function DiffLines({ before, after, max = 'max-h-72' }: { before: string; after: string; max?: string }) {
  const lines = lineDiff(before, after)
  const added = lines.filter((line) => line.startsWith('+ ')).length
  const removed = lines.filter((line) => line.startsWith('- ')).length
  return (
    <div className="overflow-hidden rounded-md border border-line">
      <div className="border-b border-line bg-surface-alt/60 px-2.5 py-1 font-mono text-[10.5px] text-muted">
        <span className="text-easy">+{added}</span> <span className="text-hard">-{removed}</span>
      </div>
      <pre className={`${max} overflow-auto px-2.5 py-1.5 font-mono text-[11.5px] leading-[1.5]`}>
        {lines.map((line, index) => (
          <div
            key={index}
            className={
              line.startsWith('+ ')
                ? 'bg-easy/10 text-easy'
                : line.startsWith('- ')
                  ? 'bg-hard/10 text-hard'
                  : line === '@@'
                    ? 'text-muted'
                    : 'text-ink-soft'
            }
          >
            {line || ' '}
          </div>
        ))}
      </pre>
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
      const label = { pending: 'waiting for you', accepted: 'accepted', 'auto-accepted': 'auto-accepted', rejected: 'rejected', unchanged: 'no change' }[outcome]
      return {
        dot: outcome === 'pending' ? 'ask' : outcome === 'rejected' ? 'fail' : 'ok',
        verb: 'Edit',
        target: `${path ?? '?'}  (${label})`,
        body: (
          <div className="mt-1 flex flex-col gap-1">
            {reason && <p className="text-[12px] text-muted">{reason}</p>}
            {outcome !== 'pending' && (diff ? <DiffLines {...diff} max="max-h-48" /> : content !== undefined && <InOut output={content} />)}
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

function seconds(ms: number): string {
  return ms < 60_000 ? `${Math.max(1, Math.round(ms / 1000))}s` : `${Math.floor(ms / 60_000)}m ${Math.round((ms % 60_000) / 1000)}s`
}

/** The edit permission prompt, the way a coding agent asks before touching a file. */
function Permission({ change, onDecide }: { change: ProposedWrite; onDecide: (choice: 'yes' | 'always' | 'no') => void }) {
  const options: { key: 'yes' | 'always' | 'no'; label: string }[] = [
    { key: 'yes', label: 'Yes' },
    { key: 'always', label: "Yes, and don't ask again this session" },
    { key: 'no', label: 'No, and tell the agent what to do instead' },
  ]
  return (
    <div className="animate-slide-in flex flex-col gap-2 rounded-lg border border-brand-ring bg-surface p-2.5 shadow-sm">
      <div className="text-[12.5px] text-ink">
        <span className="font-bold">{change.before === null ? 'Create' : 'Edit'}</span>{' '}
        <span className="font-mono text-[11.5px]">{change.path}</span>
        {change.reason && <p className="mt-0.5 text-[12px] text-muted">{change.reason}</p>}
      </div>
      <DiffLines before={change.before ?? ''} after={change.after} />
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

/**
 * The agent mode of the assistant, laid out like a coding agent's side panel:
 * each prompt in a card, then a timeline of what the agent thought, read, ran
 * and edited. Edits stop at a permission prompt unless the solver turns on
 * auto-accept, which the scorecard sees.
 */
export function AgentChat({
  slug,
  title,
  workspace,
  settings,
  blocked,
  model,
  onModel,
  onOpenSettings,
  clearSignal,
}: {
  slug: string
  title: string
  workspace: AgentWorkspace
  settings: AiSettings
  /** Why nothing can be sent with these settings, or null. */
  blocked: string | null
  /** The model that answered last, for the chip. */
  model: string
  onModel: (model: string) => void
  onOpenSettings: () => void
  /** Bumped by the panel's Clear button. */
  clearSignal: number
}) {
  const [messages, setMessages] = useState<AssistMessage[]>(() => loadAgentChat(slug))
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [startedAt, setStartedAt] = useState(0)
  const [, tick] = useState(0)
  const [error, setError] = useState('')
  const [autoAccept, setAutoAccept] = useState(false)
  const [pending, setPending] = useState<{ change: ProposedWrite; resolve: (accepted: boolean) => void } | null>(null)
  // Diffs of this visit's writes, by call id. Not saved: a reload shows the new content instead.
  const [diffs, setDiffs] = useState<Record<string, { before: string; after: string }>>({})
  const abort = useRef<AbortController | null>(null)
  const scroller = useRef<HTMLDivElement>(null)
  const field = useRef<HTMLTextAreaElement>(null)
  const pendingRef = useRef(pending)
  pendingRef.current = pending
  const autoRef = useRef(autoAccept)
  autoRef.current = autoAccept

  useEffect(() => saveAgentChat(slug, messages), [messages, slug])
  useEffect(
    () => () => {
      abort.current?.abort()
      pendingRef.current?.resolve(false)
    },
    [],
  )
  const seenClear = useRef(clearSignal)
  useEffect(() => {
    if (clearSignal === seenClear.current) return
    seenClear.current = clearSignal
    abort.current?.abort()
    setMessages([])
    setDiffs({})
    setError('')
  }, [clearSignal])
  useEffect(() => {
    const box = scroller.current
    if (box) box.scrollTop = box.scrollHeight
  }, [messages, pending, busy])
  useEffect(() => {
    if (!busy) return
    const timer = window.setInterval(() => tick((n) => n + 1), 1000)
    return () => window.clearInterval(timer)
  }, [busy])

  const send = async (text: string) => {
    const content = text.trim().slice(0, ASSIST_LIMITS.messageChars)
    if (!content || busy || blocked) return
    const history = [...settle(messages), { role: 'user' as const, content, at: Date.now() }]
    setMessages(history)
    setInput('')
    setError('')
    setBusy(true)
    setStartedAt(Date.now())
    const controller = new AbortController()
    abort.current = controller
    let latest = history
    let pendingCall = ''
    const host: AgentHost = {
      paths: () => workspace.paths(),
      read: (path) => workspace.read(path),
      run: (command) => workspace.run(command),
      propose: (change) => {
        const id = pendingCall
        const remember = () => setDiffs((current) => ({ ...current, [id]: { before: change.before ?? '', after: change.after } }))
        if (autoRef.current) {
          workspace.write(change.path, change.after)
          remember()
          return Promise.resolve('auto' as const)
        }
        return new Promise<boolean>((resolve) => {
          if (controller.signal.aborted) return resolve(false)
          setPending({
            change,
            resolve: (accepted) => {
              if (accepted) remember()
              resolve(accepted)
            },
          })
        })
      },
    }
    try {
      const done = await runAgent({
        problem: title,
        readme: workspace.read('README.md'),
        history,
        settings,
        host,
        signal: controller.signal,
        onUpdate: (next) => {
          latest = next
          const last = next[next.length - 1]
          if (last.role === 'assistant' && last.tool_calls?.length) pendingCall = last.tool_calls[0].id
          setMessages(next)
        },
      })
      if (done.model) onModel(done.model)
    } catch (caught) {
      if (controller.signal.aborted) setMessages([...settle(latest), { role: 'assistant', content: '*(stopped)*', at: Date.now() }])
      else {
        setMessages(settle(latest))
        setError(caught instanceof Error ? caught.message : String(caught))
      }
    } finally {
      pendingRef.current?.resolve(false)
      setPending(null)
      setBusy(false)
      abort.current = null
    }
  }

  const stop = () => {
    abort.current?.abort()
    pendingRef.current?.resolve(false)
    setPending(null)
  }

  const decide = (choice: 'yes' | 'always' | 'no') => {
    if (!pending) return
    if (choice !== 'no') workspace.write(pending.change.path, pending.change.after)
    if (choice === 'always') setAutoAccept(true)
    pending.resolve(choice !== 'no')
    setPending(null)
    if (choice === 'no') window.setTimeout(() => field.current?.focus(), 0)
  }

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape' && busy) {
      event.preventDefault()
      stop()
      return
    }
    // 1, 2, 3 answer the permission prompt, unless the solver is typing.
    if (pending && !(event.target instanceof HTMLTextAreaElement) && ['1', '2', '3'].includes(event.key)) {
      event.preventDefault()
      decide((['yes', 'always', 'no'] as const)[Number(event.key) - 1])
    }
  }

  const results = new Map(messages.filter((m) => m.role === 'tool').map((m) => [m.tool_call_id, m.content]))

  // The timeline, flattened: every agent item in a turn shares one rail.
  const rows: ReactNode[] = []
  messages.forEach((message, index) => {
    if (message.role === 'tool') return
    if (message.role === 'user') {
      rows.push(<UserPrompt key={`u${index}`} text={message.content} at={message.at} />)
      return
    }
    const nextUser = messages.findIndex((entry, at) => at > index && entry.role === 'user')
    const turnEnd = nextUser < 0 ? messages.length : nextUser
    const lastInTurn = !messages.slice(index + 1, turnEnd).some((entry) => entry.role === 'assistant') && !(busy && nextUser < 0)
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
      // The write waiting on the permission prompt is shown by the prompt itself.
      if (pending && call.function.name === 'write_file' && !results.has(call.id)) return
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

  const modelLabel = shortModel(model || (settings.mode === 'custom' ? settings.model : 'server model'))

  return (
    <div className="flex min-h-0 flex-1 flex-col" onKeyDown={onKeyDown}>
      <div ref={scroller} className="min-h-0 flex-1 overflow-y-auto px-3.5 py-3">
        {messages.length === 0 && !busy ? (
          <div className="flex flex-col gap-3">
            <p className="text-[12.5px] leading-[1.55] text-muted">
              The agent reads your files, runs the tests and proposes edits. Each edit waits for your yes unless you turn on auto-accept, and every step stays on the timeline. You own the code: be ready to explain each change.
            </p>
            <div className="flex flex-col gap-1.5">
              {STARTERS.map((starter) => (
                <button
                  key={starter}
                  type="button"
                  onClick={() => {
                    setInput(starter)
                    field.current?.focus()
                  }}
                  className="press rounded-lg border border-line px-3 py-2 text-left text-[12.5px] text-ink-soft hover:border-brand-ring hover:bg-brand-soft/40 hover:text-ink"
                >
                  {starter}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-2.5">
            {rows}
            {pending && (
              <TimelineItem dot="ask" last>
                <Permission change={pending.change} onDecide={decide} />
              </TimelineItem>
            )}
            {busy && !pending && (
              <TimelineItem dot="busy" last>
                <span className="text-[12px] text-muted">
                  <span className="mr-1 inline-block animate-spin text-brand">*</span>
                  Working... {seconds(Date.now() - startedAt)} <span className="text-muted/80">(esc to stop)</span>
                </span>
              </TimelineItem>
            )}
          </div>
        )}
        {error && (
          <p role="alert" className="mt-3 rounded-lg border border-hard/30 bg-hard/5 px-3 py-2 text-[12.5px] text-hard">
            {error}
          </p>
        )}
      </div>

      <div className="shrink-0 p-2.5 pt-1">
        {blocked ? (
          <button
            type="button"
            onClick={onOpenSettings}
            className="press w-full rounded-xl border border-dashed border-line px-3 py-2.5 text-left text-[12.5px] text-muted hover:text-ink"
          >
            {blocked}
          </button>
        ) : (
          <Composer
            value={input}
            onChange={setInput}
            onSubmit={() => void send(input)}
            onStop={stop}
            busy={busy}
            inputRef={field}
            placeholder={busy ? 'The agent is working...' : 'Give the agent a task (Enter to send)'}
            chips={
              <>
                <Chip
                  active={autoAccept}
                  onClick={() => setAutoAccept((value) => !value)}
                  title={autoAccept ? 'Edits apply without asking. The scorecard sees this.' : 'Every edit waits for your yes.'}
                >
                  <svg viewBox="0 0 16 16" className="h-3 w-3 shrink-0" fill="none" aria-hidden>
                    <path d="M9 1.5 3.5 9H8l-1 5.5L12.5 7H8l1-5.5Z" fill={autoAccept ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
                  </svg>
                  {autoAccept ? 'Auto-accept edits' : 'Ask before edits'}
                </Chip>
                <Chip onClick={onOpenSettings} title="Model and key settings">
                  <span className="truncate font-mono font-normal">{modelLabel}</span>
                </Chip>
              </>
            }
          />
        )}
      </div>
    </div>
  )
}
