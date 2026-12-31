import { Suspense, lazy, useEffect, useState } from 'react'
import { track } from '../../lib/analytics'
import { Owl } from '../Owl'
import { onOwlOpen } from './owlBus'

// The panel, its router and the markdown renderer load on first use, so the
// landing page's first paint only carries the launcher.
const loadPanel = () => import('./WelcomePanel')
const WelcomePanel = lazy(loadPanel)

/** Dismissed for this tab only; a new visit gets the hello again. */
const TEASER_KEY = 'oop-arena.welcome-teaser'
/** How far down the page, in screens, before the hello may show: past the pull request to merge (MergeThis). */
const TEASER_AFTER = 2.2
/** Then it leaves by itself, so it never sits on what is being read. */
const TEASER_FOR_MS = 7000

function teaserDismissed(): boolean {
  try {
    return sessionStorage.getItem(TEASER_KEY) === 'off'
  } catch {
    return false
  }
}

function dismissTeaser(): void {
  try {
    sessionStorage.setItem(TEASER_KEY, 'off')
  } catch {
    // Blocked storage only means the hello may come back on the next visit.
  }
}

/**
 * Owl's welcome on the landing page: a launcher in the corner, a one line
 * hello once the visitor is past the first two sections, and the chat itself on a click or when a section asks for it
 * (owlBus). The hello never opens the panel on
 * its own; a visitor who came to read is left to read.
 */
export function WelcomeBot() {
  const [open, setOpen] = useState(false)
  const [teaser, setTeaser] = useState(false)
  // A prompt a section asked to send, and a counter so the same prompt twice still sends twice.
  const [request, setRequest] = useState<{ prompt?: string; nonce: number }>({ nonce: 0 })

  useEffect(() => {
    if (teaserDismissed()) return
    const check = () => {
      if (window.scrollY < window.innerHeight * TEASER_AFTER) return
      window.removeEventListener('scroll', check)
      // Dismissed meanwhile, by opening the chat from a button.
      if (teaserDismissed()) return
      setTeaser(true)
      void loadPanel()
    }
    window.addEventListener('scroll', check, { passive: true })
    check()
    return () => window.removeEventListener('scroll', check)
  }, [])

  useEffect(() => {
    if (!teaser) return
    const timer = window.setTimeout(() => {
      setTeaser(false)
      dismissTeaser()
    }, TEASER_FOR_MS)
    return () => window.clearTimeout(timer)
  }, [teaser])

  useEffect(
    () =>
      onOwlOpen(({ prompt }) => {
        setOpen(true)
        setTeaser(false)
        dismissTeaser()
        setRequest((was) => ({ prompt, nonce: was.nonce + 1 }))
      }),
    [],
  )

  const show = (source: string) => {
    track('welcome_open', { source })
    setOpen(true)
    setTeaser(false)
    dismissTeaser()
  }

  if (open) {
    return (
      <Suspense
        fallback={
          <div className="coach-panel grid place-items-center" role="status" aria-label="Loading Owl">
            <Owl mood="coffee" size={72} motion="bob" eager />
          </div>
        }
      >
        <WelcomePanel onClose={() => setOpen(false)} prompt={request.prompt} nonce={request.nonce} />
      </Suspense>
    )
  }

  return (
    <>
      {teaser && (
        // Not on a phone, where it covers what is being read.
        <div className="l-teaser animate-pop-in max-sm:hidden" role="status">
          <button type="button" className="l-teaser-body" onClick={() => show('teaser')}>
            <span className="block text-[13.5px] font-semibold text-ink">Hello, I'm Owl.</span>
            <span className="mt-0.5 block text-[12.5px] leading-5 text-ink-soft">
              Ask me about AI-assisted coding interviews.
            </span>
          </button>
          <button
            type="button"
            className="coach-icon absolute right-1 top-1 h-6 w-6"
            aria-label="Dismiss"
            onClick={() => {
              setTeaser(false)
              dismissTeaser()
            }}
          >
            <svg viewBox="0 0 16 16" width="11" height="11" fill="none" aria-hidden>
              <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          </button>
        </div>
      )}
      <button
        type="button"
        onClick={() => show('launcher')}
        onPointerEnter={() => void loadPanel()}
        onFocus={() => void loadPanel()}
        className="coach-launcher press"
        aria-label="Chat with Owl, the AI prep assistant"
        title="Chat with Owl"
      >
        <Owl mood="wink" size={40} motion="none" eager className="relative max-w-none" />
      </button>
    </>
  )
}
