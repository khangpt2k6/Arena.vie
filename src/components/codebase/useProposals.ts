import { useCallback, useEffect, useRef, useState } from 'react'
import type { ProposedWrite } from '../../lib/ai/agent'
import type { Answered } from '../../lib/ai/loop'
import { takeOf } from '../../lib/rook'
import type { AgentKind } from '../../lib/replay/types'
import type { Tape } from '../../lib/replay/useTape'
import type { AgentWorkspace } from './AgentPanel'
import { landing } from './OfferPane'
import type { Decision, Offer } from './OfferPane'

/** Files that decide what counts as right. Auto-edit never covers them. */
const ALWAYS_ASK = /^(tests\/|README\.md$)/

/** A diff on screen, and the way to hand the answer back to whoever wrote it. */
export interface Pending {
  change: ProposedWrite
  by?: string
  resolve: (answer: Answered) => void
}

/**
 * The edits an agent wants to make. Each one is recorded, shown, and written
 * only after a yes, whoever the agent is.
 */
export function useProposals({
  workspace,
  tape,
  kind,
  onOffer,
  onNo,
}: {
  workspace: AgentWorkspace
  tape: Tape
  kind: AgentKind
  /** Told about each diff that needs an answer, and null once it has one. */
  onOffer?: (offer: Offer | null) => void
  /** Takes over after a no, wherever it was given. It has to resolve the diff itself, at once or after hearing the reason. */
  onNo: (turnedDown: Pending) => void
}) {
  const [autoAccept, setAutoAccept] = useState(false)
  const [pending, setPending] = useState<Pending | null>(null)
  // Diffs of this visit's writes, by call id. Not saved: a reload shows the new content instead.
  const [diffs, setDiffs] = useState<Record<string, { before: string; after: string }>>({})
  const pendingRef = useRef(pending)
  pendingRef.current = pending
  const autoRef = useRef(autoAccept)
  autoRef.current = autoAccept

  /** `by` is what the agent calls itself, when it has a name of its own. */
  const propose = (change: ProposedWrite, signal?: AbortSignal, by?: string): Promise<Answered> => {
    setDiffs((current) => ({ ...current, [change.id]: { before: change.before ?? '', after: change.after } }))
    tape.note((recorder) => recorder.proposed(change.id, change.path, change.after, change.reason, kind, { take: takeOf(change.id), by }))
    if (autoRef.current && !ALWAYS_ASK.test(change.path)) {
      // Before the write, so the recorder does not take it for typing.
      tape.note((recorder) => recorder.decided(change.id, true, true))
      workspace.write(change.path, change.after)
      return Promise.resolve('auto')
    }
    return new Promise((resolve) => {
      if (signal?.aborted) return resolve(false)
      setPending({ change, by, resolve })
    })
  }

  const decide = (choice: Decision) => {
    if (!pending) return
    const { change, resolve } = pending
    tape.note((recorder) => recorder.decided(change.id, choice !== 'no'))
    if (choice !== 'no') workspace.write(change.path, landing(change, workspace.read(change.path)).after)
    if (choice === 'always') setAutoAccept(true)
    setPending(null)
    if (choice === 'no') onNo(pending)
    else resolve(true)
  }
  const decideRef = useRef(decide)
  decideRef.current = decide

  /** Takes the diff off the screen without an answer, which is not a no. */
  const drop = useCallback(() => {
    pendingRef.current?.resolve(false)
    setPending(null)
  }, [])

  useEffect(() => {
    onOffer?.(pending ? { change: pending.change, by: pending.by, decide: (choice) => decideRef.current(choice) } : null)
  }, [onOffer, pending])
  useEffect(() => () => onOffer?.(null), [onOffer])
  useEffect(() => () => pendingRef.current?.resolve(false), [])

  return { pending, diffs, autoAccept, setAutoAccept, propose, decide, drop, forgetDiffs: useCallback(() => setDiffs({}), []) }
}
