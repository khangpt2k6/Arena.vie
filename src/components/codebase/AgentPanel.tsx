import { useEffect, useRef, useState } from 'react'
import type { KeyboardEvent, ReactNode } from 'react'
import { loadAgentChat, runAgent, saveAgentChat, settle, toolArgs, writeOutcome } from '../../lib/ai/agent'
import type { AgentHost, ProposedWrite } from '../../lib/ai/agent'
import { AFTER_A_NO, agentLoop } from '../../lib/ai/loop'
import { loadRook, rookThink, takeOf } from '../../lib/rook'
import type { Tape } from '../../lib/replay/useTape'
import { ASSIST_LIMITS, briefly, isOver } from '../../lib/ai/assistant'
import type { AiSettings, AssistMessage, ToolCall } from '../../lib/ai/assistant'
import { Rook } from '../Rook'
import { DiffCount, DiffView } from '../diff/DiffView'
import { ClashNote, landing } from './OfferPane'
import type { Decision, Offer } from './OfferPane'
import { Answer, modelLabel } from './AssistantPanel'
import { COLUMN, Chip, Composer, EmptyState, ICONS, Icon, Stuck, TimelineItem, UserPrompt } from './assistantUi'
import type { Dot, Starter, WayOut } from './assistantUi'

/** The page's side of the agent: its files and its runtime. Writes land only after Accept. */
export interface AgentWorkspace {
  paths(): string[]
  read(path: string): string | undefined
  /** The file as the round handed it out. */
  starter(path: string): string | undefined
  write(path: string, content: string): void
  run(command: string): Promise<{ output: string; code: number }>
}

const STARTERS: Starter[] = [
  { icon: ICONS.search, label: 'Why are the tests failing?', prompt: 'Read the README and run the tests. What fails, and why?' },
  { icon: ICONS.wrench, label: 'Fix the first failing test', prompt: 'Fix the first failing test with the smallest change you can.' },
  { icon: ICONS.book, label: 'Explain Stage 1 first', prompt: 'Explain how the code for Stage 1 fits together before we change it.' },
]

/** Rook finds its place by stage, so its starters name one. */
const ROOK_STARTERS: Starter[] = [
  { icon: ICONS.book, label: 'Explain Stage 1 first', prompt: 'Explain Stage 1 before we change anything.' },
  { icon: ICONS.wrench, label: 'Start on Stage 1', prompt: 'Do Stage 1.' },
  { icon: ICONS.search, label: 'What fails right now?', prompt: 'Run the tests. What fails, and why?' },
]

/** Files that decide what counts as right. Auto-edit never covers them. */
const ALWAYS_ASK = /^(tests\/|README\.md$)/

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

function seconds(ms: number): string {
  return ms < 60_000 ? `${Math.max(1, Math.round(ms / 1000))}s` : `${Math.floor(ms / 60_000)}m ${Math.round((ms % 60_000) / 1000)}s`
}

