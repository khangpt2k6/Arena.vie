import type { Problem, TestCase } from '../types'
import referencePython from './adapter-payment-gateways.reference.py?raw'
import runnerPython from './adapter-payment-gateways.runner.py?raw'
import starterPython from './adapter-payment-gateways.starter.py?raw'

const description = `
<p>Three payment vendors with three unrelated APIs, and one checkout path that must not depend on any of them. Wrap each vendor in a translator that speaks one shape, then route payments through that shape alone.</p>

<h3>The vendor APIs</h3>
<p>The top of the starter holds <code>StripeApi</code>, <code>PayPalService</code> and <code>LegacyBankGateway</code>. They are libraries and cannot be edited. They agree on nothing.</p>
<ul>
  <li><code>StripeApi.create_charge(amount_in_cents, currency_code)</code> takes an <code>int</code> in cents and a lowercase currency, and returns a <code>dict</code> whose <code>'status'</code> key holds <code>'succeeded'</code>, <code>'declined'</code> or <code>'error'</code>. A charge over <code>100000</code> cents is declined. <code>create_refund(charge_id)</code> also returns a dict.</li>
  <li><code>PayPalService.make_payment(amount_as_text, iso_currency)</code> takes major units as a string with exactly two decimals and an uppercase currency, and returns <code>'OK|ref'</code> or <code>'ERR|reason'</code>. A payment over <code>500.00</code> fails. <code>cancel_payment(ref)</code> answers the same way.</li>
  <li><code>LegacyBankGateway.submit(payload)</code> takes one <code>dict</code> shaped <code>{'amt': 2500, 'cur': 'USD'}</code> and returns a <code>tuple</code> of an <code>int</code> status code and a reference. <code>201</code> is success, <code>402</code> is an unsupported currency, and anything else is a failure. It carries USD and EUR only. <code>reverse(ref)</code> returns <code>200</code> or <code>404</code>.</li>
</ul>

<h3>The common interface</h3>
<p>Write one adapter per vendor, each exposing:</p>
<pre><code>name: str                                                   # class attribute
def charge(self, amount_cents: int, currency: str) -> str
def refund(self, txn_id: str) -> str</code></pre>
<ul>
  <li><code>name</code> holds <code>'stripe'</code>, <code>'paypal'</code> or <code>'bank'</code>.</li>
  <li><code>charge(amount_cents, currency)</code> returns <code>'ok ch_1'</code> or <code>'failed limit'</code>. <code>currency</code> arrives in any case, and the adapter converts it to whatever its vendor wants.</li>
  <li><code>refund(txn_id)</code> returns <code>'ok re_ch_1'</code> or <code>'failed unknown'</code>.</li>
</ul>
<p>Every vendor error collapses into one of four reasons: <code>'limit'</code> for an amount the vendor refuses, <code>'currency'</code> for a currency it does not carry, <code>'unknown'</code> for a reference it does not recognise, and <code>'error'</code> for everything else.</p>

<h3>PaymentRouter</h3>
<pre><code>PaymentRouter()
def add(self, processor) -> None
def names(self) -> str
def pay(self, amount_cents: int, currency: str) -> str
def refund(self, txn_id: str) -> str</code></pre>
<ul>
  <li><code>add(processor)</code> registers any object with <code>name</code>, <code>charge</code> and <code>refund</code>. The order they are added is the order <code>pay</code> tries them. A name already present raises <code>ValueError('duplicate processor: stripe')</code>.</li>
  <li><code>names()</code> returns the names joined by a single space, or <code>'-'</code> when nothing has been added.</li>
  <li><code>pay(amount_cents, currency)</code> returns <code>'stripe ok ch_1'</code> for the first processor that succeeds, or <code>'declined'</code> when none do.</li>
  <li><code>refund(txn_id)</code> returns <code>'stripe ok re_ch_1'</code> or <code>'stripe failed unknown'</code>. A reference the router never issued returns <code>'unknown txn'</code>.</li>
</ul>

<h3>Extensibility requirement</h3>
<p>The judge adds its own processor to the router. It wraps no vendor and inherits from nothing in the starter. A router that knows any vendor name, unit or error format fails those cases.</p>

<h3>Output format</h3>
<pre><code>charge, refund ok     -> f'ok {reference}'
charge, refund failed -> f'failed {reason}'
router pay            -> f'{name} {charge_result}'
router refund         -> f'{name} {refund_result}'
router names          -> names joined by ' ', else '-'</code></pre>

<h3>Constraints</h3>
<ul>
  <li>Money crossing the common interface is always an <code>int</code> number of cents, so <code>2500</code> means twenty five dollars. Floats and decimal strings appear only inside an adapter, where its vendor demands them.</li>
  <li>Every method on the common interface returns a plain <code>str</code>. No dicts, no tuples, no <code>None</code>.</li>
</ul>
`

