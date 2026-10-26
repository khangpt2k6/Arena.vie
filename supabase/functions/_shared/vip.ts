import Stripe from 'npm:stripe@17.7.0'
import { createClient } from 'npm:@supabase/supabase-js@2'
import type { SupabaseClient } from 'npm:@supabase/supabase-js@2'

/**
 * What the two Stripe functions share: the client, the price, and the one
 * write that turns a paid Checkout session into a VIP row.
 *
 * Secrets: STRIPE_SECRET_KEY (required), STRIPE_WEBHOOK_SECRET (the webhook
 * only), STRIPE_PRICE_ID (optional, a one time Price to sell instead of the
 * inline $14.99 below).
 */

export const VIP_PRICE_CENTS = 1499

export function stripeClient(): Stripe | null {
  const key = Deno.env.get('STRIPE_SECRET_KEY')
  if (!key) return null
  // The fetch client, since the default one wants Node's http module.
  return new Stripe(key, { httpClient: Stripe.createFetchHttpClient() })
}

/** The service role client. Bypasses RLS, which is the only way to write vip_members. */
export function serviceClient(): SupabaseClient | null {
  const url = Deno.env.get('SUPABASE_URL')
  const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  if (!url || !key) return null
  return createClient(url, key, { auth: { persistSession: false } })
}

/**
 * Grants VIP for a session Stripe says is paid. Safe to call twice for the
 * same session: the webhook and the return trip both do, and the second is an
 * update of the same row.
 */
export async function grantFromSession(
  db: SupabaseClient,
  session: Stripe.Checkout.Session,
): Promise<{ ok: boolean; message: string }> {
  if (session.payment_status !== 'paid') {
    return { ok: false, message: `Payment is ${session.payment_status}.` }
  }
  const email = (session.metadata?.email ?? session.customer_details?.email ?? session.customer_email ?? '')
    .trim()
    .toLowerCase()
  if (!email) return { ok: false, message: 'The session carries no email address.' }

  // granted_at is left out so a second write keeps the first time.
  const { error } = await db.from('vip_members').upsert(
    {
      email,
      user_id: session.client_reference_id ?? session.metadata?.user_id ?? null,
      source: 'stripe',
      stripe_session_id: session.id,
      amount_cents: session.amount_total,
      currency: session.currency,
      granted_by: 'stripe',
    },
    { onConflict: 'email' },
  )
  if (error) return { ok: false, message: error.message }
  return { ok: true, message: 'VIP granted.' }
}
