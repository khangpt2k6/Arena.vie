import type { Problem, TestCase } from '../types'
import cases from './adapter-payment-gateways.tests.json'
import referencePython from './adapter-payment-gateways.reference.py?raw'
import runnerPython from './adapter-payment-gateways.runner.py?raw'
import starterPython from './adapter-payment-gateways.starter.py?raw'

const description = `
<p>Three payment vendors, three completely different APIs, and one checkout page that should not care. The Adapter pattern is the standard answer: wrap each vendor in a small translator that speaks one shape, and let the rest of the application know only that shape.</p>

<h3>The vendor code</h3>
<p>The top of the file holds <code>StripeApi</code>, <code>PayPalService</code> and <code>LegacyBankGateway</code>. Treat them as libraries you cannot edit. They disagree on everything.</p>
<ul>
  <li><code>StripeApi.create_charge(amount_in_cents, currency_code)</code> wants an int in cents and a lowercase currency, and returns a dict with a <code>status</code> of <code>succeeded</code>, <code>declined</code> or <code>error</code>. Charges over 100000 cents are declined. <code>create_refund(charge_id)</code> returns a dict too.</li>
  <li><code>PayPalService.make_payment(amount_as_text, iso_currency)</code> wants major units as a string with exactly two decimals and an uppercase currency, and returns <code>OK|ref</code> or <code>ERR|reason</code>. Payments over 500.00 fail. <code>cancel_payment(ref)</code> answers the same way.</li>
  <li><code>LegacyBankGateway.submit(payload)</code> wants one dict, <code>{'amt': cents, 'cur': 'USD'}</code>, and returns a pair of a status code and a reference. 201 is success, 402 is an unsupported currency, anything else is a failure. It only carries USD and EUR. <code>reverse(ref)</code> returns 200 or 404.</li>
</ul>

<h3>The interface everyone else sees</h3>
<ul>
  <li><code>name</code> is <code>stripe</code>, <code>paypal</code> or <code>bank</code>.</li>
  <li><code>charge(amount_cents, currency)</code> returns <code>ok TXN</code> or <code>failed REASON</code>.</li>
  <li><code>refund(txn_id)</code> returns <code>ok REFUND_ID</code> or <code>failed REASON</code>.</li>
</ul>
<p>Amounts always arrive as an int number of cents, and the currency arrives in any case. The adapter converts.</p>

<h3>The four reasons</h3>
<p>Every vendor error collapses into one of these words: <code>limit</code> for an amount the vendor refuses, <code>currency</code> for a currency it does not carry, <code>unknown</code> for a reference it does not recognise, and <code>error</code> for everything else.</p>

<h3>PaymentRouter</h3>
<ul>
  <li><code>add(processor)</code> appends a processor. A name that is already present raises <code>ValueError('duplicate processor: stripe')</code>.</li>
  <li><code>names()</code> returns the names in order, space separated, or <code>-</code> when empty.</li>
  <li><code>pay(amount_cents, currency)</code> tries each processor in order and returns <code>NAME ok TXN</code> for the first that succeeds, or <code>declined</code> when none do.</li>
  <li><code>refund(txn_id)</code> sends the refund back to the processor that took the money and returns <code>NAME ok REFUND_ID</code> or <code>NAME failed REASON</code>. A reference the router never issued returns <code>unknown txn</code>.</li>
</ul>

<h3>The deciding requirement</h3>
<p>The judge adds its own processor to the router. It wraps no vendor and inherits from nothing you wrote. A router that knows any vendor name, unit or error format fails those cases.</p>
`

export const adapterPaymentGateways: Problem = {
  slug: 'adapter-payment-gateways',
  title: 'Adapter: Payment Gateways',
  difficulty: 'Medium',
  category: 'pattern',
  topics: ['Adapter', 'Anti corruption layer', 'Integration'],
  oopFocus: [
    'Wrap a foreign API instead of spreading it through your code',
    'Normalise units, casing and error shapes at one boundary',
    'Keep a coordinator dependent on an interface, never on a vendor',
  ],
  summary:
    'Wrap three mismatched payment SDKs behind one interface, then route payments and refunds through them without naming a vendor.',
  description,
  levels: [],
  hints: [
    'Each adapter holds its vendor object and translates in both directions. It stores no state of its own.',
    'The conversions are the point: cents to a two decimal string for PayPal, lowercase for Stripe, one dict for the bank.',
    'Write the error translation as a small table per vendor. Chained if statements over raw vendor strings spread everywhere later.',
    'The router needs a map from transaction id to the processor that issued it, filled in at the moment a charge succeeds.',
    'Nothing inside PaymentRouter may mention Stripe, PayPal or the bank, not even in a comment about ordering.',
  ],
  editorial: `
<p>This is the pattern most people write at work without naming it. The value is not the wrapping, it is where the mess is allowed to live.</p>
<h3>One boundary, and nothing past it</h3>
<p>Cents against major units, lowercase against uppercase, dicts against pipe separated strings against status codes. All of that stops inside three small classes. If a single vendor detail leaks into the router, swapping a vendor stops being a one file change.</p>
<h3>Errors are part of the interface</h3>
<p>The easy half of an adapter is the happy path. The half people skip is the failure path, where Stripe says <code>declined</code>, PayPal says <code>ERR|limit exceeded</code> and the bank says 402. Collapsing those into four words is what makes the router able to reason about a failure at all.</p>
<h3>Why the router keeps an owner map</h3>
<p>A transaction id is only meaningful to the vendor that minted it. <code>ch_1</code> means nothing to PayPal. Recording the issuer at charge time is what makes a refund routable, and it is the reason <code>pay</code> returns the name alongside the id.</p>
<h3>Common traps</h3>
<ul>
  <li>Passing cents to PayPal, which happily charges a hundred times too much and still returns OK.</li>
  <li>Formatting the PayPal amount with <code>str(cents / 100)</code>, which produces <code>5.0</code> and is rejected.</li>
  <li>Letting a vendor error string escape the adapter, so the router grows vendor specific branches.</li>
  <li>Refunding by trying every processor until one works, which is guesswork and charges the wrong vendor a lookup.</li>
</ul>
`,
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  tests: cases as TestCase[],
}
