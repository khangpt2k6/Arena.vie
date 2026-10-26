import { createClient } from 'npm:@supabase/supabase-js@2'
import { VIP_PRICE_CENTS, grantFromSession, serviceClient, stripeClient } from '../_shared/vip.ts'

/**
 * Buying VIP.
 *
 * `{ action: 'start' }` opens a one time Stripe Checkout session and hands
 * back its URL. `{ action: 'confirm', sessionId }` is the return trip: it asks
 * Stripe whether that session is paid and writes the VIP row if it is, so the
 * buyer is not left waiting on the webhook. The webhook still writes it too,
 * for a buyer who closes the tab before coming back.
 *
 * Secrets: STRIPE_SECRET_KEY (required), STRIPE_PRICE_ID (optional),
 * SITE_URL (fallback for where Checkout sends the buyer back to).
 */

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

function reply(status: number, body: Record<string, unknown>): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, 'Content-Type': 'application/json' },
  })
}

const fail = (status: number, message: string) => reply(status, { error: message })

/** Where Checkout sends the buyer back to: the page they came from, else SITE_URL. */
function siteOrigin(req: Request): string | null {
  for (const raw of [req.headers.get('origin'), Deno.env.get('SITE_URL')]) {
    if (!raw) continue
    try {
      const url = new URL(raw)
      if (url.protocol === 'https:' || url.protocol === 'http:') return url.origin
    } catch {
      // Not a URL. Try the next one.
    }
  }
  return null
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS })
  if (req.method !== 'POST') return fail(405, 'POST only.')

  const stripe = stripeClient()
  const db = serviceClient()
  if (!stripe || !db) return fail(503, 'Payments are not set up on the server yet.')

  const authorization = req.headers.get('Authorization') ?? ''
  const { data } = await db.auth.getUser(authorization.replace(/^Bearer\s+/i, ''))
  const user = data.user
  if (!user || user.is_anonymous || !user.email) return fail(401, 'Sign in with an account to buy VIP.')
  const email = user.email.toLowerCase()

  let body: { action?: string; sessionId?: string }
  try {
    body = await req.json()
  } catch {
    return fail(400, 'The request is not JSON.')
  }

  if (body.action === 'confirm') {
    if (typeof body.sessionId !== 'string' || !body.sessionId.startsWith('cs_')) {
      return fail(400, 'No Checkout session to confirm.')
    }
    let session
    try {
      session = await stripe.checkout.sessions.retrieve(body.sessionId)
    } catch {
      return fail(404, 'Stripe does not know that session.')
    }
    // A session id in a URL is not a secret, so it only counts for the account that opened it.
    if (session.client_reference_id !== user.id) return fail(403, 'That payment belongs to another account.')
    const granted = await grantFromSession(db, session)
    return reply(200, { vip: granted.ok, status: session.payment_status, message: granted.message })
  }

  if (body.action !== 'start') return fail(400, 'Unknown action.')

  // Asked as the caller, so an admin, who is VIP without a row, is caught too.
  const url = Deno.env.get('SUPABASE_URL')!
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!
  const asCaller = createClient(url, anonKey, {
    auth: { persistSession: false },
    global: { headers: { Authorization: authorization } },
  })
  const { data: plan } = await asCaller.rpc('my_plan')
  if ((plan as { vip?: boolean } | null)?.vip) return fail(409, 'This account already has VIP.')

  const origin = siteOrigin(req)
  if (!origin) return fail(400, 'No site to send you back to after paying.')

  const priceId = Deno.env.get('STRIPE_PRICE_ID')
  try {
    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      line_items: [
        priceId
          ? { price: priceId, quantity: 1 }
          : {
              quantity: 1,
              price_data: {
                currency: 'usd',
                unit_amount: VIP_PRICE_CENTS,
                product_data: {
                  name: 'Arena.vie VIP',
                  description:
                    'Lifetime access: every track, company tags, the companies list, system design and AI rounds.',
                },
              },
            },
      ],
      customer_email: email,
      client_reference_id: user.id,
      metadata: { user_id: user.id, email },
      payment_intent_data: { metadata: { user_id: user.id, email } },
      allow_promotion_codes: true,
      success_url: `${origin}/vip?checkout=success&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/vip?checkout=cancelled`,
    })
    if (!session.url) return fail(502, 'Stripe returned no checkout page.')
    return reply(200, { url: session.url })
  } catch (error) {
    return fail(502, `Stripe refused the session: ${error instanceof Error ? error.message : String(error)}`)
  }
})
