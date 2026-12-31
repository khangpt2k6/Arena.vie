import { useEffect, useMemo, useRef, useState } from 'react'
import { handleCodeCopy } from '../../lib/highlight'
import {
  ASSIST_LIMITS,
  NOT_SAFE,
  aiReadiness,
  briefly,
  isOver,
  isSafeEndpoint,
  loadAiSettings,
  loadChat,
  saveAiSettings,
  saveChat,
  streamAssist,
} from '../../lib/ai/assistant'
import type { AiSettings, AssistMessage } from '../../lib/ai/assistant'
import { openSignIn } from '../../lib/signIn'
import { isSupabaseConfigured } from '../../lib/supabase'
import { VIP_OPEN_TO_ALL } from '../../lib/vipInfo'
import type { Files } from './workspaceState'
import { AgentChat } from './AgentPanel'
import { OwnAgent } from './OwnAgent'
import { COLUMN, Chip, Composer, EmptyState, ICONS, Icon, IconButton, Stuck, TimelineItem, UserPrompt, shortModel } from './assistantUi'
import type { Starter, WayOut } from './assistantUi'
import type { AgentWorkspace } from './AgentPanel'
import type { Offer } from './OfferPane'
import { canBringAgent } from '../../lib/agent/useDesk'
import { hasRook } from '../../lib/rook'
import type { Tape } from '../../lib/replay/useTape'
import { Rook } from '../Rook'
import { safeMarkdown } from '../coach/Markdown'

const renderAnswer = safeMarkdown({ fence: 'python' })

type Share = 'open' | 'all'
type Mode = 'chat' | 'agent'

const MODE_KEY = 'oop-arena.ai-mode'

function loadMode(fallback: Mode): Mode {
  try {
    const saved = localStorage.getItem(MODE_KEY)
    return saved === 'agent' || saved === 'chat' ? saved : fallback
  } catch {
    return fallback
  }
}

/** Who the agent is: Rook, the same for everybody, the candidate's own, or a live model. */
type AgentChoice = 'rook' | 'own' | 'live'

const AGENT_KEY = 'oop-arena.ai-agent-kind'

function loadAgentChoice(): AgentChoice {
  try {
    // A link can ask for one, and that is worth more than what was used last.
    const saved = new URLSearchParams(location.search).get('agent') ?? localStorage.getItem(AGENT_KEY)
    return saved === 'live' || (saved === 'own' && canBringAgent) ? saved : 'rook'
  } catch {
    return 'rook'
  }
}

const AGENTS: { key: AgentChoice; name: string; about: string }[] = [
  { key: 'rook', name: 'Rook', about: 'Scripted. Same edits and same mistakes for everyone, so scores compare. No key, no sign in.' },
  { key: 'own', name: 'Your agent', about: 'Claude Code, Codex, Cursor or any other that speaks MCP. It joins from your computer.' },
  { key: 'live', name: 'Live model', about: 'A real model in this tab. Every round is different.' },
]

function AgentPicker({ value, scripted, onPick }: { value: AgentChoice; scripted: boolean; onPick: (next: AgentChoice) => void }) {
  const options = AGENTS.filter(({ key }) => (key === 'rook' ? scripted : key === 'own' ? canBringAgent : true))
  return (
    <div className="animate-slide-in mx-3 mt-2 flex flex-col gap-1.5" role="radiogroup" aria-label="Which agent">
      {options.map((option) => (
        <button
          key={option.key}
          type="button"
          role="radio"
          aria-checked={value === option.key}
          onClick={() => onPick(option.key)}
          className={`press flex flex-col gap-1 rounded-xl border p-2.5 text-left ${value === option.key ? 'border-brand-ring bg-brand-soft' : 'border-line hover:bg-surface-alt'}`}
        >
          <span className="flex items-center gap-1.5 text-[12.5px] font-bold text-ink">
            {option.key === 'rook' ? <Rook size={18} /> : <Icon path={option.key === 'own' ? ICONS.plug : ICONS.spark} className="h-4 w-4 text-muted" />}
            {option.name}
          </span>
          <span className="text-[11.5px] leading-snug text-muted">{option.about}</span>
        </button>
      ))}
    </div>
  )
}

