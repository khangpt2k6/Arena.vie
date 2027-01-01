import { Link } from 'react-router-dom'
import { NOT_AFFILIATED } from './copy'
import { LandingLockup } from './LandingLockup'

const LINKS = [
  { to: '/problems', label: 'Problems' },
  { to: '/queue', label: 'Merge queue' },
  { to: '/loops', label: 'Interview loops' },
  { to: '/interview', label: 'Interview rooms' },
  { to: '/agents', label: 'Your own agent' },
  { to: '/roadmap', label: 'Roadmap' },
  { to: '/guide', label: 'Scoring guide' },
  { to: '/privacy', label: 'Privacy' },
  { to: '/terms', label: 'Terms' },
]

export function LandingFooter() {
  return (
    <footer className="l-foot">
      <div className="l-wrap grid gap-10 py-14 md:grid-cols-[minmax(0,1fr)_auto] md:items-start">
        <div>
          <Link to="/" aria-label="Arena.vie home" className="inline-flex rounded-md">
            <LandingLockup size="lg" />
          </Link>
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

        <div className="l-foot-print grid gap-2 pt-6 text-[13px] leading-5 text-muted sm:grid-cols-[minmax(0,1fr)_auto] md:col-span-2">
          <p>{NOT_AFFILIATED}</p>
          <p className="sm:row-span-2 sm:text-right">&copy; 2026 Arena.vie</p>
          <p>Anonymous usage analytics. No code or form contents are collected.</p>
        </div>
      </div>
    </footer>
  )
}
