import { useEffect, useMemo, useRef, useState } from 'react'
import { Marked } from 'marked'
import type { Tokens } from 'marked'
import { codeBlock, escapeHtml, handleCodeCopy, highlightPython } from '../../lib/highlight'
import {
  ASSIST_LIMITS,
  aiReadiness,
  loadAiSettings,
  loadChat,
  saveAiSettings,
  saveChat,
  streamAssist,
} from '../../lib/ai/assistant'
import type { AiSettings, AssistMessage } from '../../lib/ai/assistant'
import type { Files } from './workspaceState'
import { AgentChat } from './AgentPanel'
import type { AgentWorkspace } from './AgentPanel'

const FENCE = /<pre><code(?: class="language-([\w-]+)")?>([\s\S]*?)<\/code><\/pre>/g

function unescape(html: string): string {
  return html
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&')
}

/*
 * Model output is not trusted the way a README is: raw HTML is shown as text,
 * only http links survive, and images are reduced to their alt text so an
 * answer cannot load anything.
 */
const chatMarked = new Marked({
  gfm: true,
  breaks: true,
  async: false,
  renderer: {
    html(token: Tokens.HTML | Tokens.Tag) {
      return escapeHtml(token.text)
    },
    link(token: Tokens.Link) {
      const inner = this.parser.parseInline(token.tokens)
      return /^https?:\/\//i.test(token.href)
        ? `<a href="${escapeHtml(token.href)}" target="_blank" rel="noreferrer noopener">${inner}</a>`
        : inner
    },
    image(token: Tokens.Image) {
      return escapeHtml(token.text)
    },
  },
})

function renderAnswer(source: string): string {
  const rendered = chatMarked.parse(source) as string
  return rendered.replace(FENCE, (_full, language: string | undefined, body: string) => {
    const text = unescape(body).replace(/\n$/, '')
    return codeBlock(!language || language === 'python' || language === 'py' ? highlightPython(text) : escapeHtml(text))
  })
}

type Share = 'open' | 'all'
type Mode = 'chat' | 'agent'

const MODE_KEY = 'oop-arena.ai-mode'

function loadMode(): Mode {
  try {
    return localStorage.getItem(MODE_KEY) === 'agent' ? 'agent' : 'chat'
  } catch {
    return 'chat'
  }
}

const STARTERS = [
  'Walk me through how this repo is laid out.',
  'Which file should I read first for Stage 1, and why?',
  'Here is the failing test output. What is the root cause?',
]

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

