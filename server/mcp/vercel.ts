/** What runs behind /mcp on Vercel. `npm run build` bundles this file, and api/mcp.js hands it over. */
import card from 'arena:card'
import icon from './icon.png'
import { supabaseRelay } from './relay'
import type { Relay } from './relay'
import { createArena } from './server'

// Written in by scripts/mcp-bundle.mjs.
const url = process.env.VITE_SUPABASE_URL
const anonKey = process.env.VITE_SUPABASE_ANON_KEY

const nowhere: Relay = {
  ask: () => Promise.reject(new Error('VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY were not set when this was built.')),
}

export default createArena({ relay: url && anonKey ? supabaseRelay(url, anonKey) : nowhere, page: '/problem/ai-ride-fares?agent=own', card, icon })
