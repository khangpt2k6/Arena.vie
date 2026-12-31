import { useMemo } from 'react'
import { allDifficulties, problems, roomReady } from '../../problems/catalog'
import { CATEGORY_LABEL } from '../../problems/types'
import type { Difficulty } from '../../problems/types'
import { Picker } from '../ui/Picker'
import { isFreeProblem, useVip } from '../../lib/access'
import type { PickerGroup, PickerSize, PickerTone } from '../ui/Picker'

const CHIP: Record<Difficulty, string> = {
  Easy: 'bg-easy/10 text-easy ring-easy/25',
  Medium: 'bg-medium/10 text-medium ring-medium/30',
  Hard: 'bg-hard/10 text-hard ring-hard/25',
  Advanced: 'bg-advanced/10 text-advanced ring-advanced/25',
}

function DifficultyChip({ value }: { value: Difficulty }) {
  return (
    <span className={`inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${CHIP[value]}`}>
      {value}
    </span>
  )
}

/**
 * Which problem a new room opens on. The value is a slug, or '' for a blank
 * editor, exactly what createRoom takes.
 *
 * Search reaches the topics and the OOP focus as well as the title, because an
 * interviewer tends to remember "the observer one" rather than its name.
 */
export function ProblemPicker({
  id,
  value,
  onChange,
  size,
  tone,
  align,
  disabled,
  title,
}: {
  id: string
  value: string
  onChange: (slug: string) => void
  size?: PickerSize
  tone?: PickerTone
  align?: 'start' | 'end'
  disabled?: boolean
  title?: string
}) {
  // A room is free to host, but a host without VIP picks from the free problems.
  const vip = useVip()
  const groups = useMemo<PickerGroup<string>[]>(
    () => [
      { options: [{ value: '', label: 'Blank editor', hint: 'Start from an empty file' }] },
      ...allDifficulties.map((level) => ({
        label: level,
        options: problems
          .filter((problem) => roomReady(problem) && problem.difficulty === level && (vip || isFreeProblem(problem)))
          .map((problem) => ({
            value: problem.slug,
            label: problem.title,
            hint: CATEGORY_LABEL[problem.category],
            aside: <DifficultyChip value={problem.difficulty} />,
            keywords: [...problem.topics, ...problem.oopFocus, problem.difficulty].join(' '),
          })),
      })).filter((group) => group.options.length > 0),
    ],
    [vip],
  )

  return (
    <Picker
      id={id}
      value={value}
      onChange={onChange}
      groups={groups}
      label="Problems"
      searchPlaceholder="Search problems or patterns"
      emptyText="No problem matches that."
      size={size}
      tone={tone}
      align={align}
      disabled={disabled}
      title={title}
    />
  )
}
