import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import type { FoundAgent } from '../../../desktop/src/bridge'
import { loadAgentChat, ownChat, saveAgentChat, toolArgs } from '../../lib/ai/agent'
import type { AssistMessage } from '../../lib/ai/assistant'
import { AFTER_A_NO } from '../../lib/ai/loop'
import { Desk } from '../../lib/agent/desk'
import { useDesk } from '../../lib/agent/useDesk'
import type { Link } from '../../lib/agent/useDesk'
import { UNNAMED, codeOf, newCode } from '../../lib/agent/wire'
import { desktop } from '../../lib/desktop'
import type { Tape } from '../../lib/replay/useTape'
import { CopyLine } from '../CopyLine'
import { AgentClients } from '../agents/AgentClients'
import { Permission, agentRows, answerByKey } from './AgentSteps'
import type { AgentWorkspace } from './AgentPanel'
import type { Offer } from './OfferPane'
import { COLUMN, Chip, Composer, ICONS, Icon, Stuck, TimelineItem } from './assistantUi'
import { useProposals } from './useProposals'
import type { Pending } from './useProposals'

const CODE_KEY = 'oop-arena.agent-code:'

/** The code lives as long as the tab, so a reload does not throw the agent out. */
function savedCode(slug: string): string {
  try {
    const saved = codeOf(sessionStorage.getItem(CODE_KEY + slug) ?? '')
    if (saved) return saved
  } catch {
    /* Blocked. A reload makes a new code then. */
  }
  return keepCode(slug, newCode())
}

function keepCode(slug: string, code: string): string {
  try {
    sessionStorage.setItem(CODE_KEY + slug, code)
  } catch {
    /* As above. */
  }
  return code
}

/** Their terminal on one side, this round on the other, and whether anything runs between them. */
function Wire({ joined }: { joined: boolean }) {
  return (
    <svg viewBox="0 0 220 64" className="mx-auto h-16 w-full max-w-[220px]" fill="none" aria-hidden>
      <rect x="1" y="9" width="62" height="46" rx="9" className="fill-surface stroke-line-strong" />
      <path d="M14 26l7 6-7 6M27 39h13" className="stroke-ink" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="157" y="9" width="62" height="46" rx="9" className="fill-brand-soft stroke-brand-ring" />
      <path d="M170 24h18M170 32h30M170 40h12" className="stroke-brand" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M67 32h86" className={joined ? 'stroke-brand' : 'stroke-brand-ring animate-dash-flow'} strokeWidth="2" strokeLinecap="round" strokeDasharray={joined ? undefined : '1 8'} style={{ '--dash-dur': '9s' } as React.CSSProperties} />
      <circle cx="110" cy="32" r="9" className={joined ? 'fill-brand' : 'fill-surface stroke-brand-ring'} />
      {joined ? <path d="M106 32.2l2.8 2.8 5.2-5.6" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /> : <circle cx="110" cy="32" r="2.5" className="fill-brand animate-pulse" />}
    </svg>
  )
}

const STATUS: Record<Link, string> = {
  connecting: 'Opening the line...',
  open: 'Waiting for your agent',
  lost: 'The connection dropped. Trying again.',
  elsewhere: 'Open in another tab',
}

/** An agent in a terminal next to the round. The desktop app can do that, a browser cannot. */
export interface AgentHosting {
  /** The one that runs there now. */
  running: FoundAgent | null
  start: (agent: FoundAgent, code: string) => void
  stop: () => void
}

