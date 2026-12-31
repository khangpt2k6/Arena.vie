import { land, patchOf } from '../../lib/replay/patch'
import type { ProposedWrite } from '../../lib/ai/agent'
import { DiffCount, DiffView } from '../diff/DiffView'
import { Rook } from '../Rook'

export type Decision = 'yes' | 'always' | 'no'

/** A diff waiting for the candidate, and the way to answer it. */
export interface Offer {
  change: ProposedWrite
  /** What the agent calls itself, when it is one the candidate brought along. */
  by?: string
  decide: (choice: Decision) => void
}

/**
 * What a yes would write right now. The candidate can keep editing while a
 * diff is on screen, so it is worked out again from the file as it stands.
 */
export function landing(change: ProposedWrite, now: string | undefined): { before: string; after: string; clash: boolean } {
  const was = change.before ?? undefined
  const patch = patchOf(change.path, was, change.after)
  const { text, clash } = patch ? land(patch, was, now) : { text: change.after, clash: false }
  return { before: now ?? '', after: text ?? '', clash }
}

export function ClashNote() {
  return <p className="text-[12px] text-medium">You changed the same lines. Accepting this replaces your edit.</p>
}

/**
 * The agent's diff at full size, in the editor's place. Reading it properly is
 * the round, so it does not have to be done in a side panel. It is a tab like
 * any other: the rest of the project stays one click away while it waits.
 */
export function OfferPane({ offer, now, rook }: { offer: Offer; now: string | undefined; rook: boolean }) {
  const { change, by, decide } = offer
  const { before, after, clash } = landing(change, now)
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-2 border-b border-line px-4 py-2.5">
        {rook && <Rook size={30} />}
        <div className="min-w-0 flex-1 basis-56">
          <p className="text-[13.5px] font-bold text-ink">
            {rook ? 'Rook' : (by ?? 'The agent')} wants to {change.before === null ? 'add' : 'change'} <span className="font-mono text-[12.5px] font-semibold">{change.path}</span>
          </p>
          {change.reason && <p className="truncate text-[12.5px] text-muted" title={change.reason}>{change.reason}</p>}
          {clash && <ClashNote />}
        </div>
        <DiffCount before={before} after={after} />
        <div className="flex gap-2">
          <button type="button" onClick={() => decide('no')} className="btn-outline press h-9 px-4">
            Reject
          </button>
          <button type="button" onClick={() => decide('yes')} className="btn-brand press h-9 px-4">
            Accept
          </button>
        </div>
      </div>
      <div className="min-h-0 flex-1 overflow-auto">
        <DiffView path={change.path} before={before} after={after} />
      </div>
      <p className="shrink-0 border-t border-line px-4 py-1.5 text-[11.5px] text-muted">
        Not sure? Open other files or run the tests first. This tab waits.
      </p>
    </div>
  )
}
