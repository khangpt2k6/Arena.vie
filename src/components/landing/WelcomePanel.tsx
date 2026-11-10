import { useEffect, useRef, useState } from 'react'
import type { KeyboardEvent, MouseEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { aiReadiness, loadAiSettings, streamAssist } from '../../lib/ai/assistant'
import { track } from '../../lib/analytics'
import { useAuth } from '../../lib/auth'
import { handleCodeCopy } from '../../lib/highlight'
import { usePlan } from '../../lib/plan'
import { useReducedMotion } from '../../hooks/useReducedMotion'
import { Markdown } from '../coach/Markdown'
import { Owl } from '../Owl'
import { FALLBACK, GREETING, route } from './welcomeAgent'
import type { WelcomeAction, WelcomeReply } from './welcomeAgent'

interface Message {
  role: 'user' | 'bot'
  text: string
  actions?: WelcomeAction[]
  suggestions?: string[]
  /** Who answered: the router and its intent, or the model's name. */
  via?: string
}

const STORE_KEY = 'oop-arena.welcome-chat.v1'

function fromReply(reply: WelcomeReply, via: string): Message {
  return { role: 'bot', text: reply.text, actions: reply.actions, suggestions: reply.suggestions, via }
}

const OPENING: Message[] = [fromReply(GREETING, 'router')]

function load(): Message[] {
  try {
    const parsed = JSON.parse(sessionStorage.getItem(STORE_KEY) ?? 'null') as unknown
    if (Array.isArray(parsed) && parsed.length && parsed.every((entry) => typeof entry?.text === 'string')) return parsed as Message[]
  } catch {
    // Unreadable or blocked. Start fresh.
  }
  return OPENING
}

function save(messages: Message[]): void {
  try {
    sessionStorage.setItem(STORE_KEY, JSON.stringify(messages.slice(-40)))
  } catch {
    // The chat still works, it just will not survive a reload.
  }
}

/** A beat before a router answer, so it reads as a reply rather than a page swap. */
function thinkingMs(text: string, reduced: boolean): number {
  return reduced ? 0 : Math.min(900, 380 + text.length * 4)
}

/**
 * The welcome chat on the landing page.
 *
 * Every message goes to the intent router first (welcomeAgent.ts). A
 * confident match answers at once, with buttons that act on the page. When
 * the router is unsure and the visitor can use the model (signed in with VIP,
 * or their own key from the app's settings), the question goes to Owl's model
 * through the same `coach` pipe the app uses, with the catalog as context.
 * Otherwise the visitor gets a short menu. Each answer says which path it
 * took, which doubles as a small demo of the routing.
 */
export default function WelcomePanel({ onClose, prompt, nonce }: { onClose: () => void; prompt?: string; nonce: number }) {
  const navigate = useNavigate()
  const reduced = useReducedMotion()
  const { session } = useAuth()
  const plan = usePlan()
  const [messages, setMessages] = useState<Message[]>(load)
  const [draft, setDraft] = useState('')
  const [busy, setBusy] = useState(false)
  const [streaming, setStreaming] = useState('')
  const abortRef = useRef<AbortController | null>(null)
  const timerRef = useRef<number | null>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const sentNonce = useRef(0)
  const messagesRef = useRef(messages)
  messagesRef.current = messages

  const settings = loadAiSettings()
  const modelReady =
    aiReadiness(settings, Boolean(session)) === null && (settings.mode === 'custom' || plan.vip || plan.admin)

  const commit = (next: Message[]) => {
    messagesRef.current = next
    setMessages(next)
    save(next)
  }

  useEffect(() => {
    inputRef.current?.focus()
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      abortRef.current?.abort()
      if (timerRef.current) window.clearTimeout(timerRef.current)
    }
  }, [onClose])

  useEffect(() => {
    const list = listRef.current
    if (list) list.scrollTop = list.scrollHeight
  }, [messages, streaming, busy])

  const askModel = async (history: Message[]): Promise<Message> => {
    const { coachRequest, coachScope } = await import('../../lib/ai/coach')
    const wire = history
      .slice(-12)
      .map((message) => ({ role: message.role === 'user' ? ('user' as const) : ('assistant' as const), content: message.text }))
    // The opening greeting is the router's, not the model's; a thread has to start with the visitor.
    while (wire.length && wire[0].role === 'assistant') wire.shift()
    const controller = new AbortController()
    abortRef.current = controller
    try {
      const answer = await streamAssist(coachRequest(coachScope('/'), wire), settings, setStreaming, controller.signal)
      return { role: 'bot', text: answer.text, via: answer.model || 'model' }
    } finally {
      if (abortRef.current === controller) abortRef.current = null
      setStreaming('')
    }
  }

  const send = async (text: string) => {
    const content = text.trim().slice(0, 2000)
    if (!content || busy) return
    const history = [...messagesRef.current, { role: 'user' as const, text: content }]
    commit(history)
    setDraft('')
    setBusy(true)

    const routed = route(content)
    track('welcome_message', { intent: routed?.reply.intent ?? (modelReady ? 'model' : 'fallback') })

    if (routed || !modelReady) {
      const reply = routed ? fromReply(routed.reply, `router · ${routed.reply.intent}`) : fromReply(FALLBACK, 'router · no match')
      timerRef.current = window.setTimeout(() => {
        commit([...history, reply])
        setBusy(false)
      }, thinkingMs(content, reduced))
      return
    }

    try {
      commit([...history, await askModel(history)])
    } catch (caught) {
      const aborted = caught instanceof DOMException && caught.name === 'AbortError'
      if (!aborted) {
        const reason = caught instanceof Error ? caught.message : String(caught)
        commit([...history, { ...fromReply(FALLBACK, 'router · model unavailable'), text: `The model did not answer (${reason}). Here is what I can help with right away:` }])
      }
    } finally {
      setBusy(false)
    }
  }

  // A section of the page asked for this prompt. Once per request, StrictMode included.
  useEffect(() => {
    if (!prompt || nonce === 0 || sentNonce.current === nonce) return
    sentNonce.current = nonce
    void send(prompt)
    // send reads the latest thread through a ref, so it is safe to leave out of the deps.
  }, [nonce, prompt])

  const act = (action: WelcomeAction) => {
    track('welcome_action', { to: action.to })
    if (action.to.startsWith('#')) {
      document.querySelector(action.to)?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' })
      // On a phone the panel covers the section it just scrolled to.
      if (window.matchMedia('(max-width: 640px)').matches) onClose()
      return
    }
    navigate(action.to)
  }

  const onBodyClick = (event: MouseEvent<HTMLDivElement>) => {
    if (handleCodeCopy(event.target)) return
    const link = event.target instanceof Element ? event.target.closest('a[data-coach-link]') : null
    if (link) {
      event.preventDefault()
      navigate(link.getAttribute('href') ?? '/problems')
    }
  }

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault()
      void send(draft)
    }
  }

  const restart = () => {
    abortRef.current?.abort()
    if (timerRef.current) window.clearTimeout(timerRef.current)
    setBusy(false)
    commit(OPENING)
  }

  const last = messages[messages.length - 1]

  return (
    <section role="dialog" aria-label="Chat with Owl" className="coach-panel animate-pop-in">
      <header className="coach-head">
        <span className="coach-avatar" aria-hidden="true">
          <Owl mood={busy ? 'thinking' : 'idea'} size={34} motion="none" eager className="max-w-none" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 text-[14px] font-bold text-ink">
            Owl
            <span className="coach-beta">agent</span>
          </div>
          <div className="flex items-center gap-1.5 truncate text-[11.5px] text-muted">
            <span aria-hidden="true" className="l-online" />
            Interview prep agent
          </div>
        </div>
        {messages.length > 1 && (
          <button type="button" onClick={restart} className="coach-icon" aria-label="Start a new chat" title="New chat">
            <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden>
              <path d="M2.5 8a5.5 5.5 0 1 0 1.6-3.9M2.5 2.5v2.8h2.8" />
            </svg>
          </button>
        )}
        <button type="button" onClick={onClose} className="coach-icon" aria-label="Close" title="Close (Esc)">
          <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden>
            <path d="M4 4l8 8M12 4l-8 8" />
          </svg>
        </button>
      </header>

      <div ref={listRef} className="coach-body" onClick={onBodyClick} aria-live="polite">
        {messages.map((message, index) =>
          message.role === 'user' ? (
            <div key={index} className="coach-user">
              {message.text}
            </div>
          ) : (
            <div key={index} className="grid gap-1.5">
              <div className="coach-bot">
                <Markdown source={message.text} />
                {message.actions && message.actions.length > 0 && (
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {message.actions.map((action) => (
                      <button key={action.to + action.label} type="button" className="l-bot-action" onClick={() => act(action)}>
                        {action.label}
                        <span aria-hidden="true">{action.to.startsWith('#') ? '↓' : '→'}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
              {message.via && <span className="l-bot-via">via {message.via}</span>}
            </div>
          ),
        )}

        {busy && (
          <div className="coach-bot">
            {streaming ? (
              <Markdown source={streaming} />
            ) : (
              <span className="coach-typing" aria-label="Owl is typing">
                <i />
                <i />
                <i />
              </span>
            )}
          </div>
        )}

        {!busy && last?.role === 'bot' && last.suggestions && last.suggestions.length > 0 && (
          <div className="flex flex-col gap-1.5">
            {last.suggestions.map((suggestion) => (
              <button key={suggestion} type="button" onClick={() => void send(suggestion)} className="coach-starter">
                {suggestion}
              </button>
            ))}
          </div>
        )}
      </div>

      <form
        className="coach-composer l-bot-composer"
        onSubmit={(event) => {
          event.preventDefault()
          void send(draft)
        }}
      >
        <div className="flex items-end gap-2">
          <textarea
            ref={inputRef}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={onKeyDown}
            rows={1}
            maxLength={2000}
            placeholder="Ask about the AI round, a plan, anything..."
            className="coach-input"
            aria-label="Message Owl"
          />
          {busy && streaming !== '' ? (
            <button type="button" onClick={() => abortRef.current?.abort()} className="coach-send" aria-label="Stop">
              <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="currentColor" aria-hidden>
                <rect x="4" y="4" width="8" height="8" rx="1.5" />
              </svg>
            </button>
          ) : (
            <button type="submit" disabled={!draft.trim() || busy} className="coach-send" aria-label="Send">
              <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M8 13V3M3.5 7.5L8 3l4.5 4.5" />
              </svg>
            </button>
          )}
        </div>
        <p className="px-1 text-[10.5px] leading-4 text-muted">
          {modelReady
            ? 'Common questions are answered instantly; open ones go to the model.'
            : 'Common questions are answered instantly. Sign in with VIP for open questions.'}
        </p>
      </form>
    </section>
  )
}