/** The edit permission prompt, the way a coding agent asks before touching a file. */
function Permission({
  change,
  now,
  rook,
  onDecide,
  onShow,
}: {
  change: ProposedWrite
  /** The file as it stands, which the candidate may have edited since. */
  now: string | undefined
  rook: boolean
  onDecide: (choice: Decision) => void
  /** Brings up the full size diff in the editor. Without it the diff is shown here. */
  onShow?: () => void
}) {
  const options: { key: Decision; label: string }[] = [
    { key: 'yes', label: 'Yes' },
    { key: 'always', label: "Yes, and don't ask again this session" },
    { key: 'no', label: `No, and tell ${rook ? 'Rook' : 'the agent'} what to do instead` },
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
  rook,
  tape,
  settings,
  blocked,
  waysOut,
  model,
  onModel,
  onOpenSettings,
  carryOn = false,
  onBusyChange,
  onOffer,
  onShowOffer,
  clearSignal,
}: {
  slug: string
  title: string
  workspace: AgentWorkspace
  /** Whether the scripted agent answers rather than a live model. */
  rook: boolean
  tape: Tape
  settings: AiSettings
  /** Why nothing can be sent with these settings, or null. */
  blocked: string | null
  /** What still works when the live model does not. */
  waysOut: WayOut[]
  /** The model that answered last, for the chip. */
  model: string
  onModel: (model: string) => void
  onOpenSettings: () => void
  /** Whether to pick the saved conversation up again as soon as the page opens. */
  carryOn?: boolean
  onBusyChange?: (busy: boolean) => void
  /** Told about each diff that needs an answer, and null once it has one. */
  onOffer?: (offer: Offer | null) => void
  /** Brings the full size diff to the front. Without it diffs are read in the panel. */
  onShowOffer?: () => void
  /** Bumped by the panel's Clear button. */
  clearSignal: number
}) {
  const [messages, setMessages] = useState<AssistMessage[]>(() => loadAgentChat(slug))
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [startedAt, setStartedAt] = useState(0)
  const [, tick] = useState(0)
  const [error, setError] = useState<unknown>(null)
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
  useEffect(() => onBusyChange?.(busy), [busy, onBusyChange])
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
    setError(null)
  }, [clearSignal])
  // Another agent or another key: what stopped the last one says nothing about this one.
  useEffect(() => setError(null), [rook, settings])
  useEffect(() => {
    const box = scroller.current
    if (box) box.scrollTop = box.scrollHeight
  }, [messages, pending, busy, error])
  useEffect(() => {
    if (!busy) return
    const timer = window.setInterval(() => tick((n) => n + 1), 1000)
    return () => window.clearInterval(timer)
  }, [busy])

  /** Lets the agent work on a conversation until it has nothing left to do, or is stopped. */
  const work = async (history: AssistMessage[], again = false) => {
    const asked = history.filter((message) => message.role === 'user').at(-1)
    if (!asked || busy || blocked) return
    if (!again) tape.note((recorder) => recorder.asked(asked.content, 'agent'))
    setMessages(history)
    setError(null)
    setBusy(true)
    setStartedAt(Date.now())
    const controller = new AbortController()
    abort.current = controller
    let latest = history
    const host: AgentHost = {
      paths: () => workspace.paths(),
      read: (path) => workspace.read(path),
      run: async (command) => {
        const result = await workspace.run(command)
        tape.note((recorder) => recorder.ran('agent', command, result.code, result.output))
        return result
      },
      propose: (change) => {
        const remember = () => setDiffs((current) => ({ ...current, [change.id]: { before: change.before ?? '', after: change.after } }))
        remember()
        tape.note((recorder) => recorder.proposed(change.id, change.path, change.after, change.reason, rook ? 'rook' : 'live', takeOf(change.id)))
        if (autoRef.current && !ALWAYS_ASK.test(change.path)) {
          // Before the write, so the recorder does not take it for typing.
          tape.note((recorder) => recorder.decided(change.id, true, true))
          workspace.write(change.path, change.after)
          return Promise.resolve('auto' as const)
        }
        return new Promise<boolean>((resolve) => {
          if (controller.signal.aborted) return resolve(false)
          setPending({ change, resolve })
        })
      },
    }
    const turn = {
      history,
      host,
      signal: controller.signal,
      onUpdate: (next: AssistMessage[]) => {
        latest = next
        const last = next[next.length - 1]
        if (last.role === 'assistant') {
          tape.note((recorder) => {
            recorder.said(last.content)
            const [call] = last.tool_calls ?? []
            const path = call?.function.name === 'read_file' ? toolArgs(call).path : undefined
            if (path) recorder.looked(path)
          })
        }
        setMessages(next)
      },
    }
    try {
      const script = rook ? await loadRook(slug) : null
      const done = script
        ? await agentLoop({ ...turn, think: rookThink(script, workspace) })
        : await runAgent({ ...turn, problem: title, readme: workspace.read('README.md'), settings })
      if (done.model) onModel(done.model)
    } catch (caught) {
      if (controller.signal.aborted) setMessages([...settle(latest), { role: 'assistant', content: '*(stopped)*', at: Date.now() }])
      else {
        setMessages(settle(latest))
        setError(caught)
      }
    } finally {
      pendingRef.current?.resolve(false)
      setPending(null)
      setBusy(false)
      abort.current = null
    }
  }

  const send = (text: string) => {
    const content = text.trim().slice(0, ASSIST_LIMITS.messageChars)
    if (!content || busy || blocked) return
    setInput('')
    void work([...settle(messages), { role: 'user', content, at: Date.now() }])
  }

  // A round taken up from the middle goes on in the turn it was in, so the same diff comes back.
  const goOn = useRef(() => {})
  goOn.current = () => void work(settle(messages))
  useEffect(() => {
    if (!carryOn) return
    const timer = window.setTimeout(() => goOn.current(), 0)
    return () => window.clearTimeout(timer)
  }, [carryOn])

  const stop = () => {
    abort.current?.abort()
    pendingRef.current?.resolve(false)
    setPending(null)
  }

  const decide = (choice: Decision) => {
    if (!pending) return
    const { change } = pending
    tape.note((recorder) => recorder.decided(change.id, choice !== 'no'))
    if (choice !== 'no') workspace.write(change.path, landing(change, workspace.read(change.path)).after)
    if (choice === 'always') setAutoAccept(true)
    pending.resolve(choice !== 'no')
    setPending(null)
    if (choice === 'no') window.setTimeout(() => field.current?.focus(), 0)
  }
  const decideRef = useRef(decide)
  decideRef.current = decide

  useEffect(() => {
    onOffer?.(pending ? { change: pending.change, decide: (choice) => decideRef.current(choice) } : null)
  }, [onOffer, pending])
  useEffect(() => () => onOffer?.(null), [onOffer])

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
  // The turn ended on a no, so the next message is about what to do instead.
  const turnedDown = !busy && messages.at(-1)?.role === 'assistant' && messages.at(-2)?.role === 'tool' && writeOutcome(messages.at(-2)?.content) === 'rejected'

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

  return (
    <div className="flex min-h-0 flex-1 flex-col" onKeyDown={onKeyDown}>
      <div ref={scroller} className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
        <div className={`${COLUMN} h-full`}>
          {messages.length === 0 && !busy ? (
            <EmptyState
              mark={rook ? <Rook size={52} /> : undefined}
              title={rook ? 'Rook writes the code. You decide what ships.' : 'Hand the agent a task'}
              hint={rook ? 'It is right most of the time. Passing the visible tests is not proof.' : 'It reads, runs tests and asks before editing.'}
              starters={rook ? ROOK_STARTERS : STARTERS}
              onPick={(prompt) => {
                // Rook costs nothing to ask, so its starters go straight out.
                if (rook) return void send(prompt)
                setInput(prompt)
                field.current?.focus()
              }}
            />
          ) : (
            <div className="flex flex-col gap-3 pb-2">
              {rows}
              {pending && (
                <TimelineItem dot="ask" last>
                  <Permission change={pending.change} now={workspace.read(pending.change.path)} rook={rook} onDecide={decide} onShow={onShowOffer} />
                </TimelineItem>
              )}
              {busy && !pending && (
                <TimelineItem dot="busy" last>
                  <span className="text-[12px] text-muted">
                    <span className="mr-1 inline-block animate-spin text-brand">*</span>
                    Working {seconds(Date.now() - startedAt)}
                    <span className="ml-1.5 rounded border border-line px-1 font-mono text-[10px]">esc</span> to stop
                  </span>
                </TimelineItem>
              )}
            </div>
          )}
          {error !== null && (
            <div className="mt-3">
              <Stuck
                failed
                text={briefly(error)}
                ways={[...(isOver(error) ? [] : [{ label: 'Try again', onClick: () => void work(settle(messages), true) }]), ...(rook ? [] : waysOut)]}
              />
            </div>
          )}
        </div>
      </div>

      <div className={`${COLUMN} shrink-0 px-3 pt-1 pb-3`}>
        {turnedDown && !blocked && (
          <div className="mb-2 flex flex-wrap gap-1.5">
            {AFTER_A_NO.map((reply) => (
              <Chip key={reply.label} onClick={() => void send(reply.prompt)} title={reply.prompt}>
                {reply.label}
              </Chip>
            ))}
          </div>
        )}
        {blocked ? (
          <Stuck text={blocked} ways={waysOut} />
        ) : (
          <Composer
            value={input}
            onChange={setInput}
            onSubmit={() => void send(input)}
            onStop={stop}
            busy={busy}
            inputRef={field}
            placeholder={busy ? 'Working...' : rook ? 'Tell Rook what to do...' : 'Ask the agent...'}
            chips={
              <>
                <Chip
                  active={autoAccept}
                  onClick={() => setAutoAccept((value) => !value)}
                  title={autoAccept ? 'Edits apply without asking. The scorecard sees this.' : 'Every edit waits for your yes. Click to auto-accept.'}
                >
                  <Icon path={autoAccept ? ICONS.bolt : ICONS.hand} className="h-3 w-3 @max-[160px]:hidden" filled={autoAccept} />
                  {autoAccept ? 'Auto-edit' : 'Ask first'}
                </Chip>
                <Chip onClick={onOpenSettings} title={rook ? 'Rook, the scripted agent. Click to switch to a live model.' : 'Model and key settings'}>
                  {rook && <Rook size={14} />}
                  <span className="truncate">{rook ? 'Rook' : modelLabel(model, settings)}</span>
                </Chip>
              </>
            }
          />
        )}
      </div>
    </div>
  )
}
