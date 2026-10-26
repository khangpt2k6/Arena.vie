import Stripe from 'npm:stripe@17.7.0'
import { grantFromSession, serviceClient, stripeClient } from '../_shared/vip.ts'

/**
 * Stripe's side of a VIP purchase.
 *
 * Deployed without JWT verification (config.toml), since Stripe signs its
 * calls rather than sending a Supabase token. The signature is the check:
 * anything that does not verify against STRIPE_WEBHOOK_SECRET is dropped.
 *
 * Listens for checkout.session.completed, plus async_payment_succeeded for
 * a payment method that settles later. Point the Stripe endpoint at
 * <project>/functions/v1/stripe-webhook with both events.
 */

const cryptoProvider = Stripe.createSubtleCryptoProvider()

Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response('POST only.', { status: 405 })

  const stripe = stripeClient()
  const db = serviceClient()
  const secret = Deno.env.get('STRIPE_WEBHOOK_SECRET')
  if (!stripe || !db || !secret) return new Response('Payments are not set up.', { status: 503 })

  const signature = req.headers.get('Stripe-Signature')
  if (!signature) return new Response('No signature.', { status: 400 })

  // The raw body, byte for byte: the signature is over exactly this text.
  const payload = await req.text()
  let event: Stripe.Event
  try {
    event = await stripe.webhooks.constructEventAsync(payload, signature, secret, undefined, cryptoProvider)
  } catch (error) {
    return new Response(`Bad signature: ${error instanceof Error ? error.message : String(error)}`, { status: 400 })
  }

  if (event.type === 'checkout.session.completed' || event.type === 'checkout.session.async_payment_succeeded') {
    const session = event.data.object
    // An unpaid completion is a delayed method still settling. Its
    // async_payment_succeeded event comes later and grants then.
    if (session.payment_status === 'paid') {
      const granted = await grantFromSession(db, session)
      // A failed write answers 500 so Stripe retries it.
      if (!granted.ok) return new Response(granted.message, { status: 500 })
    }
  }

  return new Response(JSON.stringify({ received: true }), {
    headers: { 'Content-Type': 'application/json' },
  })
})