/** The agents on this computer, each one click away from the round. */
function Installed({ code, hosting }: { code: string; hosting: AgentHosting }) {
  const [found, setFound] = useState<FoundAgent[] | null>(null)
  useEffect(() => {
    let gone = false
    void desktop?.agents().then((agents) => !gone && setFound(agents))
    return () => {
      gone = true
    }
  }, [])
  if (hosting.running) return <p className="text-center text-[12.5px] text-muted">{hosting.running.name} is starting in the terminal below. The first time it asks whether you trust its folder, which is empty. Pick Yes there with the arrow keys.</p>
  if (!found) return <p className="text-center text-[12.5px] text-muted">Looking for agents on this computer...</p>
  if (!found.length) return <p className="text-center text-[12.5px] text-muted">Neither Claude Code nor Codex is on this computer. Install one and open this again, or connect another agent.</p>
  return (
    <ul className="flex flex-col gap-2">
      {found.map((agent, index) => (
        <li key={agent.key}>
          <button type="button" onClick={() => hosting.start(agent, code)} className={`${index ? 'btn-outline' : 'btn-brand'} press h-10 w-full justify-center gap-2`}>
            Start {agent.name}
            {agent.version && <span className="text-[11.5px] font-semibold opacity-70">{agent.version}</span>}
          </button>
        </li>
      ))}
    </ul>
  )
}

function Setup({ code, link, hosting }: { code: string; link: Link; hosting?: AgentHosting }) {
  if (hosting) {
    return (
      <div className="flex flex-col gap-4">
        <Installed code={code} hosting={hosting} />
        <details className="text-[12.5px] text-muted">
          <summary className="cursor-pointer text-center font-semibold hover:text-ink">Another agent</summary>
          <div className="pt-3">
            <Setup code={code} link={link} />
          </div>
        </details>
      </div>
    )
  }
  return (
    <div className="flex flex-col gap-4">
      <ol className="flex flex-col gap-4 text-[12.5px] text-ink">
        <li className="flex flex-col gap-1.5">
          <span className="font-bold">1. Tell it where Arena is, once</span>
          <AgentClients />
        </li>
        <li className="flex flex-col gap-1.5">
          <span className="font-bold">2. Then tell it this</span>
          <CopyLine text={`Join my Arena round with the code ${code}`} label="what to tell your agent" />
        </li>
      </ol>
      <p className="flex items-center gap-2 text-[12px] font-semibold text-ink-soft" role="status">
        <span className={`h-2 w-2 rounded-full ${link === 'open' ? 'animate-pulse bg-brand' : 'bg-line-strong'}`} aria-hidden />
        {STATUS[link]}
      </p>
    </div>
  )
}

/**
 * The candidate's own agent in the round: Claude Code, Codex, Cursor, or
 * anything else that speaks MCP. It runs where it always runs and reaches this
 * tab through the code on screen. Its edits wait here for a yes, and the round
 * is recorded and reviewed like one with Rook.
 */
