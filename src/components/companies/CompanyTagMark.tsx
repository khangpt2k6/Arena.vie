import { COMPANY_TAGS } from '../../data/companyTags'
import type { CompanyTag } from '../../problems/types'

/** A company's logo on a white tile, sized for a list row. */
export function CompanyTagMark({ id, size = 18 }: { id: CompanyTag; size?: number }) {
  const company = COMPANY_TAGS[id]
  return (
    <span
      title={`Asked at ${company.name}`}
      className="grid shrink-0 place-items-center rounded-[5px] bg-white shadow-[inset_0_0_0_1px_var(--color-line)]"
      style={{ width: size, height: size }}
    >
      <img src={company.logo} alt={company.name} className="h-[70%] w-[70%] object-contain" loading="lazy" />
    </span>
  )
}

/** Logo plus name, for the statement header. */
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