const STARTERS: Starter[] = [
  { icon: ICONS.book, label: 'How is this repo laid out?', prompt: 'Walk me through how this repo is laid out.' },
  { icon: ICONS.search, label: 'Where do I start for Stage 1?', prompt: 'Which file should I read first for Stage 1, and why?' },
  { icon: ICONS.wrench, label: 'Explain a failing test', prompt: 'Here is the failing test output. What is the root cause?\n\n' },
]

/** The model chip's text: the model that last answered, or where answers will come from. */
export function modelLabel(model: string, settings: AiSettings): string {
  if (model) return shortModel(model)
  if (settings.mode === 'server' || settings.model.trim().toLowerCase() === 'auto') return 'Auto model'
  return shortModel(settings.model)
}

export function Answer({ text }: { text: string }) {
  const html = useMemo(() => renderAnswer(text), [text])
  return (
    <div
      className="prose-problem prose-compact min-w-0"
      onClick={(event) => handleCodeCopy(event.target)}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  )
}

export function Settings({
  initial,
  startOn = initial.mode,
  onSave,
  onCancel,
}: {
  initial: AiSettings
  /** The side to open on, for a button that says "Use my own key". */
  startOn?: AiSettings['mode']
  onSave: (next: AiSettings) => void
  onCancel: () => void
}) {
  const [draft, setDraft] = useState<AiSettings>({ ...initial, mode: startOn })
  const unsafe = draft.mode === 'custom' && draft.baseUrl.trim() !== '' && !isSafeEndpoint(draft.baseUrl)
  const field =
    'w-full rounded-lg border border-line bg-surface px-2.5 py-1.5 font-mono text-[12px] text-ink outline-none focus:border-brand-ring focus:shadow-[0_0_0_3px_var(--color-brand-soft)]'
  const label = 'flex flex-col gap-1 text-[11px] font-semibold uppercase tracking-[0.05em] text-muted'
  return (
    <div className="animate-slide-in mx-3 mt-2 flex flex-col gap-3 rounded-xl border border-line bg-surface-alt/50 p-3">
      <div className="flex rounded-lg bg-surface-alt p-0.5" role="radiogroup" aria-label="Where the assistant runs">
        {(['server', 'custom'] as const).map((mode) => (
          <button
            key={mode}
            type="button"
            role="radio"
            aria-checked={draft.mode === mode}
            onClick={() => setDraft({ ...draft, mode })}
            className={`press flex-1 rounded-md px-2.5 py-1 text-[12px] font-semibold transition-colors ${draft.mode === mode ? 'bg-surface text-ink shadow-sm' : 'text-muted hover:text-ink'}`}
          >
            {mode === 'server' ? 'Arena.vie' : 'Own key'}
          </button>
        ))}
      </div>
      {draft.mode === 'server' ? (
        <p className="text-[12px] text-muted">
          Runs on the site's key and picks the model per task. Needs {VIP_OPEN_TO_ALL ? 'an account' : 'a VIP account'}.
        </p>
      ) : (
        <>
          <label className={label}>
            Endpoint
            <input
              className={field}
              value={draft.baseUrl}
              onChange={(event) => setDraft({ ...draft, baseUrl: event.target.value })}
              aria-invalid={unsafe}
              spellCheck={false}
            />
            {unsafe && <span className="text-[11.5px] font-medium normal-case tracking-normal text-hard">{NOT_SAFE}</span>}
          </label>
          <label className={label}>
            API key
            <input
              className={field}
              type="password"
              value={draft.apiKey}
              onChange={(event) => setDraft({ ...draft, apiKey: event.target.value })}
              placeholder="sk-..."
              autoComplete="off"
              spellCheck={false}
            />
          </label>
          <label className={label}>
            Model
            <input className={field} value={draft.model} onChange={(event) => setDraft({ ...draft, model: event.target.value })} placeholder="auto" spellCheck={false} />
          </label>
          <p className="text-[11.5px] text-muted">
            Any OpenAI compatible endpoint. On OpenAI, <code>auto</code> picks the model per task. The key is kept in this browser and sent only to this endpoint.
          </p>
        </>
      )}
      <div className="flex items-center justify-end gap-1.5">
        {initial.apiKey && (
          <button
            type="button"
            onClick={() => onSave({ ...draft, apiKey: '', mode: 'server' })}
            className="press mr-auto rounded-lg px-2 py-1 text-[12px] font-semibold text-hard hover:bg-hard/10"
          >
            Forget my key
          </button>
        )}
        <button type="button" onClick={onCancel} className="press rounded-lg px-3 py-1 text-[12px] font-semibold text-muted hover:text-ink">
          Cancel
        </button>
        <button type="button" onClick={() => onSave(draft)} disabled={unsafe} className="btn-amber press h-7 px-3.5 text-[12px]">
          Save
        </button>
      </div>
    </div>
  )
}

