import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import { ALL_COMPANY_TAGS, COMPANY_TAGS, companiesOf } from '../../data/companyTags'
import type { CompanyTag, ProblemCard } from '../../problems/types'
import { CompanyTagMark } from '../companies/CompanyTagMark'
import { toggleSavedCompany, useSavedCompanies } from '../../lib/savedCompanies'
import { useEdgeFade } from '../ui/useEdgeFade'

function Bookmark({ id, saved }: { id: CompanyTag; saved: boolean }) {
  return (
    <button
      type="button"
      onClick={() => toggleSavedCompany(id)}
      aria-pressed={saved}
      aria-label={saved ? `Unsave ${COMPANY_TAGS[id].name}` : `Save ${COMPANY_TAGS[id].name} to the bar`}
      title={saved ? 'Saved to the bar' : 'Save to the bar'}
      className={`press grid h-8 w-7 shrink-0 place-items-center rounded-full outline-none transition-colors focus-visible:ring-2 focus-visible:ring-brand ${
        saved ? 'text-brand' : 'text-muted hover:text-ink'
      }`}
    >
      <svg viewBox="0 0 16 16" className="h-4 w-4" fill={saved ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" aria-hidden>
        <path d="M4 2.5h8v11L8 10.8 4 13.5v-11Z" />
      </svg>
    </button>
  )
}

/**
 * Company filter. With two dozen tagged companies a chip for each took five
 * rows, so the bar keeps only the ones that matter to this reader in view:
 * the companies they saved and the one they picked, or the busiest few before
 * they have saved any. Everything else lives in a searchable dropdown, where
 * the bookmark saves a company to the bar.
 */
export function CompanyBar({
  problems,
  active,
  onPick,
}: {
  problems: readonly ProblemCard[]
  active: CompanyTag | null
  onPick: (company: CompanyTag | null) => void
}) {
  const counts = useMemo(() => {
    const out = new Map<CompanyTag, number>()
    for (const problem of problems) {
      for (const id of companiesOf(problem)) out.set(id, (out.get(id) ?? 0) + 1)
    }
    return out
  }, [problems])

  const saved = useSavedCompanies()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const box = useRef<HTMLDivElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const [place, setPlace] = useState<{ top: number; left: number } | null>(null)
  const strip = useRef<HTMLDivElement>(null)
  const { onScroll, style: fade } = useEdgeFade(strip)

  /*
   * The panel is portalled to the body and fixed under the trigger. Inside the
   * list page it sat in the bar's stacking context, so the track pills and the
   * problem card painted over it whatever its z-index. It follows the trigger
   * on scroll and resize while open.
   */
  useLayoutEffect(() => {
    if (!open) return
    const follow = () => {
      const rect = trigger.current?.getBoundingClientRect()
      if (!rect) return
      const width = Math.min(320, window.innerWidth - 32)
      setPlace({ top: rect.bottom + 8, left: Math.max(16, Math.min(rect.left, window.innerWidth - width - 16)) })
    }
    follow()
    window.addEventListener('scroll', follow, true)
    window.addEventListener('resize', follow)
    return () => {
      window.removeEventListener('scroll', follow, true)
      window.removeEventListener('resize', follow)
    }
  }, [open])

  // The panel takes the focus with it when it goes, so hand it back first.
  const shut = () => {
    trigger.current?.focus({ preventScroll: true })
    setOpen(false)
  }

  useEffect(() => {
    if (!open) return
    const close = (event: MouseEvent) => {
      const target = event.target as Node
      if (box.current?.contains(target) || panel.current?.contains(target)) return
      setOpen(false)
    }
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') shut()
    }
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('mousedown', close)
      document.removeEventListener('keydown', escape)
    }
  }, [open])

  const all = ALL_COMPANY_TAGS.filter((id) => (counts.get(id) ?? 0) > 0).sort(
    (a, b) => (counts.get(b) ?? 0) - (counts.get(a) ?? 0),
  )
  if (all.length === 0) return null

  const pinned = all.filter((id) => saved.has(id) || id === active)
  const inBar = pinned.length > 0 ? pinned : all.slice(0, 3)
  const needle = query.trim().toLowerCase()
  const matches = needle ? all.filter((id) => COMPANY_TAGS[id].name.toLowerCase().includes(needle)) : all

  const pick = (id: CompanyTag | null) => {
    onPick(id)
    shut()
    setQuery('')
  }

  return (
    <div
      className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2"
      role="group"
      aria-label="Filter by company"
    >
      {/* One line at every width, and what does not fit scrolls. The padding keeps the focus rings whole. */}
      <div
        ref={strip}
        onScroll={onScroll}
        className="scroll-strip -m-1 min-w-0 overflow-x-auto p-1"
        style={{ scrollbarWidth: 'none', ...fade }}
      >
        <div className="flex w-max items-center gap-2">
          <div ref={box}>
            <button
              ref={trigger}
              type="button"
              onClick={() => setOpen((value) => !value)}
              aria-expanded={open}
              aria-haspopup="dialog"
              className="press flex h-8 items-center gap-1.5 rounded-full border border-line-strong bg-surface px-3 text-[13px] font-semibold text-ink-soft outline-none transition-colors hover:border-brand hover:text-brand focus-visible:ring-2 focus-visible:ring-brand"
            >
              <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden>
                <circle cx="7" cy="7" r="4.5" />
                <path d="m10.5 10.5 3 3" />
              </svg>
              All companies
              <span className="rounded-full bg-surface-alt px-1.5 text-[11px] leading-[18px] tabular-nums text-muted">{all.length}</span>
              <svg viewBox="0 0 16 16" className={`h-3 w-3 transition-transform ${open ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="m4 6 4 4 4-4" />
              </svg>
            </button>

            {open && place && createPortal(
              <div
                ref={panel}
                role="dialog"
                aria-label="All companies"
                className="animate-pop-in fixed z-[60] w-[min(20rem,calc(100vw-2rem))] origin-top-left rounded-2xl border border-line bg-surface p-2 shadow-float"
                style={{ top: place.top, left: place.left }}
              >
                <input
                  autoFocus
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  onKeyDown={(event) => {
                    // Enter takes the top match, so typing "ms" then Enter is a filter.
                    if (event.key === 'Enter' && matches[0]) pick(matches[0])
                  }}
                  placeholder="Search companies"
                  aria-label="Search companies"
                  className="h-9 w-full rounded-xl border border-input bg-surface px-3 text-[13.5px] text-ink outline-none placeholder:text-muted focus:border-brand focus:ring-2 focus:ring-brand-ring"
                />
                <ul className="mt-1.5 max-h-[300px] overflow-y-auto">
                  {active && !needle && (
                    <li>
                      <button
                        type="button"
                        onClick={() => pick(null)}
                        className="press flex h-9 w-full items-center rounded-lg px-2 text-left text-[13px] font-semibold text-muted outline-none hover:bg-surface-alt hover:text-ink focus-visible:ring-2 focus-visible:ring-brand"
                      >
                        Clear company filter
                      </button>
                    </li>
                  )}
                  {matches.map((id) => (
                    <li key={id} className="flex items-center">
                      <button
                        type="button"
                        onClick={() => pick(id === active ? null : id)}
                        aria-pressed={id === active}
                        className={`press flex h-9 min-w-0 flex-1 items-center gap-2.5 rounded-lg px-2 text-left text-[13.5px] font-semibold outline-none hover:bg-surface-alt focus-visible:ring-2 focus-visible:ring-brand ${
                          id === active ? 'text-brand' : 'text-ink'
                        }`}
                      >
                        <CompanyTagMark id={id} size={22} />
                        <span className="truncate">{COMPANY_TAGS[id].name}</span>
                        <span className="ml-auto font-mono text-[11.5px] font-semibold text-muted">{counts.get(id)}</span>
                      </button>
                      <Bookmark id={id} saved={saved.has(id)} />
                    </li>
                  ))}
                  {matches.length === 0 && <li className="px-2 py-3 text-[13px] text-muted">No company matches "{query}".</li>}
                </ul>
              </div>,
              document.body,
            )}
          </div>

          {inBar.map((id) => {
            const on = id === active
            return (
              <span key={id} className="flex items-center gap-0.5">
                <button
                  type="button"
                  onClick={() => onPick(on ? null : id)}
                  aria-pressed={on}
                  title={COMPANY_TAGS[id].rounds}
                  className={`press flex h-8 items-center gap-2 rounded-full border pl-1.5 pr-3 text-[13px] font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-brand ${
                    on
                      ? 'border-brand-ring bg-brand-soft text-brand-dark'
                      : 'border-line bg-surface text-ink-soft hover:border-line-strong hover:text-ink'
                  }`}
                >
                  <CompanyTagMark id={id} size={22} />
                  {COMPANY_TAGS[id].name}
                  <span
                    className={`rounded-full px-1.5 text-[11px] font-semibold leading-[18px] tabular-nums ${
                      on ? 'bg-surface text-brand-dark' : 'bg-surface-alt text-muted'
                    }`}
                  >
                    {counts.get(id)}
                  </span>
                </button>
                {(on || saved.has(id)) && <Bookmark id={id} saved={saved.has(id)} />}
              </span>
            )
          })}
        </div>
      </div>

      {active && (
        <Link
          to={`/loop/${active}`}
          className="rounded-md text-[13px] font-semibold text-brand-dark outline-none hover:underline focus-visible:ring-2 focus-visible:ring-brand"
        >
          The {COMPANY_TAGS[active].name} loop, round by round
        </Link>
      )}
    </div>
  )
}
