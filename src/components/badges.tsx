import type { Category, Difficulty } from '../problems/types'
import type { ProblemStatus } from '../lib/storage'

const DIFFICULTY_STYLE: Record<Difficulty, string> = {
  Easy: 'text-easy',
  Medium: 'text-medium',
  Hard: 'text-hard',
}

export function DifficultyBadge({ value }: { value: Difficulty }) {
  return <span className={`text-[13px] font-medium ${DIFFICULTY_STYLE[value]}`}>{value}</span>
}

const CATEGORY_STYLE: Record<Category, string> = {
  icf: 'bg-brand-soft text-brand-dark',
  classic: 'bg-surface-alt text-ink-soft',
  pattern: 'bg-surface-alt text-ink-soft',
  debug: 'bg-surface-alt text-ink-soft',
  integration: 'bg-surface-alt text-ink-soft',
  tutorial: 'bg-surface-alt text-ink-soft',
}

const CATEGORY_SHORT: Record<Category, string> = {
  icf: 'Multi-level sim',
  classic: 'Classic OOP',
  pattern: 'Design pattern',
  debug: 'Debugging',
  integration: 'Integration',
  tutorial: 'Tutorial',
}

export function CategoryBadge({ value }: { value: Category }) {
  return (
    <span
      className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${CATEGORY_STYLE[value]}`}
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
      title={`${cleared} of ${total} levels cleared`}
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
