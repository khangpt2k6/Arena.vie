import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { tally, useVisibleProblems } from '../lib/scope'
import { useProgress } from '../hooks/useProgress'
import { AccountMenu } from './AccountMenu'
import { openWalkthrough } from '../lib/walkthrough'
import { ThemeToggle } from './ThemeToggle'
import { Wordmark } from './brand/Wordmark'
import { AskOwl } from './coach/AskOwl'
import { useEdgeFade } from './ui/useEdgeFade'
import { useIndicator } from './ui/useIndicator'
import { usePlan } from '../lib/plan'
import { LockGlyph, VipPill } from './vip/Vip'

const LINKS = [
  { to: '/problems', label: 'Problems', end: true },
  { to: '/queue', label: 'Merge queue' },
  { to: '/loops', label: 'Loops' },
  { to: '/interview', label: 'Rooms' },
  { to: '/agents', label: 'Agents' },
  { to: '/roadmap', label: 'Roadmap' },
  { to: '/progress', label: 'Progress' },
  { to: '/leaderboard', label: 'Leaderboard' },
]

const linkClass = ({ isActive }: { isActive: boolean }) =>
  [
    'press relative z-[1] shrink-0 rounded-full px-3 py-1.5 text-sm font-semibold transition-colors duration-200 sm:px-2.5 xl:px-3',
    'outline-none focus-visible:ring-2 focus-visible:ring-brand',
    isActive ? 'text-brand-dark' : 'text-ink-soft hover:text-ink',
  ].join(' ')

function SolvedRing({ solved, total }: { solved: number; total: number }) {
  const percent = total ? (solved / total) * 100 : 0
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" className="shrink-0">
      <circle cx="12" cy="12" r="9" fill="none" stroke="var(--color-line)" strokeWidth="3" />
      {solved > 0 && (
        <circle
          cx="12"
          cy="12"
          r="9"
          fill="none"
          stroke="var(--color-brand)"
          strokeWidth="3"
          strokeLinecap="round"
          pathLength={100}
          strokeDasharray="100"
          strokeDashoffset={100 - percent}
          transform="rotate(-90 12 12)"
          className="animate-ring-draw transition-[stroke-dashoffset] duration-700 ease-out"
        />
      )}
    </svg>
  )
}

