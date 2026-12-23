import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { AccountMenu } from '../AccountMenu'
import { ThemeToggle } from '../ThemeToggle'
import { track } from '../../lib/analytics'
import { isSupabaseConfigured } from '../../lib/supabase'
import { LandingLockup } from './LandingLockup'

const ANCHORS = [
  { href: '#ai-round', label: 'Assessment' },
  { href: '#agent', label: 'AI Prep Assistant' },
  { href: '#stack', label: 'Our Technology' },
  { href: '#rounds', label: 'Interview Stages' },
  { href: '#pro', label: 'Pricing' },
]

/**
 * The landing page's own header, in place of the app navbar.
 *
 * A visitor here has not decided to practice yet, so the bar offers the page
 * (anchors to its sections) and one way in, rather than the app's six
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
              <AccountMenu />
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
