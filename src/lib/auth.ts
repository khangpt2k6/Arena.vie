import { useSyncExternalStore } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase, isSupabaseConfigured } from './supabase'
import { pullFromCloud, startPushing, stopPushing } from './sync'

export type SyncState = 'off' | 'signed-out' | 'syncing' | 'ready' | 'error'

interface AuthSnapshot {
  /** A real account. Null for somebody signed out or in a room as a guest. */
  session: Session | null
  /**
   * The anonymous session a candidate gets from typing a room code. It only
   * exists to give their seat, chat and timeline an auth.uid() for the room
   * policies to check. Everything outside the rooms reads `session`, so a guest
   * is still treated as signed out: no sync, no unlocked problems.
   */
  guest: Session | null
  state: SyncState
  detail?: string
}

let snapshot: AuthSnapshot = {
  session: null,
  guest: null,
  state: isSupabaseConfigured ? 'signed-out' : 'off',
}

const listeners = new Set<() => void>()

function set(next: Partial<AuthSnapshot>): void {
  snapshot = { ...snapshot, ...next }
  for (const listener of listeners) listener()
}

function read(): AuthSnapshot {
  return snapshot
}

function listen(onChange: () => void): () => void {
  listeners.add(onChange)
  return () => listeners.delete(onChange)
}

/** Re-renders whenever the session or the sync state moves. */
export function useAuth(): AuthSnapshot {
  return useSyncExternalStore(listen, read, read)
}

async function adopt(session: Session | null): Promise<void> {
  if (!session || session.user.is_anonymous) {
    stopPushing()
    set({ session: null, guest: session, state: 'signed-out', detail: undefined })
    return
  }
  set({ session, guest: null, state: 'syncing', detail: undefined })
  try {
    // Pull first so a second machine sees what the first one did, then start
    // pushing so anything done here goes back up.
    await pullFromCloud(session.user.id)
    startPushing(session.user.id)
    set({ state: 'ready' })
  } catch (error) {
    set({ state: 'error', detail: (error as Error).message })
  }
}

if (supabase) {
  void supabase.auth.getSession().then(({ data }) => adopt(data.session))
  supabase.auth.onAuthStateChange((_event, session) => {
    void adopt(session)
  })
}

export type OAuthProvider = 'google' | 'github'

/**
 * Hands the browser to the provider and comes back to the page you left.
 *
 * `redirectTo` is the current URL rather than the origin so a solver sent to
 * sign in from a problem lands back on that problem. Supabase checks it against
 * the project's redirect allow list, so a URL that is not listed fails there
 * rather than silently dropping the user on the home page.
 */
export async function signInWithProvider(
  provider: OAuthProvider,
): Promise<{ ok: boolean; message: string }> {
  if (!supabase) {
    return { ok: false, message: 'This build has no Supabase credentials.' }
  }
  const { error } = await supabase.auth.signInWithOAuth({
    provider,
    options: { redirectTo: window.location.href },
  })
  if (error) return { ok: false, message: error.message }
  // On success the browser is already navigating away, so nothing to report.
  return { ok: true, message: '' }
}

export async function sendMagicLink(email: string): Promise<{ ok: boolean; message: string }> {
  if (!supabase) {
    return { ok: false, message: 'This build has no Supabase credentials.' }
  }
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: window.location.origin },
  })
  if (error) return { ok: false, message: error.message }
  return { ok: true, message: `Check ${email} for the sign in link.` }
}

export async function signOut(): Promise<void> {
  if (!supabase) return
  stopPushing()
  await supabase.auth.signOut()
}
