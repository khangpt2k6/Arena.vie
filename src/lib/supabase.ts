import { createClient, type SupabaseClient } from '@supabase/supabase-js'

/**
 * Supabase is optional. With no credentials the app behaves exactly as it did
 * before: everything lives in localStorage and nothing leaves the browser.
 * Signing in only adds a copy that travels between machines.
 */
// Optional chaining so Node scripts (no Vite, so no import.meta.env) can load the AI client.
const url = import.meta.env?.VITE_SUPABASE_URL as string | undefined
const anonKey = import.meta.env?.VITE_SUPABASE_ANON_KEY as string | undefined

export const supabase: SupabaseClient | null =
  url && anonKey
    ? createClient(url, anonKey, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          // The magic link comes back as a hash on whatever page it lands on.
          detectSessionInUrl: true,
        },
        realtime: {
          // Realtime throttles a client to ten messages a second by default.
          // A shared editor sends one per burst of typing plus cursor moves,
          // and at ten a second the throttle is what makes a room feel laggy
          // rather than the network. The client asks for a higher ceiling on
          // connect; the provider still coalesces so it stays well under it.
          params: { eventsPerSecond: 40 },
        },
      })
    : null

export const isSupabaseConfigured = supabase !== null

/** Where the project lives, for the few public endpoints the client library does not wrap. */
export const supabaseEndpoint: { url: string; anonKey: string } | null =
  url && anonKey ? { url, anonKey } : null
