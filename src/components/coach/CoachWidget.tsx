import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react'
import type { KeyboardEvent, MouseEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { aiReadiness, loadAiSettings, loadChat, saveAiSettings, saveChat, streamAssist } from '../../lib/ai/assistant'
import type { AiSettings, AssistMessage } from '../../lib/ai/assistant'
import { coachRequest, coachScope } from '../../lib/ai/coach'
import { useAuth } from '../../lib/auth'
import { usePlan } from '../../lib/plan'
import { openSignIn } from '../../lib/signIn'
import { isSupabaseConfigured } from '../../lib/supabase'
import { handleCodeCopy } from '../../lib/highlight'
import { route } from '../landing/welcomeAgent'
import { Thinking } from '../ai/Thinking'
import { Markdown } from './Markdown'
import { Owl } from '../Owl'
import { owlAway, setOwlOpen, useOwlOpen } from './owl'

const ModelSettings = lazy(() => import('../ai/ModelSettings').then((module) => ({ default: module.ModelSettings })))

const PROBLEM_STARTERS = ['Give me a small hint', 'Review my code', 'What is the time complexity?', 'What will the interviewer ask next?']
const GENERAL_STARTERS = [
  'How do AI-assisted coding rounds work, and how are they graded?',
  'Plan two weeks of prep for an AI-allowed loop',
  'Pick an AI round for me to start with',
  'Gợi ý lộ trình luyện 2 tuần cho mình',
]

/** What somebody without an account can ask: the landing's router has the answers written down. */
const GUEST_STARTERS = ['What is an AI-assisted interview?', 'Which round should I start with?', 'How is it scored?']

/** The router's answer to one of them. Its buttons that lead to a page become links. */
function prepared(question: string): string {
  const reply = route(question)?.reply
  const links = (reply?.actions ?? []).filter((action) => action.to.startsWith('/')).map((action) => `[${action.label}](${action.to})`)
  return [reply?.text ?? '', ...links].join('\n\n')
}

/**
 * Ask Owl, the prep agent: a chat beside every app page.
 *
 * On a problem it knows the statement, the unlocked levels and the solver's
 * draft, and coaches with hints before answers. Anywhere else it recommends
 * problems from the catalog and explains the site. Each problem keeps its own
 * thread, the rest of the app shares one. A guest gets the prepared answers.
 *
 * It opens from the corner, or where the corner is taken from AskOwl.
 */
export function CoachWidget() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const { session } = useAuth()
  const signedIn = Boolean(session)
  const plan = usePlan()
  const scope = useMemo(() => coachScope(pathname), [pathname])
  const away = owlAway(pathname)
  const open = useOwlOpen() && !away
  const [messages, setMessages] = useState<AssistMessage[]>(() => loadChat(scope.key))
  const [draft, setDraft] = useState('')
  const [streaming, setStreaming] = useState<string | null>(null)
  const [error, setError] = useState('')
  /** Which side of the settings is up, or false. */
  const [setup, setSetup] = useState<AiSettings['mode'] | false>(false)
  const abortRef = useRef<AbortController | null>(null)
  const cornerRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)

  // A new page is a new thread. Whatever was being written for the old one stops.
  useEffect(() => {
    abortRef.current?.abort()
    setMessages(loadChat(scope.key))
    setStreaming(null)
    setError('')
  }, [scope.key])

  useEffect(() => {
    const list = listRef.current
    if (list) list.scrollTop = list.scrollHeight
  }, [messages, streaming, open])

  // The focus comes in with the panel and goes back to the launcher it was
  // opened from. The one in the corner is off the page while the panel is
  // open, which leaves the focus on the body, and a new button after. Signing
  // in takes the pressed button away, so then it comes in again, to the chat.
  useEffect(() => {
    if (!open) return
    const launcher = document.activeElement
    ;(inputRef.current ?? panelRef.current)?.focus()
    return () => {
      const back = launcher === document.body ? cornerRef.current : launcher
      if (back instanceof HTMLElement) back.focus()
    }
  }, [open, signedIn])

  useEffect(() => {
    if (away) setOwlOpen(false)
  }, [away])

  useEffect(() => () => abortRef.current?.abort(), [])

  if (away) return null

  const settings = loadAiSettings()
  const guest = isSupabaseConfigured && settings.mode === 'server' && !signedIn
  const problem = guest ? undefined : scope.problem
  const notReady = aiReadiness(settings, signedIn)
  const locked = settings.mode === 'server' && plan.status === 'ready' && !plan.vip && !plan.admin
  const busy = streaming !== null

  const send = async (text: string) => {
    const content = text.trim()
    if (!content || busy || notReady || locked) return
    const next: AssistMessage[] = [...messages, { role: 'user', content, at: Date.now() }]
    setMessages(next)
    saveChat(scope.key, next)
    setDraft('')
    setError('')
    setStreaming('')
    const controller = new AbortController()
    abortRef.current = controller
    const started = Date.now()
    try {
      const wire = next.slice(-20).map(({ role, content: body }) => ({ role, content: body }))
      const answer = await streamAssist(await coachRequest(scope, wire), settings, (partial) => setStreaming(partial), controller.signal)
      const done: AssistMessage[] = [...next, { role: 'assistant', content: answer.text, at: Date.now(), ms: Date.now() - started }]
      setMessages(done)
      saveChat(scope.key, done)
    } catch (caught) {
      if (!controller.signal.aborted) setError(caught instanceof Error ? caught.message : String(caught))
    } finally {
      if (abortRef.current === controller) abortRef.current = null
      setStreaming(null)
    }
  }

  const answerGuest = (question: string) => {
    const now = Date.now()
    const next: AssistMessage[] = [
      ...messages,
      { role: 'user', content: question, at: now },
      { role: 'assistant', content: prepared(question), at: now },
    ]
    setMessages(next)
    saveChat(scope.key, next)
    // The button that was pressed is gone.
    panelRef.current?.focus()
  }

  const stop = () => abortRef.current?.abort()

  const clear = () => {
    stop()
    setMessages([])
    saveChat(scope.key, [])
    setError('')
  }

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault()
      void send(draft)
    }
  }

  const onBodyClick = (event: MouseEvent<HTMLDivElement>) => {
    if (handleCodeCopy(event.target)) return
    const link = event.target instanceof Element ? event.target.closest('a[data-coach-link]') : null
    if (link) {
      event.preventDefault()
      navigate(link.getAttribute('href') ?? '/problems')
    }
  }

  const starters = guest
    ? GUEST_STARTERS.filter((question) => !messages.some((message) => message.content === question))
    : locked || notReady || messages.length > 0
      ? []
      : problem
        ? PROBLEM_STARTERS
        : GENERAL_STARTERS

  if (!open) {
    // A round has the launcher in its bar. Under xl the site header has it,
    // because there the corner is over the end of a page's rows.
    return scope.problem ? null : (
      <button
        ref={cornerRef}
        type="button"
        onClick={() => setOwlOpen(true)}
        className="coach-launcher press max-xl:hidden!"
        aria-label="Ask Owl, the interview prep agent"
        aria-haspopup="dialog"
        title="Ask Owl"
      >
        <Owl mood="idea" size={40} motion="none" eager className="max-w-none" />
      </button>
    )
  }

  return (
    <section
      ref={panelRef}
      role="dialog"
      aria-label="Ask Owl"
      tabIndex={-1}
      onKeyDown={(event) => {
        if (event.key === 'Escape') setOwlOpen(false)
      }}
      className="coach-panel animate-pop-in outline-none"
    >
      <header className="coach-head">
        <span className="coach-avatar" aria-hidden="true">
          <Owl mood="idea" size={34} motion="none" eager className="max-w-none" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 text-[14px] font-bold text-ink">
            Ask Owl
            <span className="coach-beta">beta</span>
          </div>
          <div className="truncate text-[11.5px] text-muted" title={scope.label}>
            {problem ? `Coaching you on ${scope.label}` : settings.mode === 'local' && settings.local ? `${settings.local.name}, on this computer` : 'Your interview prep agent'}
          </div>
        </div>
        {messages.length > 0 && (
          <button type="button" onClick={clear} className="coach-icon" aria-label="Start a new chat" title="New chat">
            <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden>
              <path d="M2.5 8a5.5 5.5 0 1 0 1.6-3.9M2.5 2.5v2.8h2.8" />
            </svg>
          </button>
        )}
        <button type="button" onClick={() => setSetup(setup ? false : settings.mode)} className="coach-icon" aria-label="Which model answers" aria-expanded={setup !== false} title="Which model answers">
          <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden>
            <path d="M2.5 5h6M12.5 5h1M2.5 11h1M7.5 11h6" />
            <circle cx="10.5" cy="5" r="1.8" />
            <circle cx="5.5" cy="11" r="1.8" />
          </svg>
        </button>
        <button type="button" onClick={() => setOwlOpen(false)} className="coach-icon" aria-label="Close" title="Close (Esc)">
          <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden>
            <path d="M4 4l8 8M12 4l-8 8" />
          </svg>
        </button>
      </header>

      {setup && (
        <div className="min-h-0 flex-1 overflow-y-auto bg-surface-alt pb-3">
          <Suspense fallback={null}>
            <ModelSettings
              key={setup}
              initial={settings}
              startOn={setup}
              onCancel={() => setSetup(false)}
              onSave={(next) => {
                saveAiSettings(next)
                setSetup(false)
                setError('')
              }}
            />
          </Suspense>
        </div>
      )}

      <div ref={listRef} className="coach-body" hidden={setup !== false} onClick={onBodyClick} aria-live="polite">
        {messages.length === 0 && !busy && (
          <div className="coach-empty text-center">
            <Owl mood={problem ? 'thinking' : 'wink'} size={72} motion="pop" eager />
            <p className="mt-2 text-[14px] font-bold text-ink">
              {problem ? 'Stuck? Ask me for a nudge.' : 'Hi, I am Owl.'}
            </p>
            <p className="mx-auto mt-1 max-w-[17rem] text-[12.5px] leading-5 text-muted">
              {problem
                ? 'I can see the statement and your code. I give hints before answers, so you still learn it.'
                : 'Ask how the AI-assisted round is graded, what to practice, or for a plan before your loop.'}
            </p>
          </div>
        )}

        {messages.map((message, index) =>
          message.role === 'user' ? (
            <div key={index} className="coach-user">
              {message.content}
            </div>
          ) : (
            <div key={index} className="coach-bot">
              <Markdown source={message.content} />
            </div>
          ),
        )}

        {busy && (
          <div className="coach-bot">
            {streaming ? (
              <Markdown source={streaming} />
            ) : (
              <span className="flex items-center gap-2">
                <span className="coach-typing" aria-label="Owl is thinking">
                  <i />
                  <i />
                  <i />
                </span>
                {settings.mode === 'local' && <Thinking local />}
              </span>
            )}
          </div>
        )}

        {error && <p className="coach-error">{error}</p>}

        {!busy && starters.length > 0 && (
          <div className="flex flex-col gap-1.5">
            {starters.map((starter) => (
              <button key={starter} type="button" onClick={() => (guest ? answerGuest(starter) : void send(starter))} className="coach-starter">
                {starter}
              </button>
            ))}
          </div>
        )}
      </div>

      {setup ? null : locked ? (
        <div className="coach-gate">
          <p className="text-[12.5px] leading-5 text-ink-soft">Ask Owl is part of VIP, along with every locked track.</p>
          <Link to="/vip" onClick={() => setOwlOpen(false)} className="btn-amber press h-9 px-3.5 text-[13px]">
            Unlock VIP
          </Link>
        </div>
      ) : guest ? (
        <div className="coach-gate flex-col items-stretch!">
          <p className="text-[12.5px] leading-5 text-ink-soft">Your own questions need a live model: ours with an account, or one on this computer without.</p>
          <div className="flex gap-2">
            <button type="button" onClick={() => openSignIn('Sign in to chat with Owl')} className="btn-brand press h-9 flex-1 px-3.5 text-[13px]">
              Sign in to chat
            </button>
            <button type="button" onClick={() => setSetup('local')} className="btn-outline press h-9 flex-1 px-3.5 text-[13px]">
              Run one here
            </button>
          </div>
        </div>
      ) : notReady ? (
        <div className="coach-gate">
          <p className="text-[12.5px] leading-5 text-ink-soft">{notReady}</p>
          <button type="button" onClick={() => setSetup(settings.mode)} className="btn-outline press h-9 px-3.5 text-[13px]">
            Settings
          </button>
        </div>
      ) : (
        <form
          className="coach-composer"
          onSubmit={(event) => {
            event.preventDefault()
            void send(draft)
          }}
        >
          <textarea
            ref={inputRef}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={onKeyDown}
            rows={1}
            maxLength={4000}
            placeholder={problem ? 'Ask about this problem...' : 'Ask Owl anything...'}
            className="coach-input"
            aria-label="Message Owl"
          />
          {busy ? (
            <button type="button" onClick={stop} className="coach-send" aria-label="Stop">
              <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="currentColor" aria-hidden>
                <rect x="4" y="4" width="8" height="8" rx="1.5" />
              </svg>
            </button>
          ) : (
            <button type="submit" disabled={!draft.trim()} className="coach-send" aria-label="Send">
              <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M8 13V3M3.5 7.5L8 3l4.5 4.5" />
              </svg>
            </button>
          )}
        </form>
      )}
    </section>
  )
}
