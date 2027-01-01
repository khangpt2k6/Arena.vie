import { useEffect, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { loadAgentChat, runAgent, saveAgentChat, settle, toolArgs, writeOutcome } from '../../lib/ai/agent'
import type { AgentHost, Trial } from '../../lib/ai/agent'
import { AFTER_A_NO, agentLoop } from '../../lib/ai/loop'
import { loadRook, rookThink } from '../../lib/rook'
import type { Tape } from '../../lib/replay/useTape'
import { ASSIST_LIMITS, briefly, isOver } from '../../lib/ai/assistant'
import type { AiSettings, AssistMessage } from '../../lib/ai/assistant'
import { LocalWork } from '../local/LocalWork'
import { Rook } from '../Rook'
import { Permission, agentRows, answerByKey, seconds } from './AgentSteps'
import type { Offer } from './OfferPane'
import { modelLabel } from './AssistantPanel'
import { COLUMN, Chip, Composer, EmptyState, ICONS, Icon, Stuck, TimelineItem } from './assistantUi'
import type { Starter, WayOut } from './assistantUi'
import { useProposals } from './useProposals'

/** The page's side of the agent: its files and its runtime. Writes land only after Accept. */
export interface AgentWorkspace {
  paths(): string[]
  read(path: string): string | undefined
  /** The file as the round handed it out. */
  starter(path: string): string | undefined
  write(path: string, content: string): void
  /** `over` holds files to use instead of the candidate's, for an agent that tries something out first. */
  run(command: string, over?: Record<string, string>): Promise<{ output: string; code: number }>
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
  onBringOwn,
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
  /** Switches to the candidate's own agent, where one can reach this page. */
  onBringOwn?: () => void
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
  /** What a model on this computer tried in its scratch copy during this turn. */
  const [trials, setTrials] = useState<Trial[]>([])
  const [, tick] = useState(0)
  const [error, setError] = useState<unknown>(null)
  const abort = useRef<AbortController | null>(null)
  const scroller = useRef<HTMLDivElement>(null)
  const field = useRef<HTMLTextAreaElement>(null)
  const local = !rook && settings.mode === 'local' ? settings.local : undefined
  const { pending, diffs, autoAccept, setAutoAccept, propose, decide, drop, forgetDiffs } = useProposals({
    workspace,
    tape,
    kind: rook ? 'rook' : 'live',
    onOffer,
    onNo: ({ resolve }) => {
      resolve(false)
      // The turn is over, and what to do instead is typed next.
      window.setTimeout(() => field.current?.focus(), 0)
    },
  })

  useEffect(() => saveAgentChat(slug, messages), [messages, slug])
  useEffect(() => onBusyChange?.(busy), [busy, onBusyChange])
  useEffect(() => () => abort.current?.abort(), [])
  const seenClear = useRef(clearSignal)
  useEffect(() => {
    if (clearSignal === seenClear.current) return
    seenClear.current = clearSignal
    abort.current?.abort()
    setMessages([])
    forgetDiffs()
    setError(null)
  }, [clearSignal, forgetDiffs])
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
    setTrials([])
    setStartedAt(Date.now())
    const controller = new AbortController()
    abort.current = controller
    let latest = history
    const host: AgentHost = {
      paths: () => workspace.paths(),
      read: (path) => workspace.read(path),
      run: async (command, over) => {
        const result = await workspace.run(command, over)
        // A try in a scratch copy is no part of the round. The candidate's files were not what ran.
        if (!over) tape.note((recorder) => recorder.ran('agent', command, result.code, result.output))
        return result
      },
      propose: (change) => propose(change, controller.signal, local?.name),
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
        : await runAgent({ ...turn, problem: title, readme: workspace.read('README.md'), settings, onTrial: (trial) => setTrials((current) => [...current, trial]) })
      if (done.model) onModel(done.model)
    } catch (caught) {
      if (controller.signal.aborted) setMessages([...settle(latest), { role: 'assistant', content: '*(stopped)*', at: Date.now() }])
      else {
        setMessages(settle(latest))
        setError(caught)
      }
    } finally {
      drop()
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
    drop()
  }

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape' && busy) {
      event.preventDefault()
      stop()
      return
    }
    if (pending) answerByKey(event, decide)
  }

  // The turn ended on a no, so the next message is about what to do instead.
  const turnedDown = !busy && messages.at(-1)?.role === 'assistant' && messages.at(-2)?.role === 'tool' && writeOutcome(messages.at(-2)?.content) === 'rejected'
  const rows = agentRows({ messages, busy, pending: pending?.change ?? null, diffs })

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
              aside={
                onBringOwn && (
                  <button type="button" onClick={onBringOwn} className="press inline-flex items-center gap-1.5 text-[12px] font-semibold text-brand-dark hover:underline">
                    <Icon path={ICONS.plug} className="h-3.5 w-3.5" />
                    Or bring Claude Code, Codex, Cursor...
                  </button>
                )
              }
            />
          ) : (
            <div className="flex flex-col gap-3 pb-2">
              {rows}
              {pending && (
                <TimelineItem dot="ask" last>
                  <Permission change={pending.change} now={workspace.read(pending.change.path)} name={rook ? 'Rook' : 'the agent'} onDecide={decide} onShow={onShowOffer} />
                </TimelineItem>
              )}
              {busy && !pending && (
                <TimelineItem dot="busy" last>
                  <span className="text-[12px] text-muted">
                    <span className="mr-1 inline-block animate-spin text-brand">*</span>
                    Working {seconds(Date.now() - startedAt)}
                    <span className="ml-1.5 rounded border border-line px-1 font-mono text-[10px]">esc</span> to stop
                  </span>
                  {local && <LocalWork trials={trials} />}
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
