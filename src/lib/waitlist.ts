import { track } from './analytics'
import { supabase } from './supabase'

/**
 * The Pro waitlist on the landing page. One insert into public.waitlist and
 * nothing else: the table takes inserts from anyone and gives nothing back,
 * so there is no way to check an address first. A second signup for the same
 * address comes back as a unique violation, which is the answer to "am I
 * already on it".
 *
 * Every outcome is reported as it happened. A build without Supabase cannot
 * save anything, and saying so beats a thank you for an address that went
 * nowhere.
 */
export type WaitlistOutcome = 'joined' | 'already' | 'unavailable' | 'failed'

/** The same shape the table's check allows, so the form rejects what the database would. */
const EMAIL_SHAPE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/

export function normalizeEmail(raw: string): string {
  return raw.trim().toLowerCase()
}

export function looksLikeEmail(email: string): boolean {
  return email.length <= 254 && EMAIL_SHAPE.test(email)
}

export async function joinWaitlist(email: string, source = 'landing'): Promise<WaitlistOutcome> {
  if (!supabase) return 'unavailable'
  try {
    // No .select() after the insert: clients cannot read the table, and asking
    // for the row back would turn a successful insert into a policy error.
    const { error } = await supabase.from('waitlist').insert({ email, source })
    // The event says whether it was new, never which address it was.
    if (!error) {
      track('waitlist_joined', { already: false })
      return 'joined'
    }
    if (error.code === '23505') {
      track('waitlist_joined', { already: true })
      return 'already'
    }
    return 'failed'
  } catch {
    // Offline, or the request never left. Same answer to the visitor.
    return 'failed'
  }
}
