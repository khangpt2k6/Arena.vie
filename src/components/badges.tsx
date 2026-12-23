import type { Category, Difficulty } from '../problems/types'
import type { ProblemStatus } from '../lib/storage'

const DIFFICULTY_STYLE: Record<Difficulty, string> = {
  Easy: 'text-easy',
  Medium: 'text-medium',
  Hard: 'text-hard',
  Advanced: 'text-advanced',
}

export function DifficultyBadge({ value }: { value: Difficulty }) {
  return <span className={`text-[13px] font-semibold ${DIFFICULTY_STYLE[value]}`}>{value}</span>
}

// A ring on every pill, so a badge still reads as one on the page ground and
// not only on a card.
const CATEGORY_STYLE: Record<Category, string> = {
  algorithm: 'bg-surface-alt text-ink-soft ring-line',
  javascript: 'bg-surface-alt text-ink-soft ring-line',
  icf: 'bg-brand-soft text-ink ring-brand-ring/70',
  classic: 'bg-surface-alt text-ink-soft ring-line',
  pattern: 'bg-surface-alt text-ink-soft ring-line',
  debug: 'bg-surface-alt text-ink-soft ring-line',
  integration: 'bg-surface-alt text-ink-soft ring-line',
  tutorial: 'bg-surface-alt text-ink-soft ring-line',
  codebase: 'bg-surface-alt text-ink-soft ring-line',
  review: 'bg-surface-alt text-ink-soft ring-line',
  ai: 'bg-brand-soft text-ink ring-brand-ring/70',
  design: 'bg-surface-alt text-ink-soft ring-line',
}

const CATEGORY_SHORT: Record<Category, string> = {
  algorithm: 'Algorithm',
  javascript: 'JavaScript',
  icf: 'Multi-level sim',
  classic: 'Classic OOP',
  pattern: 'Design pattern',
  debug: 'Debugging',
  integration: 'Integration',
  tutorial: 'Tutorial',
  codebase: 'Codebase',
  review: 'PR review',
  ai: 'AI round',
  design: 'System design',
}

export function CategoryBadge({ value }: { value: Category }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${CATEGORY_STYLE[value]}`}
    >
      {CATEGORY_SHORT[value]}
    </span>
  )
}

export function StatusDot({ value }: { value: ProblemStatus }) {
  if (value === 'solved') {
    return (
      <span title="Solved" className="animate-pop-in block text-easy">
        <svg viewBox="0 0 20 20" className="h-4 w-4" fill="currentColor" aria-hidden>
          <path d="M10 18a8 8 0 1 1 0-16 8 8 0 0 1 0 16Zm3.7-9.9a1 1 0 0 0-1.4-1.4L9 10l-1.3-1.3a1 1 0 0 0-1.4 1.4l2 2a1 1 0 0 0 1.4 0l4-4Z" />
        </svg>
      </span>
    )
  }
  if (value === 'attempted') {
    return (
      <span title="Attempted" className="block text-medium">
        <svg viewBox="0 0 20 20" className="h-4 w-4" fill="currentColor" aria-hidden>
          <path d="M10 18a8 8 0 1 1 0-16 8 8 0 0 1 0 16Zm1-12H9v5l4 2 .9-1.7L11 9.8V6Z" />
        </svg>
      </span>
    )
  }
  return <span className="block h-4 w-4" aria-hidden />
}

export function LevelPips({ cleared, total }: { cleared: number; total: number }) {
  if (total <= 1) return <span className="text-xs text-muted">single</span>
  return (
    <span
      className="flex items-center gap-1.5"
      title={`${cleared}/${total} cleared`}
    >
      <span className="flex items-center gap-1">
        {Array.from({ length: total }, (_, index) => (
          <span
            key={index}
            className={`h-1.5 w-3.5 rounded-full transition-colors duration-500 ${
              index < cleared ? 'bg-brand' : 'bg-line'
            }`}
          />
        ))}
      </span>
      <span className="text-[11px] tabular-nums text-muted">
        {cleared}/{total}
      </span>
    </span>
  )
}
