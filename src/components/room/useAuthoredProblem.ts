import { useCallback, useEffect, useRef, useState } from 'react'
import { supabase } from '../../lib/supabase'
import {
  countCases,
  readAuthored,
  readCases,
  useAuthored as setRoomUsesAuthored,
} from '../../lib/room/problem'
import type { AuthoredCase, AuthoredProblem } from '../../lib/room/problem'

/**
 * The interviewer's own problem, live in every seat.
 *
 * `room_problems` and `room_cases` are both in the realtime publication, so a
 * candidate watches the statement and the case list appear while the
 * interviewer is still typing them. Realtime honours the same policies the
 * reads do, which means a hidden case never reaches a candidate's client, not
 * even as an event.
 *
 * ONE COMPROMISE, AND WHY.
 *
 * A `postgres_changes` binding is only real if it exists before the channel
 * joins: supabase-js ships the filter list inside the join payload and matches
 * the ids the server hands back, so a binding added to an already subscribed
 * channel is never streamed and never fires. `session.channel` is subscribed
 * inside `useRoomSession`, one synchronous statement after the channel reaches
 * React state, so by the time any consumer can touch it the join is already
 * gone. Binding here would have looked right and delivered nothing.
 *
 * So this hook opens its own channel for its own tables. Putting the two
 * bindings next to the `room_messages` one inside `useRoomSession` before
 * `subscribe()` would let them share the room's channel, and that is a change
 * inside `src/lib`, which this task is not allowed to make.
 */

export interface AuthoredState {
  /** `rooms.uses_custom_problem`: is this room running the authored problem? */
  enabled: boolean
  problem: AuthoredProblem | null
  /** What this seat is allowed to read. A candidate never sees hidden rows. */
  cases: AuthoredCase[]
  /** Honest to both parties, hidden ones included. */
  counts: { visible: number; hidden: number }
  /** The first read has landed, so an empty problem means empty, not pending. */
  ready: boolean
  error: string | null
  refresh: () => void
}

const EMPTY_COUNTS = { visible: 0, hidden: 0 }

/**
 * How often the counts are re read while the authored problem is live.
 *
 * A candidate gets no event for a hidden case, because the policy hides the
 * row from realtime exactly as it hides it from a select. The count comes from
 * a definer function instead, and the only way to notice it moved is to ask.
 */
const COUNT_POLL_MS = 20000

/**
 * Whether the room is on the authored problem.
 *
 * Exported because a write has to be checked against it. Postgres answers an
 * update that matches no row with a plain success, so a seat that is not the
 * owner flipping the switch gets a 204 and no change, which would show up in
 * the panel as "Saved" and be a lie.
 */
export async function readUsesCustom(roomId: string): Promise<boolean> {
  if (!supabase) return false
  const { data, error } = await supabase
    .from('rooms')
    .select('uses_custom_problem')
    .eq('id', roomId)
    .maybeSingle()
  if (error) throw new Error(error.message)
  return Boolean(data?.uses_custom_problem)
}

/**
 * Turns the room on or off the authored problem, and checks that it moved,
 * for the reason above.
 */
export async function setUsesCustom(roomId: string, on: boolean): Promise<void> {
  await setRoomUsesAuthored(roomId, on)
  if ((await readUsesCustom(roomId)) !== on) throw new Error('Room did not change.')
}

export function useAuthoredProblem(roomId: string): AuthoredState {
  const [enabled, setEnabled] = useState(false)
  const [problem, setProblem] = useState<AuthoredProblem | null>(null)
  const [cases, setCases] = useState<AuthoredCase[]>([])
  const [counts, setCounts] = useState(EMPTY_COUNTS)
  const [ready, setReady] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // A re read, without tearing the subscription down to get one.
  const again = useRef<() => void>(() => {})
  const refresh = useCallback(() => again.current(), [])

  useEffect(() => {
    if (!roomId || !supabase) {
      setReady(true)
      return
    }
    const api = supabase
    let cancelled = false
    let timer: ReturnType<typeof setTimeout> | null = null

    const load = async () => {
      try {
        const [usesCustom, authored, rows, tally] = await Promise.all([
          readUsesCustom(roomId),
          readAuthored(roomId),
          readCases(roomId),
          countCases(roomId),
        ])
        if (cancelled) return
        setEnabled(usesCustom)
        setProblem(authored)
        setCases(rows)
        setCounts(tally)
        setError(null)
      } catch (problemError) {
        if (!cancelled) setError((problemError as Error).message)
      } finally {
        if (!cancelled) setReady(true)
      }
    }

    // A burst of edits is one reload. The interviewer holds a key down in the
    // statement box and every seat would otherwise re read four times a second.
    const reload = () => {
      if (timer) clearTimeout(timer)
      timer = setTimeout(() => void load(), 140)
    }

    again.current = () => void load()

    const channel = api.channel(`authored:${roomId}`)
    channel
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'room_problems', filter: `room_id=eq.${roomId}` },
        reload,
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'room_cases', filter: `room_id=eq.${roomId}` },
        reload,
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'rooms', filter: `id=eq.${roomId}` },
        (change) => {
          const row = change.new as { uses_custom_problem?: boolean }
          if (cancelled) return
          if (typeof row.uses_custom_problem === 'boolean') setEnabled(row.uses_custom_problem)
          // The switch usually lands with the problem, so pick that up too.
          reload()
        },
      )
      .subscribe()

    void load()

    const poll = window.setInterval(() => {
      void countCases(roomId)
        .then((tally) => {
          if (!cancelled) setCounts(tally)
        })
        .catch(() => {
          // A missed count is not worth a banner. The next one will land, and
          // grading reads the counts again anyway.
        })
    }, COUNT_POLL_MS)

    return () => {
      cancelled = true
      again.current = () => {}
      if (timer) clearTimeout(timer)
      window.clearInterval(poll)
      void api.removeChannel(channel)
    }
  }, [roomId])

  return { enabled, problem, cases, counts, ready, error, refresh }
}
