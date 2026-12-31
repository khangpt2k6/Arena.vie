import type { DiffPuzzle } from '../../problems/diffs/types'
import { Coded } from '../replay/Coded'
import { Rook } from '../Rook'

/** Hop: the code was fine. Topple: its bug was caught. Droop: its bug went out. */
export type Mood = 'hop' | 'topple' | 'droop'

/** What was asked for, and what Rook says it did. Reads the same whether the diff is right or wrong. */
export function Brief({ puzzle, mood }: { puzzle: DiffPuzzle; mood?: Mood }) {
  return (
    <header className="q-brief">
      <p className="q-from">
        <span className="q-rook" data-mood={mood}>
          <Rook size={36} />
        </span>
        <span>
          Rook <span className="q-ai">AI</span> wants to merge
        </span>
      </p>
      <h2 className="q-title">{puzzle.title}</h2>
      <p className="q-label">The ask</p>
      <p className="q-ask">
        <Coded text={puzzle.ask} />
      </p>
      <p className="q-label">Rook says</p>
      <p className="q-claim">
        <Coded text={puzzle.claim} />
      </p>
    </header>
  )
}
