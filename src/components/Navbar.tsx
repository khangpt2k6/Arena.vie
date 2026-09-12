import { NavLink } from 'react-router-dom'
import { problems } from '../problems'
import { useProgress } from '../hooks/useProgress'
import { AccountMenu } from './AccountMenu'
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

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-surface">
      <div className="mx-auto flex h-14 max-w-[1600px] items-center gap-6 px-4">
        <NavLink to="/" className="press flex items-center gap-2">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-brand text-[15px] font-bold text-white">
            O
          </span>
          <span className="text-[15px] font-semibold tracking-tight text-ink">OOP Arena</span>
        </NavLink>

        <nav className="flex items-center gap-1">
          <NavLink to="/" end className={linkClass}>
            Problems
          </NavLink>
          <NavLink to="/roadmap" className={linkClass}>
            Roadmap
          </NavLink>
          <NavLink to="/progress" className={linkClass}>
            Progress
          </NavLink>
          <NavLink to="/interview" className={linkClass}>
            Interview
          </NavLink>
        </nav>

        <div className="ml-auto flex items-center gap-3">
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
          <SoundToggle />
          <ThemeToggle />
          <AccountMenu />
        </div>
      </div>
    </header>
  )
}
