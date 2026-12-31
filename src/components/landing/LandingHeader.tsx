import { Suspense, lazy, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ThemeToggle } from '../ThemeToggle'
import { track } from '../../lib/analytics'
import { isSupabaseConfigured } from '../../lib/backend'
import { LandingLockup } from './LandingLockup'

const AccountMenu = lazy(() => import('../AccountMenu').then((module) => ({ default: module.AccountMenu })))

const ANCHORS = [
  { href: '#merge', label: 'Merge queue' },
  { href: '#ai-round', label: 'AI round' },
  { href: '#review', label: 'The review' },
  { href: '#rounds', label: 'Interview stages' },
  { href: '#loops', label: 'Loops' },
]

/**
 * The landing page's own header, in place of the app navbar.
 *
 * A visitor here has not decided to practice yet, so the bar offers the page
 * (anchors to its sections) and one way in, rather than the app's own
 * destinations. The anchors drop off below lg; the call to action never does.
 *
 * The bar is solid and sits above the hero, never over it. `solid` only
 * draws the hairline under it once the page has scrolled.
 *
 * Sign in is the app's own AccountMenu, so signing in here is the same flow
 * as everywhere else. Without Supabase there is nothing to sign in to and it
 * is left out rather than showing the navbar's "Saved locally" note.
 */
export function LandingHeader() {
  const [solid, setSolid] = useState(false)
  // The menu brings the Supabase client, so it waits for the first paint. It is also not in the HTML the build writes.
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])

  useEffect(() => {
    const update = () => setSolid(window.scrollY > 4)
    update()
    window.addEventListener('scroll', update, { passive: true })
    return () => window.removeEventListener('scroll', update)
  }, [])

  return (
    <header className="landing-header" data-solid={solid}>
      <div className="l-wrap flex h-[68px] items-center gap-3 sm:gap-4 xl:gap-6">
        <Link to="/" aria-label="Arena.vie home" className="shrink-0 rounded-md">
          <LandingLockup />
        </Link>

        <nav aria-label="Sections" className="hidden items-center lg:flex">
          {ANCHORS.map((anchor) => (
            <a key={anchor.href} href={anchor.href} className="l-navlink">
              {anchor.label}
            </a>
          ))}
        </nav>

        <div className="ml-auto flex shrink-0 items-center gap-2 sm:gap-3">
          <ThemeToggle />
          {isSupabaseConfigured && (
            <span className="hidden sm:block">
              {mounted ? (
                <Suspense fallback={<span className="block h-9 w-9" />}>
                  <AccountMenu />
                </Suspense>
              ) : (
                <span className="block h-9 w-9" />
              )}
            </span>
          )}
          <Link
            to="/problems"
            className="l-cta l-cta-sm"
            onClick={() => track('landing_cta', { cta: 'header_start' })}
          >
            <span className="sm:hidden">Start</span>
            <span className="hidden sm:inline">Get started</span>
          </Link>
        </div>
      </div>
    </header>
  )
}
