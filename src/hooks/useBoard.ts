import { useCallback, useEffect, useState } from 'react'
import type { Entrant } from '../lib/leaderboard'
import { avatarFrom } from '../lib/profile'
import { supabase } from '../lib/supabase'

interface BoardRow {
  id: string
  name: string | null
  avatar: Record<string, unknown> | null
  solved: [string, number][] | null
  is_me: boolean
}

/** A name for an account that never picked one. The address never leaves the server. */
function anonymousName(id: string): string {
  const number = parseInt(id.slice(0, 6), 16) % 9000
  return `Night owl ${1000 + (Number.isFinite(number) ? number : 0)}`
}

const toEntrant = (row: BoardRow): Entrant => ({
  id: row.id,
  name: row.name?.trim() || anonymousName(row.id),
  ...avatarFrom(row.avatar),
  solves: (row.solved ?? []).map(([slug, seconds]) => [slug, seconds * 1000] as const),
  me: row.is_me,
})

interface Board {
  /** Every account with a solve, best first. */
  entrants: Entrant[]
  state: 'loading' | 'ready' | 'error'
}

const NOBODY: Board = { entrants: [], state: 'ready' }
const LOADING: Board = { entrants: [], state: 'loading' }

/**
 * The accounts on the leaderboard, and whether they came.
 *
 * The function behind it answers a signed in account only
 * (20261110000000_leaderboard.sql), so a guest never asks.
 */
export function useBoard(userId: string | undefined): Board & { retry: () => void } {
  const [board, setBoard] = useState(supabase && userId ? LOADING : NOBODY)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!supabase || !userId) {
      setBoard(NOBODY)
      return
    }
    let live = true
    setBoard(LOADING)
    void supabase.rpc('leaderboard', { p_limit: 100 }).then(({ data, error }) => {
      if (!live) return
      setBoard(
        error || !Array.isArray(data)
          ? { entrants: [], state: 'error' }
          : { entrants: (data as BoardRow[]).map(toEntrant), state: 'ready' },
      )
    })
    return () => {
      live = false
    }
  }, [attempt, userId])

  const retry = useCallback(() => setAttempt((count) => count + 1), [])
  return { ...board, retry }
}