export function Settings({ initial, onSave, onCancel }: { initial: AiSettings; onSave: (next: AiSettings) => void; onCancel: () => void }) {
  const [draft, setDraft] = useState(initial)
  const field = 'w-full rounded-md border border-line bg-surface-alt/60 px-2.5 py-1.5 font-mono text-[12px] text-ink outline-none focus:border-brand'
  return (
    <div className="animate-slide-in flex flex-col gap-3 border-b border-line px-3.5 py-3">
      <div className="flex gap-1.5" role="radiogroup" aria-label="Where the assistant runs">
        {(['server', 'custom'] as const).map((mode) => (
          <button
            key={mode}
            type="button"
            role="radio"
            aria-checked={draft.mode === mode}
            onClick={() => setDraft({ ...draft, mode })}
            className={`press flex-1 rounded-lg px-2.5 py-1.5 text-[12px] font-semibold ring-1 ring-inset ${draft.mode === mode ? 'bg-brand-soft text-ink ring-brand-ring' : 'text-muted ring-line hover:text-ink'}`}
          >
            {mode === 'server' ? 'Arena.vie server' : 'My own key'}
          </button>
        ))}
      </div>
      {draft.mode === 'server' ? (
        <p className="text-[12px] leading-[1.5] text-muted">Uses the site's key when the server has one. Needs a signed in account.</p>
      ) : (
        <>
          <label className="flex flex-col gap-1 text-[11.5px] font-semibold text-ink-soft">
            Endpoint (OpenAI compatible)
            <input className={field} value={draft.baseUrl} onChange={(event) => setDraft({ ...draft, baseUrl: event.target.value })} spellCheck={false} />
          </label>
          <label className="flex flex-col gap-1 text-[11.5px] font-semibold text-ink-soft">
            API key
            <input
              className={field}
              type="password"
              value={draft.apiKey}
              onChange={(event) => setDraft({ ...draft, apiKey: event.target.value })}
              placeholder="sk-or-..."
              autoComplete="off"
              spellCheck={false}
            />
          </label>
          <label className="flex flex-col gap-1 text-[11.5px] font-semibold text-ink-soft">
            Model
            <input
              className={field}
              value={draft.model}
              onChange={(event) => setDraft({ ...draft, model: event.target.value })}
              placeholder="openrouter/auto"
              spellCheck={false}
            />
          </label>
          <p className="text-[11.5px] leading-[1.5] text-muted">
            The key stays in this browser and goes only to that endpoint. OpenRouter has free models (ids ending in <code>:free</code>).
          </p>
        </>
      )}
      <div className="flex justify-end gap-1.5">
        <button type="button" onClick={onCancel} className="press rounded-md px-2.5 py-1 text-[12px] font-semibold text-muted hover:text-ink">
          Cancel
        </button>
        <button type="button" onClick={() => onSave(draft)} className="btn-amber press h-7 px-3 text-[12px]">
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
 * with every write waiting for your Accept.
 */
export function AssistantPanel({
  slug,
  title,
  files,
  tabs,
  signedIn,
  workspace,
}: {
  slug: string
  title: string
  files: Files
  /** Files open in the editor, the ones shared by default. */
  tabs: string[]
  signedIn: boolean
  workspace: AgentWorkspace
}) {
  const [messages, setMessages] = useState<AssistMessage[]>(() => loadChat(slug))
  const [input, setInput] = useState('')
  const [partial, setPartial] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [model, setModel] = useState('')
  const [settings, setSettings] = useState<AiSettings>(loadAiSettings)
  const [editingSettings, setEditingSettings] = useState(false)
  const [share, setShare] = useState<Share>('open')
  const [confirmClear, setConfirmClear] = useState(false)
  const [mode, setMode] = useState<Mode>(loadMode)
  const [agentClears, setAgentClears] = useState(0)
  const abort = useRef<AbortController | null>(null)
  const scroller = useRef<HTMLDivElement>(null)

  useEffect(() => saveChat(slug, messages), [messages, slug])
  useEffect(() => () => abort.current?.abort(), [])

  useEffect(() => {
    const box = scroller.current
    if (box) box.scrollTop = box.scrollHeight
  }, [messages, partial])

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

  const send = async (text: string) => {
    const content = text.trim()
    if (!content || busy || blocked || tooBig) return
    const history = [...messages, { role: 'user' as const, content: content.slice(0, ASSIST_LIMITS.messageChars) }]
    setMessages(history)
    setInput('')
    setError('')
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
      setMessages((current) => [...current, { role: 'assistant', content: answer.text }])
    } catch (caught) {
      if (controller.signal.aborted) {
        // Keep what arrived before Stop, so a long answer is not lost.
        if (streamed) setMessages((current) => [...current, { role: 'assistant', content: `${streamed}\n\n*(stopped)*` }])
      } else {
        setError(caught instanceof Error ? caught.message : String(caught))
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
    setError('')
  }

  const pickMode = (next: Mode) => {
    setMode(next)
    try {
      localStorage.setItem(MODE_KEY, next)
    } catch {
      /* Blocked. The choice lasts for this visit. */
    }
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex h-9 shrink-0 items-center gap-2 border-b border-line px-3">
        <svg viewBox="0 0 16 16" className="h-4 w-4 shrink-0 text-brand" fill="none" aria-hidden>
          <path d="M8 1.8 9.4 6.6 14.2 8 9.4 9.4 8 14.2 6.6 9.4 1.8 8l4.8-1.4L8 1.8Z" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
        </svg>
        <div className="flex rounded-md bg-surface-alt p-0.5" role="tablist" aria-label="Assistant mode">
          {(['chat', 'agent'] as const).map((value) => (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={mode === value}
              onClick={() => pickMode(value)}
              className={`press rounded px-2 py-0.5 text-[11px] font-bold uppercase tracking-[0.06em] ${mode === value ? 'bg-surface text-ink shadow-sm' : 'text-muted hover:text-ink'}`}
              title={value === 'chat' ? 'Answers in chat. Cannot touch your files.' : 'Reads files, runs tests and proposes edits you accept.'}
            >
              {value}
            </button>
          ))}
        </div>
        {model && <span className="truncate font-mono text-[10.5px] text-muted" title={model}>{model}</span>}
        <span className="ml-auto flex items-center gap-0.5">
          {(mode === 'agent' || messages.length > 0) && (
            <button
              type="button"
              onClick={clear}
              className={`press rounded-md px-2 py-1 text-[11.5px] font-semibold ${confirmClear ? 'bg-hard/10 text-hard' : 'text-muted hover:text-ink'}`}
            >
              {confirmClear ? 'Clear chat?' : 'Clear'}
            </button>
          )}
          <button
            type="button"
            onClick={() => setEditingSettings((value) => !value)}
            className={`press grid h-7 w-7 place-items-center rounded-md ${editingSettings ? 'bg-surface-alt text-ink' : 'text-muted hover:text-ink'}`}
            title="Assistant settings"
            aria-label="Assistant settings"
          >
            <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" aria-hidden>
              <path d="M2.5 4.5h6M11.5 4.5h2M2.5 11.5h2M7.5 11.5h6" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
              <circle cx="10" cy="4.5" r="1.6" stroke="currentColor" strokeWidth="1.4" />
              <circle cx="6" cy="11.5" r="1.6" stroke="currentColor" strokeWidth="1.4" />
            </svg>
          </button>
        </span>
      </div>

      {editingSettings && (
        <Settings
          initial={settings}
          onCancel={() => setEditingSettings(false)}
          onSave={(next) => {
            setSettings(next)
            saveAiSettings(next)
            setEditingSettings(false)
            setError('')
          }}
        />
      )}

      {/* Both modes stay mounted, so switching never cuts off a run in progress. */}
      <div className={`${mode === 'agent' ? 'flex' : 'hidden'} min-h-0 flex-1 flex-col`}>
        <AgentChat
          slug={slug}
          title={title}
          workspace={workspace}
          settings={settings}
          blocked={blocked}
          onModel={setModel}
          clearSignal={agentClears}
        />
      </div>

      <div className={`${mode === 'chat' ? 'flex' : 'hidden'} min-h-0 flex-1 flex-col`}>
        <div ref={scroller} className="min-h-0 flex-1 overflow-y-auto px-3.5 py-3">
          {messages.length === 0 && !busy ? (
            <div className="flex flex-col gap-3">
              <p className="text-[12.5px] leading-[1.55] text-muted">
                It reads the files you share and answers here. It cannot edit your files or run the tests: paste what you keep, run the tests, and be ready to explain every line.
              </p>
              <div className="flex flex-col gap-1.5">
                {STARTERS.map((starter) => (
                  <button
                    key={starter}
                    type="button"
                    onClick={() => setInput(starter)}
                    className="press rounded-lg border border-line px-3 py-2 text-left text-[12.5px] text-ink-soft hover:border-brand-ring hover:bg-brand-soft/40 hover:text-ink"
                  >
                    {starter}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {messages.map((message, index) =>
                message.role === 'user' ? (
                  <div key={index} className="ml-6 self-end rounded-xl rounded-br-sm bg-brand-soft px-3 py-2 text-[13px] leading-[1.5] whitespace-pre-wrap text-ink">
                    {message.content}
                  </div>
                ) : (
                  <Answer key={index} text={message.content} />
                ),
              )}
              {busy &&
                (partial ? (
                  <Answer text={partial} />
                ) : (
                  <div className="flex items-center gap-1.5 text-[12px] text-muted">
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-brand" />
                    Thinking
                  </div>
                ))}
            </div>
          )}
          {error && (
            <p role="alert" className="mt-3 rounded-lg border border-hard/30 bg-hard/5 px-3 py-2 text-[12.5px] text-hard">
              {error}
            </p>
          )}
        </div>

        <div className="shrink-0 border-t border-line p-2.5">
          <div className="mb-1.5 flex items-center gap-1.5 text-[11px] text-muted">
            <span>Share</span>
            {(['open', 'all'] as const).map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => setShare(value)}
                aria-pressed={share === value}
                className={`press rounded-full px-2 py-0.5 font-semibold ring-1 ring-inset ${share === value ? 'bg-brand-soft text-ink ring-brand-ring' : 'ring-line hover:text-ink'}`}
              >
                {value === 'open' ? 'open tabs' : 'every file'}
              </button>
            ))}
            <span className={`ml-auto font-mono ${tooBig ? 'text-hard' : ''}`} title={Object.keys(shared).join('\n')}>
              {Object.keys(shared).length} files, {Math.ceil(sharedChars / 1000)}k chars
            </span>
          </div>
          {blocked ? (
            <button
              type="button"
              onClick={() => setEditingSettings(true)}
              className="press w-full rounded-lg border border-dashed border-line px-3 py-2.5 text-left text-[12.5px] text-muted hover:text-ink"
            >
              {blocked}
            </button>
          ) : (
            <div className="flex items-end gap-1.5">
              <textarea
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
                    event.preventDefault()
                    void send(input)
                  }
                }}
                rows={2}
                placeholder={tooBig ? 'Too much shared. Switch to open tabs.' : 'Ask the assistant (Enter to send)'}
                className="min-h-[2.5rem] flex-1 resize-none rounded-lg border border-line bg-surface-alt/60 px-2.5 py-2 text-[13px] leading-[1.45] text-ink outline-none placeholder:text-muted focus:border-brand"
              />
              {busy ? (
                <button type="button" onClick={() => abort.current?.abort()} className="btn-outline press h-9 px-3 text-[12px]">
                  Stop
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => void send(input)}
                  disabled={!input.trim() || tooBig}
                  className="btn-amber press h-9 px-3 text-[12px]"
                >
                  Send
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
