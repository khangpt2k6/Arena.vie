import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { AccountMenu } from '../AccountMenu'
import { ThemeToggle } from '../ThemeToggle'
import { track } from '../../lib/analytics'
import { isSupabaseConfigured } from '../../lib/supabase'
import { LandingLockup } from './LandingLockup'
import { ArrowRight } from './icons'

const ANCHORS = [
  { href: '#ai-round', label: 'AI round' },
  { href: '#agent', label: 'Prep agent' },
  { href: '#stack', label: 'Under the hood' },
  { href: '#rounds', label: 'All rounds' },
  { href: '#pro', label: 'Pricing' },
]

/**
 * The landing page's own header, in place of the app navbar.
 *
 * A visitor here has not decided to practice yet, so the bar offers the page
 * (anchors to its sections) and one way in, rather than the app's six
 * destinations. The anchors drop off below lg; the call to action never does.
 *
 * Sign in is the app's own AccountMenu, so signing in here is the same flow
 * as everywhere else. Without Supabase there is nothing to sign in to and it
 * is left out rather than showing the navbar's "Saved locally" note.
 */
export function LandingHeader() {
  const [solid, setSolid] = useState(false)

  useEffect(() => {
    const update = () => setSolid(window.scrollY > 12)
    update()
    window.addEventListener('scroll', update, { passive: true })
    return () => window.removeEventListener('scroll', update)
  }, [])

  return (
    <header className="landing-header" data-solid={solid}>
      <div className="mx-auto flex h-16 max-w-[1200px] items-center gap-3 px-4 sm:gap-5 sm:px-6">
        <Link
          to="/"
          aria-label="Arena.vie home"
          className="shrink-0 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-sky"
        >
          <LandingLockup tone="night" />
        </Link>

        <nav aria-label="Sections" className="hidden items-center gap-0.5 lg:flex">
          {ANCHORS.map((anchor) => (
            <a key={anchor.href} href={anchor.href} className="l-navlink">
              {anchor.label}
            </a>
          ))}
        </nav>

        <div className="ml-auto flex shrink-0 items-center gap-2">
          <ThemeToggle />
          {isSupabaseConfigured && (
            <span className="hidden sm:block">
              <AccountMenu />
            </span>
          )}
          <Link
            to="/problems"
            className="l-cta l-cta-sm"
            onClick={() => track('landing_cta', { cta: 'header_start' })}
          >
            <span className="sm:hidden">Practice</span>
            <span className="hidden sm:inline">Start practicing</span>
            <ArrowRight />
          </Link>
        </div>
      </div>
    </header>
  )
}
