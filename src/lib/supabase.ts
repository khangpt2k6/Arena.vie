import { createClient, type SupabaseClient } from '@supabase/supabase-js'

/**
 * Supabase is optional. With no credentials the app behaves exactly as it did
 * before: everything lives in localStorage and nothing leaves the browser.
 * Signing in only adds a copy that travels between machines.
 */
const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

export const supabase: SupabaseClient | null =
  url && anonKey
    ? createClient(url, anonKey, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          // The magic link comes back as a hash on whatever page it lands on.
          detectSessionInUrl: true,
        },
      })
    : null

export const isSupabaseConfigured = supabase !== null
