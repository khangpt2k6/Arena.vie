import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useIndicator } from '../ui/useIndicator'
import { COMPANY_TAGS } from '../../data/companyTags'
import { toggleSavedCompany, useSavedCompanies } from '../../lib/savedCompanies'
import type { CompanyTag } from '../../problems/types'
import { CompanyTagMark } from '../companies/CompanyTagMark'
import { VipChip } from '../vip/Vip'

const ITEM =
  'press group relative z-[1] flex h-10 w-full items-center gap-3 rounded-xl px-3 text-left font-semibold outline-none transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-brand'
const ON = 'text-ink'
const OFF = 'text-ink-soft hover:bg-line/45 hover:text-ink'

function Glyph({ children, on = false }: { children: ReactNode; on?: boolean }) {
  return (
    <svg
      viewBox="0 0 18 18"
      className={`h-[18px] w-[18px] shrink-0 transition-[color,transform] duration-200 group-hover:-translate-y-px ${
        on ? 'text-brand-dark' : 'text-muted group-hover:text-ink-soft'
      }`}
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

const LINKS: { to: string; label: string; icon: ReactNode; vip?: boolean }[] = [
  {
    to: '/queue',
    label: 'Merge queue',
    icon: (
      <>
        <circle cx="4.6" cy="4" r="1.9" />
        <circle cx="4.6" cy="14" r="1.9" />
        <circle cx="13.4" cy="10.4" r="1.9" />
        <path d="M4.6 5.9v6.2M4.9 5.9c.6 3 2.9 4.5 6.6 4.5" />
      </>
    ),
  },
  {
    to: '/loops',
    label: 'Interview loops',
    icon: (
      <>
        <path d="M2.2 6.2h2.6v5.6H2.2zM7.2 6.2h4v5.6h-4zM13.6 6.2h2.2v5.6h-2.2z" />
        <path d="M9.2 2.8v1.2M9.2 14v1.2" />
      </>
    ),
  },
  {
    to: '/interview',
    label: 'Interview rooms',
    icon: (
      <>
        <rect x="1.8" y="4.2" width="10" height="9.6" rx="2" />
        <path d="m11.8 7.8 4.4-2.4v7.2l-4.4-2.4" />
      </>
    ),
  },
  {
    to: '/companies',
    label: 'Companies',
    vip: true,
    icon: (
      <>
        <path d="M2.5 15.5h13M4 15.5V3.8a1 1 0 0 1 1-1h5a1 1 0 0 1 1 1v11.7M11 7.5h2a1 1 0 0 1 1 1v7" />
        <path d="M6.5 6h2M6.5 9h2M6.5 12h2" />
      </>
    ),
  },
  {
    to: '/guide',
    label: 'Scoring',
    icon: (
      <>
        <rect x="3" y="2.6" width="12" height="13.4" rx="2" />
        <path d="M6.5 2.6V2h5v.6M6 8.6l1.8 1.8L12 6.4M6 13h6" />
      </>
    ),
  },
]

export function DashSidebar({
  favoritesOnly,
  favoritesCount,
  onLibrary,
  onFavorites,
  company = null,
  companyCounts,
  onCompany,
  vip = false,
}: {
  favoritesOnly: boolean
  favoritesCount: number
  onLibrary: () => void
  onFavorites: () => void
  /** The company the list is filtered to, if any. */
  company?: CompanyTag | null
  /** Problems per company in the current scope. */
  companyCounts?: ReadonlyMap<CompanyTag, number>
  onCompany?: (company: CompanyTag | null) => void
  /** Saved companies filter the list, which is VIP. */
  vip?: boolean
}) {
  const savedIds = useSavedCompanies()
  const saved = vip ? [...savedIds].filter((id) => id in COMPANY_TAGS) : []
  const activeSaved = company !== null && saved.includes(company)
  // One raised card slides between Library, Favorites and a saved company.
  const { ref, style, ready } = useIndicator<HTMLElement>(
    '[data-on="true"]',
    `${favoritesOnly}:${activeSaved ? company : ''}`,
  )
  const libraryOn = !favoritesOnly && !activeSaved

  return (
    <nav
      ref={ref}
      aria-label="Sections"
      className="sticky top-(--nav-h) flex max-h-[calc(100dvh-var(--nav-h))] flex-col gap-1 overflow-y-auto px-3 pb-6 pt-7"
    >
      <span
        aria-hidden="true"
        data-ready={ready}
        className="slide-indicator rounded-xl border border-line bg-surface shadow-card"
        style={style}
      />

      <button
        type="button"
        onClick={onLibrary}
        data-on={libraryOn}
        aria-current={libraryOn ? 'page' : undefined}
        className={`${ITEM} text-[15px] ${libraryOn ? ON : OFF}`}
      >
        <Glyph on={libraryOn}>
          <path d="M2.5 2.5h3v13h-3zM7.5 2.5h3v13h-3z" />
          <path d="m12.2 3.3 2.7-.6 2.5 12-2.7.6z" />
        </Glyph>
        Library
      </button>

      {LINKS.map((link) => (
        <Link key={link.to} to={link.to} className={`${ITEM} text-[15px] ${OFF}`}>
          <Glyph>{link.icon}</Glyph>
          <span className="flex-1">{link.label}</span>
          {link.vip && !vip && <VipChip />}
        </Link>
      ))}

      <hr className="mx-3 my-3 border-line" />

      <div className="px-3 pb-1 text-[12px] font-semibold text-muted">My Lists</div>

      <button
        type="button"
        onClick={onFavorites}
        data-on={favoritesOnly}
        aria-pressed={favoritesOnly}
        className={`${ITEM} text-[14px] ${favoritesOnly ? ON : OFF}`}
      >
        <span className="grid h-6 w-6 shrink-0 place-items-center rounded-lg bg-brand-soft text-brand-dark shadow-[inset_0_0_0_1px_var(--color-brand-ring)]">
          <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="currentColor" aria-hidden>
            <path d="m8 1.8 1.9 3.9 4.3.6-3.1 3 .7 4.3L8 11.6l-3.8 2 .7-4.3-3.1-3 4.3-.6L8 1.8Z" />
          </svg>
        </span>
        <span className="flex-1">Favorites</span>
        <span className="text-[12px] font-semibold tabular-nums text-muted">{favoritesCount}</span>
      </button>

      <hr className="mx-3 my-3 border-line" />

      <div className="px-3 pb-1 text-[12px] font-semibold text-muted">Saved by me</div>

      {!vip && (
        <Link to="/vip" className="px-3 py-1 text-[12px] leading-5 text-muted hover:text-ink">
          Company lists come with VIP.
        </Link>
      )}

      {vip && saved.length === 0 && (
        <p className="px-3 py-1 text-[12px] leading-5 text-muted">
          Save a company from the Companies bar above the list to keep it here.
        </p>
      )}

      {saved.map((id) => {
        const on = company === id && !favoritesOnly
        return (
          // data-on sits on the wrapper: the indicator measures offsetTop, and
          // the button's offset parent is this relative box, not the nav.
          <div key={id} data-on={on} className="group/saved relative">
            <button
              type="button"
              onClick={() => onCompany?.(on ? null : id)}
              aria-pressed={on}
              className={`${ITEM} pr-9 text-[14px] ${on ? ON : OFF}`}
            >
              <CompanyTagMark id={id} size={24} />
              <span className="flex-1 truncate">{COMPANY_TAGS[id].name}</span>
              <span className="text-[12px] font-semibold tabular-nums text-muted group-hover/saved:opacity-0">
                {companyCounts?.get(id) ?? 0}
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                if (on) onCompany?.(null)
                toggleSavedCompany(id)
              }}
              aria-label={`Remove ${COMPANY_TAGS[id].name} from saved`}
              title="Remove from saved"
              className="press absolute right-2 top-1/2 z-[2] grid h-6 w-6 -translate-y-1/2 place-items-center rounded-md text-muted opacity-0 outline-none hover:bg-line/60 hover:text-ink focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-brand group-hover/saved:opacity-100"
            >
              <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden>
                <path d="m4.5 4.5 7 7M11.5 4.5l-7 7" />
              </svg>
            </button>
          </div>
        )
      })}
    </nav>
  )
}
