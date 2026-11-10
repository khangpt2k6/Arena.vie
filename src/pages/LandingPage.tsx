import { useEffect } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { LandingHeader } from '../components/landing/LandingHeader'
import { Hero } from '../components/landing/Hero'
import { ProofStrip } from '../components/landing/ProofStrip'
import { RoundSwitcher } from '../components/landing/RoundSwitcher'
import { AiRound } from '../components/landing/AiRound'
import { PrepAgent } from '../components/landing/PrepAgent'
import { UnderTheHood } from '../components/landing/UnderTheHood'
import { WelcomeBot } from '../components/landing/WelcomeBot'
import { MockInterviews } from '../components/landing/MockInterviews'
import { CompanyPatterns } from '../components/landing/CompanyPatterns'
import { Pricing } from '../components/landing/Pricing'
import { Faq } from '../components/landing/Faq'
import { LandingFooter } from '../components/landing/LandingFooter'
import { FinalCall } from '../components/landing/FinalCall'
import { cardLight } from '../components/landing/motion'
import '../components/landing/landing.css'

const TITLE = 'Arena.vie: practice the AI-assisted coding interview'

/**
 * The front door at `/`, for somebody arriving from a post or a link who has
 * not seen the app yet. It renders outside the app shell (App.tsx returns it
 * before the navbar), with its own header and footer, so the page has proper
 * banner, main and contentinfo landmarks.
 *
 * The problem list used to live here, and old links carry its filters as a
 * query string (`/?company=hubspot`). A visit with one of those goes on to
 * `/problems` with the query intact, replacing this entry so Back does not
 * bounce through the landing page. Campaign tags (`utm_*`) and click ids are
 * not filters: a launch post links here with them, so they stay.
 */
const NOT_FILTERS = /^(utm_[a-z]+|ref|fbclid|gclid|msclkid|twclid|li_fat_id)$/i

function hasListFilters(search: string): boolean {
  for (const key of new URLSearchParams(search).keys()) {
    if (!NOT_FILTERS.test(key)) return true
  }
  return false
}

export function LandingPage() {
  const { search } = useLocation()

  useEffect(() => {
    const before = document.title
    document.title = TITLE
    return () => {
      document.title = before
    }
  }, [])

  if (hasListFilters(search)) return <Navigate to={`/problems${search}`} replace />

  return (
    <div ref={cardLight} className="landing">
      {/* The page's stage lights: drifting aurora and film grain behind every
          section, so the sections themselves paint no ground. */}
      <div aria-hidden="true" className="l-aurora">
        <span />
        <span />
        <span />
      </div>
      <a href="#main" className="l-skip">
        Skip to content
      </a>
      <LandingHeader />
      <main id="main">
        <Hero />
        <ProofStrip />
        <AiRound />
        <PrepAgent />
        <UnderTheHood />
        <RoundSwitcher />
        <MockInterviews />
        <CompanyPatterns />
        <Pricing />
        <Faq />
        <FinalCall />
      </main>
      <LandingFooter />
      <WelcomeBot />
    </div>
  )
}
