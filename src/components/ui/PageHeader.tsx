import type { ReactNode } from 'react'

/**
 * Page title row: h1, optional count chip, actions on the right. Owns the top
 * spacing, so its container needs no top padding. The browser tab gets its name
 * from src/lib/pageMeta.ts.
 */
export function PageHeader({
  title,
  count,
  actions,
  className = '',
}: {
  title: ReactNode
  /** Shown in a chip beside the title, e.g. 38. */
  count?: ReactNode
  /** Buttons or controls, on the right. On a phone they wrap under the title, and a field takes the whole line. */
  actions?: ReactNode
  className?: string
}) {
  return (
    <div className={`animate-fade-up flex flex-wrap items-center justify-between gap-x-4 gap-y-3 pt-7 pb-5 sm:pt-10 sm:pb-6 ${className}`}>
      <div className="flex min-w-0 items-center gap-2.5">
        <h1 className="truncate font-display text-[20px] font-semibold leading-8 tracking-[-0.04em] text-ink sm:text-[28px] sm:leading-9">
          {title}
        </h1>
        {count !== undefined && count !== null && (
          <span className="chip shrink-0 bg-surface text-ink-soft shadow-[inset_0_0_0_1px_var(--color-line)]">
            {count}
          </span>
        )}
      </div>
      {actions && (
        <div className="flex shrink-0 flex-wrap items-center gap-2 max-sm:has-[label]:w-full">{actions}</div>
      )}
    </div>
  )
}
