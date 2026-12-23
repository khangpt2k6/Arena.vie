import { useSyncExternalStore } from 'react'
import { FunctionsHttpError } from '@supabase/supabase-js'
import type { Session } from '@supabase/supabase-js'
import { supabase } from './supabase'
import { VIP_OPEN_TO_ALL } from './vipInfo'

/**
 * Whether the signed in account has VIP, and whether it is an admin.
 *
 * Read from Postgres (`my_plan`), never decided here: a row in vip_members
 * only the Stripe functions and an admin can write, or an address on the admin
 * list. Anyone signed out, on a room guest session, or on a build without
 * Supabase is on the free plan.
 *
 * While VIP_OPEN_TO_ALL is on (the free trial), everyone on the free plan is
 * reported as VIP with `trial` set, so every gate in the app opens at once.
 */

export interface Plan {
  /** 'loading' while a signed in account's plan is on its way. */
  status: 'loading' | 'ready'
  vip: boolean
  admin: boolean
  source: 'stripe' | 'admin' | null
  since: string | null
  /** VIP only because the free trial is on, not paid for or granted. */
  trial: boolean
}

export { ADMIN_CONTACT, VIP_PRICE } from './vipInfo'

const FREE: Plan = { status: 'ready', vip: false, admin: false, source: null, since: null, trial: false }

/** During the free trial an account without VIP is shown as having it. */
function withTrial(next: Plan): Plan {
  return VIP_OPEN_TO_ALL && !next.vip ? { ...next, vip: true, trial: true } : next
}

let plan: Plan = withTrial(supabase ? { ...FREE, status: 'loading' } : FREE)
let userId: string | null = null
let generation = 0
const listeners = new Set<() => void>()

function set(next: Plan): void {
  plan = withTrial(next)
  for (const listener of listeners) listener()
}

function read(): Plan {
  return plan
}

function listen(onChange: () => void): () => void {
  listeners.add(onChange)
  return () => listeners.delete(onChange)
}

export function usePlan(): Plan {
  return useSyncExternalStore(listen, read, read)
}

/** Asks Postgres again, e.g. after a payment or a grant. */
export async function refreshPlan(): Promise<Plan> {
  if (!supabase || !userId) {
    set(FREE)
    return plan
  }
  const mine = ++generation
  const { data, error } = await supabase.rpc('my_plan')
  // A sign out or a second refresh got there first.
  if (mine !== generation) return plan
  if (error || !data) {
    set(FREE)
    return plan
  }
  const row = data as { vip?: boolean; admin?: boolean; source?: Plan['source']; since?: string | null }
  set({
    status: 'ready',
    vip: Boolean(row.vip),
    admin: Boolean(row.admin),
    source: row.source ?? null,
    since: row.since ?? null,
    trial: false,
  })
  return plan
}

function adopt(session: Session | null): void {
  const next = session && !session.user.is_anonymous ? session.user.id : null
  if (next === userId && plan.status === 'ready') return
  userId = next
  if (!next) {
    generation += 1
    set(FREE)
    return
  }
  set({ ...FREE, status: 'loading' })
  void refreshPlan()
}

if (supabase) {
  void supabase.auth.getSession().then(({ data }) => adopt(data.session))
  supabase.auth.onAuthStateChange((event, session) => {
    // A changed address can change the answer, so that one asks again.
    if (event === 'USER_UPDATED' && session && session.user.id === userId) {
      void refreshPlan()
      return
    }
    adopt(session)
  })
}

/** The error message a function sent back, rather than supabase-js's generic one. */
async function functionError(error: unknown): Promise<string> {
  if (error instanceof FunctionsHttpError) {
    try {
      const body = (await error.context.json()) as { error?: string }
      if (body.error) return body.error
    } catch {
      // Not JSON. Fall through.
    }
  }
  return error instanceof Error ? error.message : 'Something went wrong.'
}

/** Opens Stripe Checkout. Only returns when it could not, with the reason. */
export async function startCheckout(): Promise<string> {
  if (!supabase) return 'This build has no backend to take payments.'
  const { data, error } = await supabase.functions.invoke<{ url?: string }>('vip-checkout', {
    body: { action: 'start' },
  })
  if (error) return functionError(error)
  if (!data?.url) return 'Stripe returned no checkout page.'
  window.location.assign(data.url)
  return ''
}

/** The return trip from Checkout: has this session been paid, and is VIP on? */
export async function confirmCheckout(sessionId: string): Promise<{ vip: boolean; message: string }> {
  if (!supabase) return { vip: false, message: 'This build has no backend.' }
  const { data, error } = await supabase.functions.invoke<{ vip?: boolean; message?: string }>('vip-checkout', {
    body: { action: 'confirm', sessionId },
  })
  if (error) return { vip: false, message: await functionError(error) }
  const current = await refreshPlan()
  return { vip: Boolean(data?.vip) || current.vip, message: data?.message ?? '' }
}

export interface VipMember {
  email: string
  source: 'stripe' | 'admin'
  note: string | null
  granted_by: string | null
  granted_at: string
  amount_cents: number | null
  currency: string | null
  has_account: boolean
}

export async function listVipMembers(): Promise<{ members: VipMember[]; error: string }> {
  if (!supabase) return { members: [], error: 'No backend.' }
  const { data, error } = await supabase.rpc('admin_list_vip')
  return { members: (data as VipMember[] | null) ?? [], error: error?.message ?? '' }
}

export async function grantVip(email: string, note: string): Promise<string> {
  if (!supabase) return 'No backend.'
  const { error } = await supabase.rpc('admin_grant_vip', { p_email: email, p_note: note || null })
  return error?.message ?? ''
}

export async function revokeVip(email: string): Promise<string> {
  if (!supabase) return 'No backend.'
  const { error } = await supabase.rpc('admin_revoke_vip', { p_email: email })
  return error?.message ?? ''
}
