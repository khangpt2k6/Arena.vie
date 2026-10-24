import { Link } from 'react-router-dom'
import { NOT_AFFILIATED } from './copy'
import { LandingLockup } from './LandingLockup'

const LINKS = [
  { to: '/problems', label: 'Problems' },
  { to: '/roadmap', label: 'Roadmap' },
  { to: '/interview', label: 'Interview' },
  { to: '/guide', label: 'Scoring guide' },
]

export function LandingFooter() {
  return (
    <footer className="relative overflow-hidden border-t border-line bg-surface-alt">
      <div aria-hidden="true" className="l-rings -right-48 -bottom-24" />
      <div className="relative mx-auto grid max-w-[1200px] gap-10 px-4 py-14 sm:px-6 md:grid-cols-[minmax(0,1fr)_auto] md:items-start">
        <div>
          <Link
            to="/"
            aria-label="Arena.vie home"
            className="inline-flex rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-brand"
          >
            <LandingLockup tone="paper" size="lg" />
          </Link>
          <p className="mt-4 max-w-[420px] text-[14.5px] leading-6 text-ink-soft">
            Interview practice for the rounds SWE intern and new grad loops actually run, in Python or
            JavaScript, in your browser.
          </p>
        </div>

        <nav aria-label="Footer">
          <ul className="flex flex-wrap gap-x-7 gap-y-3 md:justify-end">
            {LINKS.map((link) => (
              <li key={link.to}>
                <Link to={link.to} className="l-footlink">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="grid gap-2 border-t border-line pt-6 text-[13px] leading-5 text-muted sm:grid-cols-[minmax(0,1fr)_auto] md:col-span-2">
          <p>{NOT_AFFILIATED}</p>
          <p className="sm:row-span-2 sm:text-right">&copy; 2026 Arena.vie</p>
          <p>Anonymous usage analytics help us decide what to build. No code or form contents are collected.</p>
        </div>
      </div>
    </footer>
  )
}
