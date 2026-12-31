/** Where the project lives. Kept apart from the client, so asking "is there a backend" does not download it. */
const url = import.meta.env?.VITE_SUPABASE_URL as string | undefined
const anonKey = import.meta.env?.VITE_SUPABASE_ANON_KEY as string | undefined

export const supabaseEndpoint: { url: string; anonKey: string } | null = url && anonKey ? { url, anonKey } : null
export const isSupabaseConfigured = supabaseEndpoint !== null