/**
 * The assistant in an AI-assisted round, in two modes. Chat is set up the way
 * Meta's round sets it up: it reads the files you share and answers, and it
 * cannot touch the editor. Agent works the repository itself through tools,
 * with every write waiting for your yes. Either can go fullscreen.
 */
export function AssistantPanel({
  slug,
  title,
  files,
  tabs,
  signedIn,
  workspace,
  tape,
  carryOn = false,
  onBusyChange,
  onOffer,
  onShowOffer,
}: {
  slug: string
  title: string
  files: Files
  /** Files open in the editor, the ones shared by default. */
  tabs: string[]
  signedIn: boolean
  workspace: AgentWorkspace
  /** The recording of this round. */
  tape: Tape
  /** A review put the round back to a diff, so the agent picks its work up where it was. */
  carryOn?: boolean
  /** Whether the agent is mid-run, for the page's leave warning. */
  onBusyChange?: (busy: boolean) => void
  /** Told about each diff waiting for an answer, so the page can show it at full size. */
  onOffer?: (offer: Offer | null) => void
  onShowOffer?: () => void
}) {
  const [messages, setMessages] = useState<AssistMessage[]>(() => loadChat(slug))
  const [input, setInput] = useState('')
  const [partial, setPartial] = useState<string | null>(null)
  const [error, setError] = useState<unknown>(null)
  const [model, setModel] = useState('')
  const [settings, setSettings] = useState<AiSettings>(loadAiSettings)
  /** Which side of the settings is up, or false. */
  const [editingSettings, setEditingSettings] = useState<AiSettings['mode'] | false>(false)
  const [share, setShare] = useState<Share>('open')
  const [confirmClear, setConfirmClear] = useState(false)
  const scripted = hasRook(slug)
  const [mode, setMode] = useState<Mode>(() => (carryOn ? 'agent' : loadMode(scripted ? 'agent' : 'chat')))
  const [agent, setAgent] = useState<AgentChoice>(loadAgentChoice)
  const rook = scripted && agent === 'rook'
  const own = agent === 'own' && canBringAgent
  const [agentClears, setAgentClears] = useState(0)
  const [full, setFull] = useState(false)
  const abort = useRef<AbortController | null>(null)
  const scroller = useRef<HTMLDivElement>(null)
  const field = useRef<HTMLTextAreaElement>(null)

  useEffect(() => saveChat(slug, messages), [messages, slug])
  useEffect(() => () => abort.current?.abort(), [])

  useEffect(() => {
    const box = scroller.current
    if (box) box.scrollTop = box.scrollHeight
  }, [messages, partial, error])

  const shared = useMemo(() => {
    const paths =
      share === 'all'
        ? Object.keys(files)
        : [...new Set(['README.md', ...tabs])].filter((path) => path in files)
    const picked: Record<string, string> = {}
    for (const path of paths.sort()) picked[path] = files[path]
    return picked
  }, [files, share, tabs])
  const sharedChars = Object.values(shared).reduce((sum, text) => sum + text.length, 0)
  const tooBig = sharedChars > ASSIST_LIMITS.fileChars
  const blocked = aiReadiness(settings, signedIn)
  const busy = partial !== null

  const send = (text: string) => {
    const content = text.trim()
    if (!content || busy || blocked || tooBig) return
    tape.note((recorder) => recorder.asked(content, 'chat'))
    setInput('')
    void ask([...messages, { role: 'user' as const, content: content.slice(0, ASSIST_LIMITS.messageChars), at: Date.now() }])
  }

  /** Gets an answer to the last message of a conversation. */
  const ask = async (history: AssistMessage[]) => {
    if (busy || blocked || tooBig) return
    setMessages(history)
    setError(null)
    setPartial('')
    const controller = new AbortController()
    abort.current = controller
    let streamed = ''
    try {
      const answer = await streamAssist(
        { problem: title, files: shared, messages: history.slice(-ASSIST_LIMITS.messages) },
        settings,
        (sofar) => {
          streamed = sofar
          setPartial(sofar)
        },
        controller.signal,
      )
      setModel(answer.model)
      tape.note((recorder) => recorder.said(answer.text))
      setMessages((current) => [...current, { role: 'assistant', content: answer.text, at: Date.now() }])
    } catch (caught) {
      if (controller.signal.aborted) {
        // Keep what arrived before Stop, so a long answer is not lost.
        if (streamed) setMessages((current) => [...current, { role: 'assistant', content: `${streamed}\n\n*(stopped)*` }])
      } else {
        setError(caught)
      }
    } finally {
      setPartial(null)
      abort.current = null
    }
  }

  const clear = () => {
    if (!confirmClear) {
      setConfirmClear(true)
      window.setTimeout(() => setConfirmClear(false), 3000)
      return
    }
    setConfirmClear(false)
    if (mode === 'agent') {
      setAgentClears((count) => count + 1)
      return
    }
    setMessages([])
    setError(null)
  }

  const pickMode = (next: Mode) => {
    setMode(next)
    try {
      localStorage.setItem(MODE_KEY, next)
    } catch {
      /* Blocked. The choice lasts for this visit. */
    }
  }

  const pickAgent = (next: AgentChoice) => {
    setAgent(next)
    try {
      localStorage.setItem(AGENT_KEY, next)
    } catch {
      /* Blocked. The choice lasts for this visit. */
    }
    if (next !== 'live') setEditingSettings(false)
  }

  const needsAccount = settings.mode === 'server' && !signedIn && isSupabaseConfigured
  const stopped = blocked && (needsAccount ? 'A live model needs an account, or a key of your own.' : blocked)
  const waysOut: WayOut[] = [
    ...(needsAccount ? [{ label: 'Sign in', onClick: () => openSignIn('Sign in to use a live model') }] : []),
    { label: settings.mode === 'custom' ? 'Open the settings' : 'Use my own key', onClick: () => setEditingSettings('custom') },
    ...(scripted
      ? [
          {
            label: 'Work with Rook',
            mark: <Rook size={15} />,
            onClick: () => {
              pickAgent('rook')
              pickMode('agent')
            },
          },
        ]
      : []),
  ]

  return (
    <div
      data-full={full}
      onKeyDown={(event) => {
        // The agent's own Esc (stop a run) goes first and marks the event handled.
        if (event.key === 'Escape' && full && !event.defaultPrevented) setFull(false)
      }}
      className={`group flex min-h-0 flex-col bg-surface ${full ? 'animate-backdrop-in fixed inset-0 z-50' : 'h-full'}`}
    >
      <div className="@container flex h-11 shrink-0 items-center gap-2 border-b border-line px-2.5">
        <div className="flex rounded-lg bg-surface-alt p-0.5" role="tablist" aria-label="Assistant mode">
          {(['chat', 'agent'] as const).map((value) => (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={mode === value}
              onClick={() => pickMode(value)}
              className={`press flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[12px] font-semibold transition-colors @max-[200px]:px-1.5 ${mode === value ? 'bg-surface text-ink shadow-sm' : 'text-muted hover:text-ink'}`}
              title={value === 'chat' ? 'Answers questions. Cannot touch your files.' : 'Reads files, runs tests, edits with your yes.'}
            >
              <Icon path={value === 'chat' ? ICONS.spark : ICONS.bolt} className="h-3.5 w-3.5 @max-[270px]:hidden" />
              {value === 'chat' ? 'Chat' : 'Agent'}
            </button>
          ))}
        </div>
        <span className="ml-auto flex items-center gap-0.5">
          <IconButton label={confirmClear ? 'Click again to clear' : 'New conversation'} path={ICONS.plus} onClick={clear} danger={confirmClear} />
          <IconButton label="Settings" path={ICONS.sliders} onClick={() => setEditingSettings((value) => (value ? false : settings.mode))} active={editingSettings !== false} />
          <IconButton label={full ? 'Exit fullscreen (Esc)' : 'Fullscreen'} path={full ? ICONS.collapse : ICONS.expand} onClick={() => setFull((value) => !value)} />
        </span>
      </div>

      {editingSettings && (
        <div className={COLUMN}>
          {mode === 'agent' && (scripted || canBringAgent) && <AgentPicker value={rook ? 'rook' : own ? 'own' : 'live'} scripted={scripted} onPick={pickAgent} />}
          {!(mode === 'agent' && (rook || own)) && (
            <Settings
              key={editingSettings}
              initial={settings}
              startOn={editingSettings}
              onCancel={() => setEditingSettings(false)}
              onSave={(next) => {
                setSettings(next)
                saveAiSettings(next)
                setEditingSettings(false)
                setError(null)
              }}
            />
          )}
        </div>
      )}

      {/* Both modes stay mounted, so switching never cuts off a run in progress. */}
      <div className={`${mode === 'agent' ? 'flex' : 'hidden'} min-h-0 flex-1 flex-col`}>
        {own ? (
          <OwnAgent
            slug={slug}
            title={title}
            workspace={workspace}
            tape={tape}
            onOpenSettings={() => setEditingSettings(settings.mode)}
            onBusyChange={onBusyChange}
            onOffer={onOffer}
            onShowOffer={full ? undefined : onShowOffer}
            clearSignal={agentClears}
          />
        ) : (
          <AgentChat
            slug={slug}
            title={title}
            workspace={workspace}
            rook={rook}
            tape={tape}
            settings={settings}
            blocked={rook ? null : stopped}
            waysOut={waysOut}
            model={model}
            onModel={setModel}
            onOpenSettings={() => setEditingSettings(settings.mode)}
            onBringOwn={canBringAgent ? () => pickAgent('own') : undefined}
            carryOn={carryOn}
            onBusyChange={onBusyChange}
            onOffer={onOffer}
            onShowOffer={full ? undefined : onShowOffer}
            clearSignal={agentClears}
          />
        )}
      </div>

      <div className={`${mode === 'chat' ? 'flex' : 'hidden'} min-h-0 flex-1 flex-col`}>
        <div ref={scroller} className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
          <div className={`${COLUMN} h-full`}>
            {messages.length === 0 && !busy ? (
              <EmptyState
                title="Ask about the code"
                hint="Reads the files you share. Never edits."
                starters={STARTERS}
                onPick={(prompt) => {
                  setInput(prompt)
                  field.current?.focus()
                }}
              />
            ) : (
              <div className="flex flex-col gap-3 pb-2">
                {messages.map((message, index) =>
                  message.role === 'user' ? (
                    <UserPrompt key={index} text={message.content} at={message.at} />
                  ) : (
                    <TimelineItem key={index} dot="text" last>
                      <Answer text={message.content} />
                    </TimelineItem>
                  ),
                )}
                {busy && (
                  <TimelineItem dot={partial ? 'text' : 'busy'} last>
                    {partial ? <Answer text={partial} /> : <span className="text-[12px] text-muted">Thinking...</span>}
                  </TimelineItem>
                )}
              </div>
            )}
            {error !== null && (
              <div className="mt-3">
                <Stuck failed text={briefly(error)} ways={[...(isOver(error) ? [] : [{ label: 'Try again', onClick: () => void ask(messages) }]), ...waysOut]} />
              </div>
            )}
          </div>
        </div>

        <div className={`${COLUMN} shrink-0 px-3 pt-1 pb-3`}>
          {stopped ? (
            <Stuck text={stopped} ways={waysOut} />
          ) : (
            <Composer
              value={input}
              onChange={setInput}
              onSubmit={() => send(input)}
              onStop={() => abort.current?.abort()}
              busy={busy}
              disabled={tooBig}
              inputRef={field}
              placeholder={tooBig ? 'Too much shared. Share open tabs only.' : 'Ask anything...'}
              chips={
                <>
                  <Chip
                    onClick={() => setShare(share === 'open' ? 'all' : 'open')}
                    active={share === 'all'}
                    title={`${share === 'open' ? 'Sharing open tabs. Click to share every file.' : 'Sharing every file. Click to share open tabs only.'}\n\n${Object.keys(shared).join('\n')}`}
                  >
                    <Icon path={ICONS.files} className="h-3 w-3" />
                    <span className={tooBig ? 'text-hard' : ''}>
                      {Object.keys(shared).length} {share === 'open' ? 'open' : 'all'}
                    </span>
                  </Chip>
                  <Chip onClick={() => setEditingSettings(settings.mode)} title="Model and key settings">
                    <span className="truncate">{modelLabel(model, settings)}</span>
                  </Chip>
                </>
              }
            />
          )}
        </div>
      </div>
    </div>
  )
}
