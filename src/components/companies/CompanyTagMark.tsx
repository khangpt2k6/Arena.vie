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
    <span className="chip inline-flex items-center gap-1.5 py-0.5 pl-1 text-[11px] font-semibold" title={company.rounds}>
      <CompanyTagMark id={id} size={16} />
      {company.name}
    </span>
  )
}
