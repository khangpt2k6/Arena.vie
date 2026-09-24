import { TECH_ICONS } from '../../data/companies/techIcons'
import './companies.css'

export type ChipTone = 'need' | 'stack' | 'niche'

const TONE: Record<ChipTone, string> = {
  need: 'bg-brand-soft font-semibold text-ink shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--color-brand)_35%,transparent)]',
  stack: 'bg-surface-alt text-ink-soft shadow-[inset_0_0_0_1px_var(--color-line)]',
  niche: 'border border-dashed border-line-strong text-muted',
}

export function TechIcon({ name, size = 13 }: { name: string; size?: number }) {
  const icon = TECH_ICONS[name.toLowerCase()]
  if (!icon) return null
  if ('src' in icon) {
    return <img src={icon.src} alt="" width={size + 2} height={size + 2} className="tech-plate shrink-0 object-contain" />
  }
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} className="shrink-0" aria-hidden>
      <path d={icon.path} fill={icon.dark ? 'currentColor' : icon.hex} />
    </svg>
  )
}

/** One technology. Clicking it filters the page to companies that use it; niche items are plain labels. */
export function TechChip({
  name,
  tone,
  active = false,
  onPick,
}: {
  name: string
  tone: ChipTone
  active?: boolean
  onPick?: (name: string) => void
}) {
  const base = `inline-flex h-7 items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 text-[12px] leading-none ${TONE[tone]}`
  if (tone === 'niche' || !onPick) {
    return <span className={base}>{tone !== 'niche' && <TechIcon name={name} />}{name}</span>
  }
  return (
    <button
      type="button"
      onClick={() => onPick(name)}
      aria-pressed={active}
      className={`${base} press transition-shadow duration-150 hover:shadow-[inset_0_0_0_1px_var(--color-line-strong)] focus-visible:outline-2 focus-visible:outline-brand ${
        active ? 'ring-2 ring-brand ring-offset-1 ring-offset-surface' : ''
      }`}
    >
      <TechIcon name={name} />
      {name}
    </button>
  )
}
