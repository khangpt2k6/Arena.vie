import type { ReactNode } from 'react'
import type { Company, Posting } from '../../data/companies'
import { TechChip } from './TechChip'

const EVIDENCE: Record<Company['evidence'], { label: string; tone: string }> = {
  A: { label: 'Evidence A: both postings found and name tech', tone: 'bg-brand-soft text-brand-dark' },
  B: { label: 'Evidence B: a posting found but generic', tone: 'bg-surface-alt text-ink-soft' },
  C: { label: 'Evidence C: no posting, inferred from engineering sources', tone: 'bg-medium/15 text-ink-soft' },
}

function Row({ label, title, children }: { label: string; title: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[46px_1fr] items-start gap-2">
      <span title={title} className="pt-1.5 text-[11px] font-bold tracking-wide text-muted uppercase">
        {label}
      </span>
      <div className="flex flex-wrap gap-1.5">{children}</div>
    </div>
  )
}

function PostingLink({ label, posting }: { label: string; posting: Posting }) {
  if (!posting.found || !posting.url) {
    return <span className="text-[12px] text-muted line-through decoration-line-strong">{label}</span>
  }
  const cycle = posting.cycle?.split('(')[0].split(';')[0].trim()
  return (
    <a
      href={posting.url}
      target="_blank"
      rel="noreferrer"
      className="press inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[12px] font-semibold text-ink-soft shadow-[inset_0_0_0_1px_var(--color-line)] hover:bg-surface-alt hover:text-ink"
    >
      {label}
      {cycle && <span className="font-medium text-muted">{cycle}</span>}
      <svg viewBox="0 0 12 12" width="10" height="10" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden>
        <path d="M4.5 2.5h5v5M9.5 2.5 3 9" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </a>
  )
}

/** Up to two initials, "Jane Street" to JS and "Microsoft" to MI. */
function initials(name: string): string {
  const words = name.split(/[\s/]+/).filter(Boolean)
  return (words.length > 1 ? words[0][0] + words[1][0] : name.slice(0, 2)).toUpperCase()
}

/** The company's logo on a white tile, or its initials when there is no logo on file. */
export function CompanyMonogram({ company }: { company: Company }) {
  if (company.logo) {
    return (
      // Always a white tile: brand marks are drawn for white, and some are black.
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white shadow-[inset_0_0_0_1px_rgb(15_23_41/0.1),0_1px_2px_rgb(15_23_41/0.12)]">
        <img src={company.logo} alt="" className="max-h-7 max-w-7 object-contain" loading="lazy" />
      </span>
    )
  }
  return (
    <span
      aria-hidden="true"
      className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-surface-alt text-[14px] font-extrabold tracking-[-0.02em] text-ink-soft shadow-[inset_0_0_0_1px_var(--color-line)]"
    >
      {initials(company.name)}
    </span>
  )
}

export function CompanyCard({
  company,
  tech,
  onPickTech,
}: {
  company: Company
  tech: string | null
  onPickTech: (name: string) => void
}) {
  const evidence = EVIDENCE[company.evidence]
  return (
    <article className="card card-hover flex flex-col gap-3 p-4 shadow-card">
      <header className="flex items-center gap-3">
        <CompanyMonogram company={company} />
        <div className="min-w-0">
          <h2 className="truncate text-[15px] font-bold tracking-[-0.01em] text-ink">{company.name}</h2>
          <p className="text-[12px] text-muted">{company.category}</p>
        </div>
        <span
          title={evidence.label}
          className={`ml-auto grid h-6 w-6 shrink-0 place-items-center rounded-full text-[11px] font-bold ${evidence.tone}`}
        >
          {company.evidence}
        </span>
      </header>

      <Row label="Need" title="What the intern and new-grad postings ask for">
        {company.need.map((name) => (
          <TechChip key={name} name={name} tone="need" active={tech === name} onPick={onPickTech} />
        ))}
      </Row>
      {company.stack.length > 0 && (
        <Row label="Stack" title="What the company runs that you may touch">
          {company.stack.map((name) => (
            <TechChip key={name} name={name} tone="stack" active={tech === name} onPick={onPickTech} />
          ))}
        </Row>
      )}
      {company.niche.length > 0 && (
        <Row label="Niche" title="Taught on the job, not needed to apply">
          {company.niche.map((name) => (
            <TechChip key={name} name={name} tone="niche" />
          ))}
        </Row>
      )}

      <p className="text-[13px] leading-5 text-ink-soft">{company.summary}</p>

      <footer className="mt-auto flex flex-wrap items-center gap-2 pt-1">
        <PostingLink label="Intern" posting={company.intern} />
        <PostingLink label="New grad" posting={company.newGrad} />
      </footer>
    </article>
  )
}
