import { useEffect, useMemo, useState } from 'react'
import type { KeyboardEvent, ReactNode } from 'react'
import { fullDiff } from '../../lib/review'
import type { DiffPuzzle, SourceFile } from '../../problems/diffs/types'
import { DiffCount, DiffView } from '../diff/DiffView'
import type { LineNote } from '../diff/DiffView'

/** A file as it is, with no change in it. */
function Plain({ path, text }: SourceFile) {
  return <DiffView path={path} before={text.trimEnd()} after={text.trimEnd()} folded={false} />
}

/** The code: the diff with the file it leans on under it, or the tests Rook ran. */
export function Pane({
  puzzle,
  step,
  notes,
  top,
  picked,
  onPick,
  folded = false,
}: {
  puzzle: DiffPuzzle
  /** Moving on to another step brings the diff back to the front. */
  step?: string
  notes?: LineNote[]
  /** Said above the diff, when it is about all of it. */
  top?: ReactNode
  picked?: number
  onPick?: (line: number) => void
  /** How many lines in a row the diff has to leave alone for them to start folded away. They are often what it got wrong, so only where there is no room. */
  folded?: number | false
}) {
  const { path, context, tests } = puzzle
  // The line break a file ends in would show up as one more line, with a number and nothing on it.
  const before = puzzle.before.trimEnd()
  const after = puzzle.after.trimEnd()
  const [testing, setTesting] = useState(false)
  useEffect(() => setTesting(false), [step])
  const checks = useMemo(() => tests.text.match(/^\s*(async )?def test_/gm)?.length ?? 0, [tests])

  // The diff view starts at line 1. The change is where somebody wants to start.
  const startAtChange = (event: KeyboardEvent) => {
    if (!onPick || picked !== undefined || !/^Arrow(Up|Down)$/.test(event.key)) return
    const first = fullDiff(before, after).find((row) => row.kind === '+')
    if (first?.kind !== '+') return
    event.preventDefault()
    event.stopPropagation()
    onPick(first.newLine)
  }

  return (
    <div className="q-pane">
      <div className="q-tabs">
        <button type="button" aria-pressed={!testing} onClick={() => setTesting(false)} className={`tab q-tab ${testing ? '' : 'tab-active'}`}>
          <span className="q-tab-path">{path}</span>
          <DiffCount before={before} after={after} />
        </button>
        <button type="button" aria-pressed={testing} onClick={() => setTesting(true)} className={`tab q-tab q-tab-tests ${testing ? 'tab-active' : ''}`}>
          <svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="m3 8.500 3.300 3.300L13 4.800" />
          </svg>
          {checks} checks passed
        </button>
      </div>
      <div className="q-code" onKeyDownCapture={startAtChange}>
        {testing ? (
          <Plain {...tests} />
        ) : (
          <>
            {top}
            <DiffView path={path} before={before} after={after} notes={notes} picked={picked} onPick={onPick} folded={folded} />
            {context && (
              <>
                <p className="q-context">
                  {context.path} <span>not changed</span>
                </p>
                <Plain {...context} />
              </>
            )}
          </>
        )}
      </div>
    </div>
  )
}