export const adapterPaymentGateways: Problem = {
  slug: 'adapter-payment-gateways',
  title: 'Adapter: Payment Gateways',
  difficulty: 'Hard',
  category: 'pattern',
  group: 'composition',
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
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Can I change the vendor SDKs?</strong> No. That constraint is the entire reason an adapter exists rather than a refactor.</li>
  <li><strong>What is the canonical unit?</strong> Integer cents, everywhere on our side. Pin this first, because every bug in this problem is a unit bug.</li>
  <li><strong>Do errors need to be normalised too?</strong> Yes. Most candidates adapt the happy path and leave three different error vocabularies leaking out.</li>
  <li><strong>Is a transaction id meaningful across vendors?</strong> No. It only means something to the vendor that minted it, which is why the router has to remember the issuer.</li>
  <li><strong>Is the adapter stateful?</strong> No. It holds a vendor object and translates, which makes it trivially shareable.</li>
  <li><strong>Is the processor order in the router policy or accident?</strong> Policy. It is the fallback order, so it belongs to whoever registers.</li>
</ul>

<h3>What kind of problem is this</h3>
<ul>
  <li>Incompatible interfaces that must be used through one of your own is <strong>Adapter</strong>, and this is the version everybody writes at work without naming it.</li>
  <li>Zoomed out it is an anti corruption layer: a boundary where a foreign model is translated into yours so the foreign model never spreads.</li>
  <li>The router on top is plain polymorphism plus a fallback policy. Keeping those two ideas in separate classes is what the question is measuring.</li>
</ul>

<h3>Entities and who owns what</h3>
<table>
  <tr><th>Class</th><th>Owns</th><th>Answers</th></tr>
  <tr><td>PaymentProcessor (contract)</td><td>a name</td><td>charge and refund, in our units and our vocabulary</td></tr>
  <tr><td>StripeAdapter</td><td>a StripeApi instance</td><td>cents to cents, lowercase currency, dict to our strings</td></tr>
  <tr><td>PayPalAdapter</td><td>a PayPalService instance</td><td>cents to a two decimal string, uppercase currency, pipe text to our strings</td></tr>
  <tr><td>BankAdapter</td><td>a LegacyBankGateway instance</td><td>one dict in, status codes to our strings</td></tr>
  <tr><td>PaymentRouter</td><td>an ordered processor list and a txn to processor map</td><td>who takes this payment, and who owns this refund</td></tr>
</table>

<h3>The thinking process, in order</h3>
<ol>
  <li>Write the target interface before looking at any vendor. If you write it after, it will be shaped like whichever vendor you read first.</li>
  <li>For each vendor, list the three mismatches: units, casing, and result shape. Solve them in that order.</li>
  <li>Write the error translation as a small explicit mapping, not as a chain of string comparisons scattered through the method.</li>
  <li>Check that no vendor word survives past the adapter boundary.</li>
  <li>Build the router last, and notice it needs an owner map the moment refunds appear.</li>
</ol>

<h3>The code that carries the idea</h3>
<pre><code>class PayPalAdapter(PaymentProcessor):
    def charge(self, amount_cents, currency):
        amount = '%.2f' % (int(amount_cents) / 100.0)     # cents to major units
        return self._translate(self._service.make_payment(amount, currency.upper()))

    def _translate(self, response):
        head, _, tail = response.partition('|')
        if head == 'OK':               return 'ok ' + tail
        if tail == 'limit exceeded':   return 'failed limit'
        if tail == 'unknown payment':  return 'failed unknown'
        return 'failed error'</code></pre>
<ul>
  <li>Both directions are translated in one class: the request going out and the response coming back.</li>
  <li><code>_translate</code> is shared by charge and refund because PayPal answers both the same way. Finding that symmetry is the difference between an adapter and a pile of if statements.</li>
  <li>In the router, <code>pay</code> records <code>self._owner[txn] = processor</code> the instant a charge succeeds. That one line is what makes a refund routable.</li>
</ul>

<h3>Complexity</h3>
<ul>
  <li><code>charge</code> and <code>refund</code> on an adapter: O(1) plus the vendor call.</li>
  <li><code>PaymentRouter.pay</code>: O(p) worst case, since it tries processors until one succeeds.</li>
  <li><code>PaymentRouter.refund</code>: O(1) through the owner map. Trying every processor instead would be O(p) and would send refund attempts to vendors that never took the money.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Passing cents to PayPal, which charges a hundred times too much and still returns OK.</li>
  <li>Formatting the PayPal amount with str of cents over 100, which produces 5.0 and is rejected.</li>
  <li>Letting a vendor error string escape, so the router grows vendor specific branches.</li>
  <li>Refunding by trying every processor until one works, which is guesswork dressed as a fallback.</li>
  <li>Putting the fallback order inside an adapter, which couples a vendor to the existence of the others.</li>
</ul>

<h3>Follow ups the interviewer will reach for</h3>
<ul>
  <li><strong>Idempotency.</strong> Retrying a charge without an idempotency key double charges. This is the first thing a payments interviewer asks.</li>
  <li><strong>Partial failure.</strong> The vendor call times out but succeeded. Now you need reconciliation, not a retry.</li>
  <li><strong>Circuit breaking.</strong> A processor failing every call should be skipped, which is a Decorator over the processor interface rather than a change to the router.</li>
  <li><strong>Testing.</strong> Because the router depends only on the interface, a fake processor is a test double with no mocking framework required.</li>
  <li><strong>Two way adapters.</strong> Webhooks arrive in vendor shape too, so the same boundary has to translate inbound events, not just outbound calls.</li>
</ul>
`,
  classMap: {
    nodes: [
      {
        name: 'PaymentRouter',
        owns: [
          'the processors it was handed'
        ],
        answers: [
          'who can take this payment',
          'who issued this transaction id'
        ]
      },
      {
        name: 'PaymentProcessor',
        owns: [
          'nothing, it is the shape the router understands'
        ],
        answers: [
          'charge this',
          'refund that'
        ]
      },
      {
        name: 'StripeAdapter',
        owns: [
          'a StripeApi'
        ],
        answers: [
          'cents and a currency, translated'
        ]
      },
      {
        name: 'PayPalAdapter',
        owns: [
          'a PayPalService'
        ],
        answers: [
          'cents turned into the text it wants'
        ]
      },
      {
        name: 'BankAdapter',
        owns: [
          'a LegacyBankGateway'
        ],
        answers: [
          'cents packed into its payload'
        ]
      },
      {
        name: 'StripeApi',
        owns: [
          'its own charge ids'
        ],
        answers: [
          'nothing the router asked for'
        ]
      },
      {
        name: 'PayPalService',
        owns: [
          'its own payment refs'
        ],
        answers: [
          'nothing the router asked for'
        ]
      },
      {
        name: 'LegacyBankGateway',
        owns: [
          'its own references'
        ],
        answers: [
          'nothing the router asked for'
        ]
      }
    ],
    edges: [
      {
        from: 'PaymentRouter',
        to: 'PaymentProcessor',
        label: 'holds n'
      },
      {
        from: 'PaymentProcessor',
        to: 'StripeAdapter',
        label: 'implemented by'
      },
      {
        from: 'PaymentProcessor',
        to: 'PayPalAdapter',
        label: 'implemented by'
      },
      {
        from: 'PaymentProcessor',
        to: 'BankAdapter',
        label: 'implemented by'
      },
      {
        from: 'StripeAdapter',
        to: 'StripeApi',
        label: 'wraps'
      },
      {
        from: 'PayPalAdapter',
        to: 'PayPalService',
        label: 'wraps'
      },
      {
        from: 'BankAdapter',
        to: 'LegacyBankGateway',
        label: 'wraps'
      }
    ],
    flows: {
      pay: [
        'PaymentRouter',
        'PaymentProcessor',
        'StripeAdapter',
        'StripeApi'
      ],
      refund: [
        'PaymentRouter',
        'PaymentProcessor',
        'PayPalAdapter',
        'PayPalService'
      ]
    }
  },
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  loadTests: () =>
    import('./adapter-payment-gateways.tests.json').then((module) => module.default as TestCase[]),
}
