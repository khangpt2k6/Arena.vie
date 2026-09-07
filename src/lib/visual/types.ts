import type { ComponentType } from 'react'
import type { TraceStep } from '../../problems/types'

/**
 * The contract every per problem visual implements.
 *
 * A visual never runs Python and never sees the solver's code. It replays the
 * `steps` already recorded on a sample case, folding one command at a time into
 * a state it can draw. Because the trace was recorded from the reference
 * solution, a visual built on it cannot drift from the problem statement, and
 * `scripts/check_visuals.ts` holds it to that by comparing the `out` this fold
 * produces against the `out` the trace recorded.
 */

export interface VisualFold<S> {
  state: S
  /** Lines this command printed. Checked against the recorded trace. */
  out: string[]
}

export interface VisualViewProps<S> {
  state: S
  /** The command that produced this state. Null on the opening frame. */
  step: TraceStep | null
  /** State before the command, so a view can animate what moved. */
  prev: S | null
}

export interface VisualAdapter<S> {
  /** Blank state, before the constructor command has run. */
  empty: () => S
  /**
   * Folds one command. Must be pure and must not mutate `state`, because the
   * player keeps every intermediate state so scrubbing backwards is free.
   */
  step: (state: S, step: TraceStep) => VisualFold<S>
  View: ComponentType<VisualViewProps<S>>
  /** One line above the player saying what to watch for. */
  caption: string
}

/**
 * The registry stores adapters over states it cannot name. Methods are
 * bivariant in TypeScript, so a concrete adapter is assignable to this.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type AnyVisualAdapter = VisualAdapter<any>

/** Walks a whole case, returning the state after every command plus the first. */
export function foldTrace<S>(
  adapter: VisualAdapter<S>,
  steps: TraceStep[],
): { states: S[]; out: string[][] } {
  const states: S[] = [adapter.empty()]
  const out: string[][] = []

  for (const step of steps) {
    const folded = adapter.step(states[states.length - 1], step)
    states.push(folded.state)
    out.push(folded.out)
  }

  return { states, out }
}
