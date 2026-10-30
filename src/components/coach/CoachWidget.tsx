import { useEffect, useMemo, useRef, useState } from 'react'
import type { KeyboardEvent, MouseEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Marked } from 'marked'
import { aiReadiness, loadAiSettings, loadChat, saveChat, streamAssist } from '../../lib/ai/assistant'
import type { AssistMessage } from '../../lib/ai/assistant'
import { coachRequest, coachScope } from '../../lib/ai/coach'
import { useAuth } from '../../lib/auth'
import { usePlan } from '../../lib/plan'
import { codeBlock, escapeHtml, handleCodeCopy, highlightSource } from '../../lib/highlight'
import { Owl } from '../Owl'
import { Sparkle } from '../brand/Sparkle'

const LANGUAGE: Record<string, string> = { py: 'python', python: 'python', js: 'javascript', javascript: 'javascript', ts: 'typescript', typescript: 'typescript' }

/**
 * Markdown from a model is not trusted the way an authored statement is, so
 * raw HTML is shown as text, images as their alt text, and a link only goes to
 * a page of this site or an http(s) address. Links into the app carry a data
 * attribute so a click routes instead of reloading.
 */
const md = new Marked({
  gfm: true,
  breaks: true,
  renderer: {
    html({ text }) {
      return escapeHtml(text)
    },
    image({ text }) {
      return escapeHtml(text)
    },
    code({ text, lang }) {
      return codeBlock(highlightSource(text, LANGUAGE[(lang ?? '').toLowerCase()] ?? ''))
    },
    link({ href, tokens }) {
      const label = this.parser.parseInline(tokens)
      if (href.startsWith('/') && !href.startsWith('//')) {
        return `<a href="${escapeHtml(href)}" data-coach-link>${label}</a>`
      }
      if (/^https?:\/\//i.test(href)) {
        return `<a href="${escapeHtml(href)}" target="_blank" rel="noreferrer noopener">${label}</a>`
      }
      return label
    },
  },
})

function Markdown({ source }: { source: string }) {
  const html = useMemo(() => md.parse(source, { async: false }) as string, [source])
  return <div className="coach-md" dangerouslySetInnerHTML={{ __html: html }} />
}

const PROBLEM_STARTERS = ['Give me a small hint', 'Review my code', 'What is the time complexity?', 'What will the interviewer ask next?']
const GENERAL_STARTERS = [
  'What should I practice for a Microsoft intern loop?',
  'Pick 3 medium linked list problems for me',
  'How do multi-level simulation rounds work?',
  'Gợi ý lộ trình luyện 2 tuần cho mình',
]

function Spark({ className = '' }: { className?: string }) {
  return <Sparkle size={10} className={`text-brand ${className}`} />
}

/**
 * Ask Owl: a chat in the corner of every app page.
 *
 * On a problem it knows the statement, the unlocked levels and the solver's
 * draft, and coaches with hints before answers. Anywhere else it recommends
 * problems from the catalog and explains the site. Each problem keeps its own
 * thread, the rest of the app shares one.
 */
export function CoachWidget() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const { session } = useAuth()
  const plan = usePlan()
  const scope = useMemo(() => coachScope(pathname), [pathname])
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState<AssistMessage[]>(() => loadChat(scope.key))
  const [draft, setDraft] = useState('')
  const [streaming, setStreaming] = useState<string | null>(null)
  const [error, setError] = useState('')
  const abortRef = useRef<AbortController | null>(null)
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

  useEffect(() => {
    if (!open) return
    inputRef.current?.focus()
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  useEffect(() => () => abortRef.current?.abort(), [])

  // The rooms have their own chat and every pixel of the screen is spoken for.
  if (/^\/interview\/(?!history)[^/]+/.test(pathname)) return null

  const settings = loadAiSettings()
  const notReady = aiReadiness(settings, Boolean(session))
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
      const answer = await streamAssist(coachRequest(scope, wire), settings, (partial) => setStreaming(partial), controller.signal)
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

  const starters = scope.problem ? PROBLEM_STARTERS : GENERAL_STARTERS

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="coach-launcher press" aria-label="Ask Owl, the study coach" title="Ask Owl">
        <span className="coach-launcher-ring" aria-hidden="true" />
        <Owl mood="idea" size={40} motion="none" eager className="relative max-w-none" />
        <Spark className="absolute -top-0.5 right-0" />
      </button>
    )
  }

  return (
    <section role="dialog" aria-label="Ask Owl" className="coach-panel animate-pop-in">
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
            {scope.problem ? `Coaching you on ${scope.label}` : 'Your study coach for every round'}
          </div>
        </div>
        {messages.length > 0 && (
          <button type="button" onClick={clear} className="coach-icon" aria-label="Start a new chat" title="New chat">
            <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden>
              <path d="M2.5 8a5.5 5.5 0 1 0 1.6-3.9M2.5 2.5v2.8h2.8" />
            </svg>
          </button>
        )}
        <button type="button" onClick={() => setOpen(false)} className="coach-icon" aria-label="Close" title="Close (Esc)">
          <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden>
            <path d="M4 4l8 8M12 4l-8 8" />
          </svg>
        </button>
      </header>

      <div ref={listRef} className="coach-body" onClick={onBodyClick}>
        {messages.length === 0 && !busy && (
          <div className="coach-empty">
            <Owl mood={scope.problem ? 'thinking' : 'wink'} size={72} motion="pop" eager className="mx-auto" />
            <p className="mt-2 text-center text-[14px] font-bold text-ink">
              {scope.problem ? 'Stuck? Ask me for a nudge.' : 'Hi, I am Owl.'}
            </p>
            <p className="mx-auto mt-1 max-w-[17rem] text-center text-[12.5px] leading-5 text-muted">
              {scope.problem
                ? 'I can see the statement and your code. I give hints before answers, so you still learn it.'
                : 'Ask what to practice, how a round works, or for a plan before your loop.'}
            </p>
            {!locked && !notReady && (
              <div className="mt-4 flex flex-col gap-1.5">
                {starters.map((starter) => (
                  <button key={starter} type="button" onClick={() => void send(starter)} className="coach-starter">
                    {starter}
                  </button>
                ))}
              </div>
            )}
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
              <span className="coach-typing" aria-label="Owl is thinking">
                <i />
                <i />
                <i />
              </span>
            )}
          </div>
        )}

        {error && <p className="coach-error">{error}</p>}
      </div>

      {locked ? (
        <div className="coach-gate">
          <p className="text-[12.5px] leading-5 text-ink-soft">Ask Owl is part of VIP, along with every locked track.</p>
          <Link to="/vip" onClick={() => setOpen(false)} className="btn-amber press h-9 px-3.5 text-[13px]">
            Unlock VIP
          </Link>
        </div>
      ) : notReady ? (
        <div className="coach-gate">
          <p className="text-[12.5px] leading-5 text-ink-soft">{notReady}</p>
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
            placeholder={scope.problem ? 'Ask about this problem...' : 'Ask Owl anything...'}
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