export function OwnAgent({
  slug,
  title,
  workspace,
  tape,
  onOpenSettings,
  onBusyChange,
  onOffer,
  onShowOffer,
  clearSignal,
  hosting,
}: {
  slug: string
  title: string
  workspace: AgentWorkspace
  tape: Tape
  onOpenSettings: () => void
  onBusyChange?: (busy: boolean) => void
  onOffer?: (offer: Offer | null) => void
  onShowOffer?: () => void
  /** Bumped by the panel's Clear button. */
  clearSignal: number
  hosting?: AgentHosting
}) {
  const [code, setCode] = useState(() => savedCode(slug))
  const [messages, setMessages] = useState<AssistMessage[]>(() => loadAgentChat(ownChat(slug)))
  const [who, setWho] = useState<string | null>(null)
  /** A no on its way to the agent, waiting for the reason. */
  const [turnedDown, setTurnedDown] = useState<Pending | null>(null)
  const [words, setWords] = useState('')
  const [settingUp, setSettingUp] = useState(false)
  const scroller = useRef<HTMLDivElement>(null)
  const field = useRef<HTMLTextAreaElement>(null)
  const { pending, diffs, autoAccept, setAutoAccept, propose, decide, drop, forgetDiffs } = useProposals({
    workspace,
    tape,
    kind: 'live',
    onOffer,
    onNo: (refused) => {
      setTurnedDown(refused)
      window.setTimeout(() => field.current?.focus(), 0)
    },
  })
  const running = messages.filter((message) => message.tool_calls).length > messages.filter((message) => message.role === 'tool').length
  const busy = running || pending !== null || turnedDown !== null

  // The desk outlives renders, so it reaches everything that changes through here.
  const live = useRef({ propose, workspace, who })
  live.current = { propose, workspace, who }
  const push = useCallback((message: AssistMessage) => setMessages((current) => [...current, message]), [])
  const desk = useMemo(
    () =>
      new Desk(
        {
          title,
          paths: () => live.current.workspace.paths(),
          read: (path) => live.current.workspace.read(path),
          run: async (command) => {
            const result = await live.current.workspace.run(command)
            tape.note((recorder) => recorder.ran('agent', command, result.code, result.output))
            return result
          },
          propose: (change) => live.current.propose(change, undefined, live.current.who ?? undefined),
          joined: (name) => push({ role: 'assistant', content: `**${name}** joined the round.`, at: Date.now() }),
          said: (text) => tape.note((recorder) => recorder.said(text)),
        },
        (message) => {
          const path = message.tool_calls?.[0]?.function.name === 'read_file' ? toolArgs(message.tool_calls[0]).path : undefined
          if (path) tape.note((recorder) => recorder.looked(path))
          push(message)
        },
      ),
    // A new code is a new agent, which has no business with the answers of the last one.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [code, push, tape, title],
  )
  const { link, takeOver } = useDesk(code, desk, (by) => {
    // The call that follows is done before the next render, and an edit carries the name.
    live.current.who = by.name
    setWho(by.name)
  })

  useEffect(() => saveAgentChat(ownChat(slug), messages), [messages, slug])
  useEffect(() => onBusyChange?.(busy), [busy, onBusyChange])
  useEffect(() => {
    const box = scroller.current
    if (box) box.scrollTop = box.scrollHeight
  }, [messages, pending, turnedDown])
  const seenClear = useRef(clearSignal)
  useEffect(() => {
    if (clearSignal === seenClear.current) return
    seenClear.current = clearSignal
    setMessages([])
    forgetDiffs()
  }, [clearSignal, forgetDiffs])
  // They are in their terminal when an edit comes in, so the tab says that one is waiting.
  useEffect(() => {
    if (!pending) return
    const title = document.title
    const mark = () => {
      document.title = document.hidden ? `(1) ${pending.change.path} is waiting for you` : title
    }
    mark()
    document.addEventListener('visibilitychange', mark)
    return () => {
      document.removeEventListener('visibilitychange', mark)
      document.title = title
    }
  }, [pending])
  const held = useRef(turnedDown)
  held.current = turnedDown
  useEffect(() => () => held.current?.resolve(false), [])

  const tellWhy = (reason: string) => {
    turnedDown?.resolve(reason.trim() ? { no: reason.trim().slice(0, 1000) } : false)
    setTurnedDown(null)
    setWords('')
  }

  const disconnect = () => {
    drop()
    if (turnedDown) tellWhy('')
    setWho(null)
    hosting?.stop()
    setCode(keepCode(slug, newCode()))
  }

  // Their agent in the app's terminal is gone: nobody waits for an answer any more, and it can be started again.
  const runs = Boolean(hosting?.running)
  const ran = useRef(runs)
  useEffect(() => {
    if (ran.current && !runs) {
      drop()
      held.current?.resolve(false)
      setTurnedDown(null)
      setWho(null)
      setSettingUp(true)
    }
    ran.current = runs
  }, [drop, runs])

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (pending) answerByKey(event, decide)
  }

  const started = messages.length > 0
  const name = who && who !== UNNAMED ? who : 'your agent'
  // The no is given already. Only the agent has not heard it yet.
  const said: AssistMessage[] = turnedDown ? [{ role: 'tool', tool_call_id: turnedDown.change.id, content: 'The candidate rejected it.' }] : []
  const rows = agentRows({ messages: [...messages, ...said], busy: busy && !turnedDown, pending: pending?.change ?? null, diffs })

  return (
    <div className="flex min-h-0 flex-1 flex-col" onKeyDown={onKeyDown}>
      <div ref={scroller} className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
        <div className={`${COLUMN} ${started ? '' : 'flex min-h-full flex-col justify-center gap-4'}`}>
          {!started ? (
            <>
              <Wire joined={who !== null} />
              <div className="text-center">
                <h3 className="text-[15px] font-bold text-ink">Bring your own agent</h3>
                <p className="mt-1 text-[12.5px] text-muted">{hosting ? 'It works in a terminal under the editor. You judge every edit here.' : 'It works on this round from your computer. You judge every edit here.'}</p>
              </div>
              <Setup code={code} link={link} hosting={hosting} />
            </>
          ) : (
            <div className="flex flex-col gap-3 pb-2">
              {rows}
              {pending && (
                <TimelineItem dot="ask" last>
                  <Permission change={pending.change} now={workspace.read(pending.change.path)} name={name} onDecide={decide} onShow={onShowOffer} />
                </TimelineItem>
              )}
              {!busy && who && messages.length === 1 && (
                <p className="pl-5 text-[12.5px] text-muted">{hosting?.running ? 'Tell it where to start, in the terminal below.' : 'Tell it where to start, in its own window.'} What it does shows up here.</p>
              )}
            </div>
          )}
        </div>
      </div>

      <div className={`${COLUMN} flex shrink-0 flex-col gap-2 px-3 pt-1 pb-3`}>
        {link === 'elsewhere' && <Stuck text="This round is open in another tab, and your agent works there now." ways={[{ label: 'Use this tab', onClick: takeOver }]} />}
        {turnedDown ? (
          <>
            <div className="flex flex-wrap gap-1.5">
              {AFTER_A_NO.map((reply) => (
                <Chip key={reply.label} onClick={() => tellWhy(reply.prompt)} title={reply.prompt}>
                  {reply.label}
                </Chip>
              ))}
              <Chip onClick={() => tellWhy('')} title="It hears that you said no, and nothing else.">
                Just no
              </Chip>
            </div>
            <Composer value={words} onChange={setWords} onSubmit={() => tellWhy(words)} onStop={() => {}} busy={false} inputRef={field} placeholder={`Tell ${name} why not, or what to do instead...`} />
          </>
        ) : (
          started && (
            <>
              {settingUp && !who && <Setup code={code} link={link} hosting={hosting} />}
              <div className="@container flex items-center gap-1.5 rounded-2xl border border-line bg-surface px-2 py-2">
                <Chip onClick={onOpenSettings} active={who !== null} title="Your own agent. Click to switch to Rook or a live model.">
                  <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${who ? 'bg-easy' : link === 'open' ? 'animate-pulse bg-brand' : 'bg-line-strong'}`} aria-hidden />
                  <span className="truncate">{who ?? STATUS[link]}</span>
                </Chip>
                <Chip
                  active={autoAccept}
                  onClick={() => setAutoAccept((value) => !value)}
                  title={autoAccept ? 'Edits apply without asking. The scorecard sees this.' : 'Every edit waits for your yes. Click to auto-accept.'}
                >
                  <Icon path={autoAccept ? ICONS.bolt : ICONS.hand} className="h-3 w-3" filled={autoAccept} />
                  {autoAccept ? 'Auto-edit' : 'Ask first'}
                </Chip>
                <span className="ml-auto flex shrink-0 items-center">
                  {who ? (
                    <button type="button" onClick={disconnect} title="Your agent loses this round, and the next one needs a new code." className="press rounded-full px-2 py-1 text-[11.5px] font-semibold text-muted hover:bg-hard/10 hover:text-hard">
                      Disconnect
                    </button>
                  ) : (
                    <button type="button" onClick={() => setSettingUp((value) => !value)} className="press rounded-full px-2 py-1 text-[11.5px] font-semibold text-brand-dark hover:bg-brand-soft">
                      {settingUp ? 'Hide' : 'Connect'}
                    </button>
                  )}
                </span>
              </div>
            </>
          )
        )}
      </div>
    </div>
  )
}
