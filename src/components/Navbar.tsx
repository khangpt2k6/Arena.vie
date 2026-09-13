import { useEffect, useRef } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { problems } from '../problems'
import { useProgress } from '../hooks/useProgress'
import { AccountMenu } from './AccountMenu'
import { openWalkthrough } from '../lib/walkthrough'
import { SoundToggle } from './SoundToggle'
import { ThemeToggle } from './ThemeToggle'

const linkClass = ({ isActive }: { isActive: boolean }) =>
  [
    'press rounded-lg px-3 py-1.5 text-sm font-medium',
    isActive ? 'bg-brand-soft text-brand-dark' : 'text-ink-soft hover:bg-surface-alt',
  ].join(' ')

export function Navbar() {
  const progress = useProgress()
  const solved = problems.filter((problem) => progress[problem.slug]?.status === 'solved').length
  const percent = Math.round((solved / problems.length) * 100)

  const strip = useRef<HTMLElement>(null)
  const { pathname } = useLocation()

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
    here.scrollIntoView({ inline: 'nearest', block: 'nearest', behavior: smooth ? 'smooth' : 'auto' })
  }, [pathname])

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-surface">
      {/*
        Five links and four controls do not fit a phone. Rather than hide a
        section, the links scroll inside their own strip: the row keeps its
        width, so nothing pushes the page sideways and every destination is
        still reachable by swiping the strip.
      */}
      <div className="mx-auto flex h-14 max-w-[1600px] items-center gap-3 px-4 sm:gap-6">
        <NavLink to="/" className="press flex shrink-0 items-center gap-2">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-brand text-[15px] font-bold text-white">
            O
          </span>
          <span className="hidden text-[15px] font-semibold tracking-tight text-ink sm:inline">
            OOP Arena
          </span>
        </NavLink>

        <nav ref={strip} className="scroll-strip flex min-w-0 items-center gap-1 overflow-x-auto">
          <NavLink to="/" end className={linkClass}>
            Problems
          </NavLink>
          <NavLink to="/roadmap" className={linkClass}>
            Roadmap
          </NavLink>
          <NavLink to="/progress" className={linkClass}>
            Progress
          </NavLink>
          <NavLink to="/guide" className={linkClass}>
            Scoring
          </NavLink>
          <NavLink to="/interview" className={linkClass}>
            Interview
          </NavLink>
        </nav>

        <div className="ml-auto flex shrink-0 items-center gap-3">
          <div className="hidden items-center gap-2 sm:flex">
            <div className="h-1.5 w-24 overflow-hidden rounded-full bg-surface-alt">
              <div
                className="h-full rounded-full bg-brand transition-[width] duration-500 ease-out"
                style={{ width: `${percent}%` }}
              />
            </div>
            <span className="text-xs tabular-nums text-muted">
              {solved}/{problems.length} solved
            </span>
          </div>
          <button
            type="button"
            onClick={openWalkthrough}
            className="press grid h-8 w-8 place-items-center rounded-lg text-ink-soft hover:bg-surface-alt hover:text-ink"
            title="How to work a problem"
            aria-label="How to work a problem"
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
          <SoundToggle />
          <ThemeToggle />
          <AccountMenu />
        </div>
      </div>
    </header>
  )
}
