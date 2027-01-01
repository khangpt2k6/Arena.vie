import { useSyncExternalStore } from 'react'
import type { Session } from '@supabase/supabase-js'
import { desktop, siteOrigin } from './desktop'
import { supabase, isSupabaseConfigured, supabaseEndpoint } from './supabase'
import { leaveRounds } from './replay/store'
import { claimWork, dropSession, forgetWork, OWNER_KEY, sealStore, storeOwner } from './storage'
import { pullFromCloud, pushNow, startPushing, stopPushing } from './sync'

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

let leaving = false

/**
 * Load the page again, because what it shows is no longer what this browser
 * holds. An open editor would otherwise save its old text over the new.
 */
function startOver(): void {
  leaving = true
  stopPushing()
  sealStore()
  // Nothing on this page is worth keeping any more, so no leave prompt.
  window.addEventListener('beforeunload', (event) => event.stopImmediatePropagation(), true)
  window.location.reload()
}

/** Take the work of the account that left off the page, and set aside what only this browser has. */
function clearOut(account: string, sent = false): void {
  forgetWork(account, sent)
  // Another tab can save once more before it hears of this. So sweep again on
  // the way out, unless it has let the next account in already.
  window.addEventListener('pagehide', () => {
    if (!storeOwner()) forgetWork()
  })
  startOver()
}

/** Whether a draft belongs to the problem on this page. */
function onScreen(draft: string): boolean {
  const slug = /\/problem\/([^/]+)/.exec(window.location.pathname)?.[1]
  return draft.startsWith(`${slug}::`)
}

async function adopt(session: Session | null): Promise<void> {
  if (leaving) return
  if (!session || session.user.is_anonymous) {
    stopPushing()
    set({ session: null, guest: session, state: 'signed-out', detail: undefined })
    return
  }
  const id = session.user.id
  const owner = storeOwner()
  if (owner && owner !== id) {
    // The last account lost its session without signing out, so its work is
    // still here. It must not go up under this one.
    await within(LAST_PUSH_MS, leaveRounds(owner))
    if (!leaving) clearOut(owner)
    return
  }
  if (claimWork(id)) {
    startOver()
    return
  }
  set({ session, guest: null, state: 'syncing', detail: undefined })
  try {
    // Pull first so a second machine sees what the first one did, then start
    // pushing so anything done here goes back up.
    const taken = await pullFromCloud(id)
    if (!taken) return
    if (taken.some(onScreen)) {
      startOver()
      return
    }
    startPushing(id)
    set({ state: 'ready' })
  } catch (error) {
    if (snapshot.session?.user.id === id) set({ state: 'error', detail: (error as Error).message })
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
  // Another tab signed out or changed accounts, and cleared the work this one
  // still shows. It could not reach what only this tab keeps.
  window.addEventListener('storage', (event) => {
    if (event.key !== OWNER_KEY || !event.oldValue) return
    sessionStorage.clear()
    startOver()
  })
}

/** Where a sign in that started in the app comes out. That page on the website hands it back. */
const comeBack = () => (desktop ? `${siteOrigin()}/signed-in` : window.location.origin)

/** The code from that page, which only the app that asked can turn into a session. */
export async function finishSignIn(code: string): Promise<void> {
  const { error } = (await supabase?.auth.exchangeCodeForSession(code)) ?? {}
  if (error) console.warn('sign in', error.message)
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
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider,
    options: {
      redirectTo: desktop ? comeBack() : window.location.href,
      skipBrowserRedirect: desktop !== undefined,
      // Microsoft only returns an email address when asked for it, and an
      // account with no email cannot be told apart from a new one.
      scopes: provider === 'azure' ? 'email' : undefined,
    },
  })
  if (error) return { ok: false, message: error.message }
  if (desktop && data.url) {
    desktop.openSignIn(data.url)
    return { ok: true, message: 'Go on in your browser. It brings you back here.' }
  }
  // On success the browser is already navigating away, so nothing to report.
  return { ok: true, message: '' }
}

export async function sendMagicLink(email: string): Promise<{ ok: boolean; message: string }> {
  if (!supabase) {
    return { ok: false, message: 'This build has no Supabase credentials.' }
  }
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: comeBack() },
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
    options: { emailRedirectTo: comeBack() },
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

/** How long signing out waits for the last changes to reach the account, and then for the session to end there. */
const LAST_PUSH_MS = 8000
const SIGN_OUT_MS = 3000

/** False when `work` fails or is not done in time. */
function within<T>(ms: number, work: Promise<T>): Promise<T | false> {
  return Promise.race([
    work.catch(() => false as const),
    new Promise<false>((resolve) => window.setTimeout(resolve, ms, false)),
  ])
}

/**
 * Signs out and clears this account's work, chats and model key from the site,
 * so the next person here finds none of it. What the account has no copy of
 * waits in this browser for the same account to sign in again.
 */
export async function signOut(): Promise<void> {
  if (!supabase) return
  const id = snapshot.session?.user.id
  if (!id) {
    await supabase.auth.signOut()
    return
  }
  set({ state: 'syncing', detail: undefined })
  const [sent] = await Promise.all([within(LAST_PUSH_MS, pushNow()), within(LAST_PUSH_MS, leaveRounds(id))])
  await within(SIGN_OUT_MS, supabase.auth.signOut())
  // Offline the library keeps a session whose token has run out, and a dead
  // line holds it up for minutes. Whoever asked to leave is out either way.
  dropSession()
  clearOut(id, sent)
}
