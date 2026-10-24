import { COMPANY_TAGS } from '../../data/companyTags'
import type { CompanyTag } from '../../problems/types'

/**
 * A company's logo on a white tile, sized for a list row. Always white, in
 * both themes: brand marks are drawn for white and some are black. A company
 * with no logo on file gets its letter on a tinted tile instead, the tint an
 * alpha of the accent so one value works on the light paper and the dark one.
 */
export function CompanyTagMark({ id, size = 18 }: { id: CompanyTag; size?: number }) {
  const company = COMPANY_TAGS[id]
  if (company.logo) {
    return (
      <span
        title={`Asked at ${company.name}`}
        className="grid shrink-0 place-items-center rounded-[6px] bg-white shadow-[inset_0_0_0_1px_rgb(15_23_41/0.1),0_1px_2px_rgb(15_23_41/0.12)]"
        style={{ width: size, height: size }}
      >
        <img src={company.logo} alt={company.name} className="h-[68%] w-[68%] object-contain" loading="lazy" />
      </span>
    )
  }
  const accent = `var(--color-accent-${company.tone})`
  return (
    <span
      title={`Asked at ${company.name}`}
      role="img"
      aria-label={company.name}
      className="grid shrink-0 place-items-center rounded-[5px] font-extrabold leading-none"
      style={{
        width: size,
        height: size,
        fontSize: Math.round(size * 0.58),
        color: accent,
        background: `color-mix(in srgb, ${accent} 16%, transparent)`,
        boxShadow: `inset 0 0 0 1px color-mix(in srgb, ${accent} 30%, transparent)`,
      }}
    >
      {company.mark}
    </span>
  )
}

/** Logo tile plus name, for the statement header. */
export function CompanyTagChip({ id }: { id: CompanyTag }) {
  const company = COMPANY_TAGS[id]
  return (
    <span
      className="inline-flex h-8 items-center gap-2 rounded-full border border-line-strong bg-surface pl-1 pr-3.5 text-[14px] font-bold text-ink shadow-card"
      title={company.rounds}
    >
      <CompanyTagMark id={id} size={24} />
      {company.name}
    </span>
  )
}
