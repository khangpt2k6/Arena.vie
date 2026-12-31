import { Fragment, useEffect, useMemo, useRef, useState } from 'react'
import type { KeyboardEvent, ReactNode } from 'react'
import { escapeHtml, highlightPython } from '../../lib/highlight'
import { diffStat, foldDiff, fullDiff, splitHighlighted } from '../../lib/review'
import type { DiffRow } from '../../lib/review'
import { markHtml, rowSpans } from './marks'
import './diff.css'

export type NoteTone = 'bad' | 'good' | 'plain'

export interface LineNote {
  /** A line of the new side. The note sits under it. */
  line: number
  tone: NoteTone
  body?: ReactNode
}

const NOTE_EDGE: Record<NoteTone, string> = {
  bad: 'shadow-[inset_3px_0_0_var(--color-hard)]',
  good: 'shadow-[inset_3px_0_0_var(--color-easy)]',
  plain: 'shadow-[inset_3px_0_0_var(--color-brand)]',
}

function paint(path: string, text: string): string[] {
  return splitHighlighted(path.endsWith('.py') ? highlightPython(text) : escapeHtml(text))
}

export function DiffCount({ before, after }: { before: string; after: string }) {
  const { added, removed } = useMemo(() => diffStat(fullDiff(before, after)), [before, after])
  return (
    <span className="font-mono text-[11.5px] tabular-nums">
      <span className="text-easy">+{added}</span> <span className="text-hard">-{removed}</span>
    </span>
  )
}

/**
 * One file's change, read top to bottom. Used wherever a diff has to be judged:
 * the agent's proposal in a round, the review after it, and the merge queue.
 *
 * With `onPick` every line of the new side can be pointed at, by mouse, or with
 * the arrow keys once the diff has focus.
 */
export function DiffView({
  path,
  before,
  after,
  notes = [],
  picked,
  onPick,
  numbers = true,
  folded = true,
  focus,
  className = '',
}: {
  path: string
  before: string
  after: string
  notes?: LineNote[]
  /** The line pointed at. */
  picked?: number | null
  onPick?: (line: number) => void
  numbers?: boolean
  /** Whether long unchanged runs start folded away, or how many lines make one long. */
  folded?: boolean | number
  /** Scrolls this line of the new side into view when it changes. */
  focus?: number
  className?: string
}) {
  const rows = useMemo(() => fullDiff(before, after), [before, after])
  const spans = useMemo(() => rowSpans(rows), [rows])
  const sides = useMemo(() => ({ before: paint(path, before), after: paint(path, after) }), [path, before, after])
  const [open, setOpen] = useState<ReadonlySet<number>>(() => new Set())
  const box = useRef<HTMLDivElement>(null)

  // A new diff starts folded again. Gaps are known by row number, which means nothing across diffs.
  useEffect(() => setOpen(new Set()), [before, after])

  const shown = useMemo(() => {
    if (folded === false) return rows
    const least = folded === true ? undefined : folded
    const wanted = new Set(open)
    // A line somebody has to see is never left inside a fold.
    for (const row of foldDiff(rows, wanted, least)) {
      if (row.kind !== 'gap') continue
      const inside = rows.slice(row.start, row.start + row.count)
      if (inside.some((entry) => 'newLine' in entry && (entry.newLine === focus || notes.some((note) => note.line === entry.newLine)))) wanted.add(row.start)
    }
    return foldDiff(rows, wanted, least)
  }, [folded, focus, notes, open, rows])

  useEffect(() => {
    if (focus === undefined) return
    const row = box.current?.querySelector(`[data-line="${focus}"]`)
    row?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [focus, after])

  const indexOf = useMemo(() => new Map(rows.map((row, index) => [row, index])), [rows])

  const onKeyDown = (event: KeyboardEvent) => {
    if (!onPick || (event.key !== 'ArrowDown' && event.key !== 'ArrowUp')) return
    const lines = shown.flatMap((row) => ('newLine' in row ? [row.newLine] : []))
    const at = lines.indexOf(picked ?? -1)
    const next = event.key === 'ArrowDown' ? (at < 0 ? lines[0] : lines[at + 1]) : lines[at - 1]
    if (next === undefined) return
    event.preventDefault()
    onPick(next)
    box.current?.querySelector(`[data-line="${next}"]`)?.scrollIntoView({ block: 'nearest' })
  }

  const columns = numbers ? 'grid-cols-[2.6rem_1.1rem_minmax(0,1fr)]' : 'grid-cols-[1.1rem_minmax(0,1fr)]'

  const line = (row: DiffRow, key: number) => {
    if (row.kind === 'gap') {
      return (
        <button
          key={`gap-${row.start}`}
          type="button"
          onClick={() => setOpen((current) => new Set(current).add(row.start))}
          className="press my-0.5 block w-full bg-brand-soft/60 px-3 py-0.5 text-left font-sans text-[11.5px] font-semibold text-brand-dark hover:bg-brand-soft"
        >
          {row.count} unchanged lines
        </button>
      )
    }
    const side = row.kind === '-' ? sides.before[row.oldLine - 1] : sides.after[row.newLine - 1]
    const span = spans.get(indexOf.get(row) ?? -1)
    const html = span ? markHtml(side ?? '', span, row.kind === '-' ? 'diff-cut' : 'diff-new') : (side ?? '')
    const number = row.kind === '-' ? null : row.newLine
    const under = number === null ? [] : notes.filter((note) => note.line === number)
    const tint = row.kind === '+' ? 'bg-easy/[0.09]' : row.kind === '-' ? 'bg-hard/[0.08]' : ''
    const edge = under.length ? NOTE_EDGE[under[0].tone] : ''
    const pickable = onPick !== undefined && number !== null
    const chosen = number !== null && picked === number
    return (
      <Fragment key={key}>
        <div
          data-line={number ?? undefined}
          onClick={pickable ? () => onPick(number) : undefined}
          className={`grid scroll-my-28 ${columns} ${chosen ? 'bg-brand-soft shadow-[inset_3px_0_0_var(--color-brand)]' : `${tint} ${edge}`} ${pickable ? 'cursor-pointer hover:bg-brand-soft' : ''}`}
        >
          {numbers && <span className="pr-2.5 text-right text-muted tabular-nums select-none">{number ?? row.oldLine}</span>}
          <span className={`text-center select-none ${row.kind === '+' ? 'text-easy' : row.kind === '-' ? 'text-hard' : ''}`} aria-hidden>
            {row.kind === ' ' ? '' : row.kind}
          </span>
          <code className="pr-3 whitespace-pre-wrap text-ink [overflow-wrap:anywhere]" dangerouslySetInnerHTML={{ __html: html || '&nbsp;' }} />
        </div>
        {under.map((note, index) => note.body && (
          <div key={index} className={`font-sans ${NOTE_EDGE[note.tone]}`}>
            {note.body}
          </div>
        ))}
      </Fragment>
    )
  }

  return (
    <div
      ref={box}
      tabIndex={onPick ? 0 : undefined}
      role={onPick ? 'group' : undefined}
      aria-label={onPick ? `${path}. Use the arrow keys to point at a line.` : undefined}
      onKeyDown={onKeyDown}
      className={`diff py-1.5 font-mono text-[12.5px] leading-[1.65] outline-none ${className}`}
    >
      {shown.map(line)}
    </div>
  )
}
