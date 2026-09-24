import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

const ITEM =
  'press flex h-10 w-full items-center gap-3 rounded-lg px-3 text-left font-medium text-ink outline-none focus-visible:ring-2 focus-visible:ring-brand'
const ON = 'bg-line/60'
const OFF = 'hover:bg-surface-alt'

function Glyph({ children }: { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 18 18"
      className="h-[18px] w-[18px] shrink-0 text-ink-soft"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      {children}
    </svg>
  )
}

const LINKS: { to: string; label: string; icon: ReactNode }[] = [
  {
    to: '/roadmap',
    label: 'Roadmap',
    icon: (
      <Glyph>
        <circle cx="4" cy="4.5" r="2" />
        <circle cx="14" cy="13.5" r="2" />
        <path d="M6 4.5h5.5a2.5 2.5 0 0 1 0 5h-5a2.5 2.5 0 0 0 0 5H12" />
      </Glyph>
    ),
  },
  {
    to: '/interview',
    label: 'Interview',
    icon: (
      <Glyph>
        <rect x="1.8" y="4.2" width="10" height="9.6" rx="2" />
        <path d="m11.8 7.8 4.4-2.4v7.2l-4.4-2.4" />
      </Glyph>
    ),
  },
  {
    to: '/guide',
    label: 'Scoring',
    icon: (
      <Glyph>
        <rect x="3" y="2.6" width="12" height="13.4" rx="2" />
        <path d="M6.5 2.6V2h5v.6M6 8.6l1.8 1.8L12 6.4M6 13h6" />
      </Glyph>
    ),
  },
  {
    to: '/progress',
    label: 'Progress',
    icon: (
      <Glyph>
        <path d="M2.5 15.5h13M4.5 12.5V9M9 12.5V5M13.5 12.5V7.5" />
      </Glyph>
    ),
  },
]

export function DashSidebar({
  favoritesOnly,
  favoritesCount,
  onLibrary,
  onFavorites,
}: {
  favoritesOnly: boolean
  favoritesCount: number
  onLibrary: () => void
  onFavorites: () => void
}) {
  return (
    <nav aria-label="Sections" className="sticky top-(--nav-h) flex max-h-[calc(100dvh-var(--nav-h))] flex-col gap-1 overflow-y-auto px-3 py-6">
      <button
        type="button"
        onClick={onLibrary}
        aria-current={favoritesOnly ? undefined : 'page'}
        className={`${ITEM} text-[15px] ${favoritesOnly ? OFF : ON}`}
      >
        <Glyph>
          <path d="M2.5 2.5h3v13h-3zM7.5 2.5h3v13h-3z" />
          <path d="m12.2 3.3 2.7-.6 2.5 12-2.7.6z" />
        </Glyph>
        Library
      </button>

      {LINKS.map((link) => (
        <Link key={link.to} to={link.to} className={`${ITEM} text-[15px] ${OFF}`}>
          {link.icon}
          {link.label}
        </Link>
      ))}

      <hr className="mx-1 my-3 border-line" />

      <div className="px-3 pb-1 text-[13px] font-medium text-muted">My Lists</div>

      <button
        type="button"
        onClick={onFavorites}
        aria-pressed={favoritesOnly}
        className={`${ITEM} text-[14px] ${favoritesOnly ? ON : OFF}`}
      >
        <span className="grid h-6 w-6 shrink-0 place-items-center rounded-md bg-brand-soft text-brand">
          <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="currentColor" aria-hidden>
            <path d="m8 1.8 1.9 3.9 4.3.6-3.1 3 .7 4.3L8 11.6l-3.8 2 .7-4.3-3.1-3 4.3-.6L8 1.8Z" />
          </svg>
        </span>
        <span className="flex-1">Favorites</span>
        <span className="text-[12px] tabular-nums text-muted">{favoritesCount}</span>
      </button>
    </nav>
  )
}