export function Navbar() {
  const { solved, total } = tally(useVisibleProblems(), useProgress())
  const plan = usePlan()
  const { session } = useAuth()

  const { pathname } = useLocation()
  const { ref: strip, style: pill, ready } = useIndicator<HTMLElement>('[aria-current="page"]', pathname)
  const { onScroll, style: fade } = useEdgeFade(strip)

  /*
   * Fixed, not sticky. The app shell is exactly one viewport tall so the
   * workspace pages can fill it, and a sticky header cannot leave its parent,
   * so on a long page it scrolled away with the shell after one screen. Fixed
   * keeps it up; the spacer below holds its place in the flow, sized from the
   * header itself because it is one row on a desktop, two on a phone, and
   * hidden on a workspace page. --nav-h is the same number, for whatever sticks
   * under it.
   */
  const header = useRef<HTMLElement>(null)
  const [height, setHeight] = useState(0)
  useLayoutEffect(() => {
    const el = header.current
    if (!el) return
    const root = document.documentElement
    const measure = () => {
      setHeight(el.offsetHeight)
      root.style.setProperty('--nav-h', `${el.offsetHeight}px`)
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    return () => {
      observer.disconnect()
      root.style.removeProperty('--nav-h')
    }
  }, [])

  /**
   * Bring the current page's link into the strip.
   *
   * Once the links scroll, landing on a page whose link sits off the right hand
   * end means the highlight exists and nobody sees it, which reads as no page
   * being current at all. Only when the strip actually overflows: on a desktop
   * everything fits, and calling this there can still nudge the page.
   */
  useEffect(() => {
    const row = strip.current
    if (!row || row.scrollWidth <= row.clientWidth) return

    const here = row.querySelector('[aria-current="page"]')
    if (!(here instanceof HTMLElement)) return

    let smooth = true
    try {
      smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    } catch {
      // Keep the slide. It is the same distance either way.
    }

    // nearest on both axes, so the strip scrolls sideways and the page holds still.
    // The strip's scroll padding keeps the link out from under the fade.
    here.scrollIntoView({ inline: 'nearest', block: 'nearest', behavior: smooth ? 'smooth' : 'auto' })
  }, [pathname, strip])

  return (
    <>
      <div aria-hidden="true" className="shrink-0" style={{ height }} />
      <header
        ref={header}
        className="site-navbar fixed inset-x-0 top-0 z-30 border-b border-line bg-surface/90 backdrop-blur-md backdrop-saturate-150"
      >
        {/*
          The links and the controls do not fit a phone on one row. Rather than
          hide a section, the links drop to a second row there and scroll inside
          it: nothing pushes the page sideways and every destination is still one
          swipe away, with a fade on the end that has more. From sm up it is one
          60px row. The tighter spacing is for a 360px phone.
        */}
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center gap-x-1 px-(--edge) [--edge:0.75rem] min-[390px]:gap-x-3 min-[390px]:[--edge:1rem] sm:h-[60px] sm:flex-nowrap xl:gap-x-6">
          {/* Home inside the app is the problem list. The landing page is for
              visitors, and its own header links back in. */}
          <Link
            to="/problems"
            aria-label="Arena.vie, all problems"
            className="wordmark-link press flex h-[60px] shrink-0 items-center gap-1 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-brand max-[359px]:[&_.wordmark>span]:hidden sm:h-auto"
          >
            <Wordmark size="sm" />
          </Link>

          <nav
            ref={strip}
            onScroll={onScroll}
            style={fade}
            aria-label="Main"
            className="scroll-strip relative order-last scroll-px-10 -mx-(--edge) flex h-11 w-[calc(100%+2*var(--edge))] items-center gap-0.5 overflow-x-auto px-3 pb-1.5 sm:order-none sm:mx-0 sm:h-auto sm:w-auto sm:min-w-0 sm:px-0 sm:pb-0"
          >
            <span
              aria-hidden="true"
              data-ready={ready}
              className="slide-indicator rounded-full bg-brand-soft shadow-[inset_0_0_0_1px_var(--color-brand-ring)]"
              style={pill}
            />
            {LINKS.map((link) => (
              <NavLink key={link.to} to={link.to} end={link.end} className={linkClass}>
                {link.label}
              </NavLink>
            ))}
            {/* A flex scroller drops its end padding, so the last pill would sit on the edge. */}
            <span aria-hidden="true" className="w-1.5 shrink-0 self-stretch sm:hidden" />
          </nav>

          <div className="ml-auto flex shrink-0 items-center gap-1 min-[390px]:gap-1.5 sm:gap-2">
            {/* A phone has no room for it: it pushed the links onto a third row.
                And while everything is open there is nothing in it for a guest. */}
            <span className="hidden sm:contents">
              {plan.status === 'ready' &&
                (session || !plan.trial) &&
                (plan.vip ? (
                  <VipPill />
                ) : (
                  <Link
                    to="/vip"
                    className="btn-icon press border-brand-ring px-3 text-brand-dark hover:text-brand-dark"
                    title="Unlock every track"
                  >
                    <LockGlyph className="h-3.5 w-3.5" />
                    <span className="text-[12.5px] font-bold">Go VIP</span>
                  </Link>
                ))}
            </span>
            <Link
              to="/progress"
              className="btn-icon press hidden pl-[7px] pr-3 tabular-nums min-[1152px]:inline-flex"
              title={`${solved} of ${total} solved`}
              aria-label={`${solved} of ${total} solved`}
            >
              <SolvedRing solved={solved} total={total} />
              <span className="text-[12.5px] font-bold text-ink">
                {solved}
                <span className="font-semibold text-muted">/{total}</span>
              </span>
            </Link>
            <AskOwl className="xl:hidden" />
            <button
              type="button"
              onClick={openWalkthrough}
              className="btn-icon press"
              title="How it works"
              aria-label="How it works"
            >
              <svg viewBox="0 0 16 16" width="15" height="15" fill="none" aria-hidden="true">
                <circle cx="8" cy="8" r="6.3" stroke="currentColor" strokeWidth="1.4" />
                <path
                  d="M6.2 6.1a1.9 1.9 0 1 1 2.2 2.1v1"
                  stroke="currentColor"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                />
                <circle cx="8.4" cy="11.3" r="0.8" fill="currentColor" />
              </svg>
            </button>
            <ThemeToggle />
            <AccountMenu />
          </div>
        </div>
      </header>
    </>
  )
}
