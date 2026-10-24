import { useSyncExternalStore } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase, isSupabaseConfigured, supabaseEndpoint } from './supabase'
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
  supabase.auth.onAuthStateChange((event, session) => {
    // A profile save hands back a new session for the same account. Take it
    // for the new metadata, but there is nothing to pull: progress did not move.
    if (event === 'USER_UPDATED' && session && session.user.id === snapshot.session?.user.id) {
      set({ session })
      return
    }
    void adopt(session)
  })
}

export type OAuthProvider =
  | 'google'
  | 'github'
  | 'apple'
  | 'azure'
  | 'discord'
  | 'gitlab'
  | 'linkedin_oidc'

let enabled: Promise<ReadonlySet<string>> | null = null

/**
 * Which sign in providers are switched on in the Supabase project.
 *
 * Read from the project's public auth settings, the same endpoint the
 * dashboard's provider list reflects, so turning a provider on there is all it
 * takes for its button to appear. A button for a provider that is off would
 * send the user to a raw "Unsupported provider" error page, so a failed read
 * means no buttons, and the magic link is still there.
 */
export function enabledProviders(): Promise<ReadonlySet<string>> {
  if (!supabaseEndpoint) return Promise.resolve(new Set())
  const { url, anonKey } = supabaseEndpoint
  enabled ??= fetch(`${url}/auth/v1/settings`, { headers: { apikey: anonKey } })
    .then((response) => (response.ok ? response.json() : { external: {} }))
    .then(
      (settings: { external?: Record<string, boolean> }) =>
        new Set(
          Object.entries(settings.external ?? {})
            .filter(([, on]) => on === true)
            .map(([name]) => name),
        ),
    )
    .catch(() => {
      // Try again on the next panel that opens rather than caching a failure.
      enabled = null
      return new Set<string>()
    })
  return enabled
}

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
    options: {
      redirectTo: window.location.href,
      // Microsoft only returns an email address when asked for it, and an
      // account with no email cannot be told apart from a new one.
      scopes: provider === 'azure' ? 'email' : undefined,
    },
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

export async function signInWithPassword(
  email: string,
  password: string,
): Promise<{ ok: boolean; message: string }> {
  if (!supabase) {
    return { ok: false, message: 'This build has no Supabase credentials.' }
  }
  const { error } = await supabase.auth.signInWithPassword({ email, password })
  if (!error) return { ok: true, message: '' }
  // An account made from a magic link or a provider has no password, and
  // Supabase answers that the same way as a wrong one.
  if (error.code === 'invalid_credentials') {
    return {
      ok: false,
      message: 'Wrong email or password. No password yet? Use the email link below.',
    }
  }
  return { ok: false, message: error.message }
}

/**
 * Makes an account with a password.
 *
 * The project confirms email on its own right now, so this comes back with a
 * session and onAuthStateChange signs the user in. If confirmation is ever
 * switched on there is no session yet, and the user is told to check the inbox.
 */
export async function signUpWithPassword(
  email: string,
  password: string,
): Promise<{ ok: boolean; message: string }> {
  if (!supabase) {
    return { ok: false, message: 'This build has no Supabase credentials.' }
  }
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { emailRedirectTo: window.location.origin },
  })
  if (error) {
    if (error.code === 'user_already_exists') {
      return { ok: false, message: 'That email already has an account. Sign in instead.' }
    }
    return { ok: false, message: error.message }
  }
  if (!data.session) return { ok: true, message: `Check ${email} to confirm your account.` }
  return { ok: true, message: '' }
}

export async function signOut(): Promise<void> {
  if (!supabase) return
  stopPushing()
  await supabase.auth.signOut()
}
