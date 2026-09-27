import type { Problem, TestCase } from '../types'
import referencePython from './adapter-payment-gateways.reference.py?raw'
import runnerPython from './adapter-payment-gateways.runner.py?raw'
import starterPython from './adapter-payment-gateways.starter.py?raw'

const description = `
<h3>Objective</h3>
<p>Implement one adapter for each of three payment vendors, so that all three can
be used through one common interface. Then implement a router that takes
payments and refunds through that interface only.</p>

<p>The starter contains the vendor classes <code>StripeApi</code>,
<code>PayPalService</code> and <code>LegacyBankGateway</code>. They cannot be
edited. Each adapter receives one vendor object in its constructor.</p>

<p>The starter also defines the common interface:</p>

<pre><code>class PaymentProcessor:
    name: str
    def charge(self, amount_cents, currency) -&gt; str
    def refund(self, txn_id) -&gt; str</code></pre>

<p>The test harness adds its own processor to routers. It inherits from nothing
in the starter, wraps no vendor, and has exactly this interface:</p>

<pre><code>class CryptoAdapter:
    name = 'crypto'
    def charge(self, amount_cents, currency) -&gt; str
    def refund(self, txn_id) -&gt; str</code></pre>

<p>It accepts only the currency <code>BTC</code> and answers in the common
format, for example <code>'ok cx-1'</code> or <code>'failed currency'</code>.</p>

<p>Implement the following classes:</p>

<pre><code>class StripeAdapter(PaymentProcessor):
    name = 'stripe'
    def __init__(self, api)
    def charge(self, amount_cents, currency) -&gt; str
    def refund(self, txn_id) -&gt; str


class PayPalAdapter(PaymentProcessor):
    name = 'paypal'
    def __init__(self, service)
    def charge(self, amount_cents, currency) -&gt; str
    def refund(self, txn_id) -&gt; str


class BankAdapter(PaymentProcessor):
    name = 'bank'
    def __init__(self, gateway)
    def charge(self, amount_cents, currency) -&gt; str
    def refund(self, txn_id) -&gt; str


class PaymentRouter:
    def __init__(self)
    def add(self, processor) -&gt; None
    def names(self) -&gt; str
    def pay(self, amount_cents, currency) -&gt; str
    def refund(self, txn_id) -&gt; str</code></pre>

<h3>Vendor APIs</h3>
<p><code>StripeApi</code> takes the amount as an <code>int</code> number of cents
and the currency in lowercase:</p>
<pre><code>api.create_charge(amount_in_cents, currency_code)   # returns a dict
api.create_refund(charge_id)                        # returns a dict</code></pre>
<ul>
  <li><code>create_charge</code> returns <code>{'status': 'succeeded', 'id': 'ch_1'}</code> on success. Charge ids are <code>'ch_1'</code>, <code>'ch_2'</code> and so on, counted per <code>StripeApi</code> object.</li>
  <li>An amount over <code>100000</code> cents returns <code>{'status': 'declined', 'message': 'limit exceeded'}</code>.</li>
  <li>An amount that is not an <code>int</code>, or a currency that is not lowercase, returns <code>{'status': 'error', ...}</code>.</li>
  <li><code>create_refund</code> returns <code>{'status': 'succeeded', 'id': 're_ch_1'}</code> for a charge id it issued and has not refunded yet. Otherwise it returns <code>{'status': 'error', 'message': 'no such charge'}</code>.</li>
</ul>

<p><code>PayPalService</code> takes the amount in major units as a string with
exactly two decimals, and the currency in uppercase. It answers with a
string:</p>
<pre><code>service.make_payment(amount_as_text, iso_currency)   # returns 'OK|ref' or 'ERR|reason'
service.cancel_payment(payment_ref)                  # returns 'OK|ref' or 'ERR|reason'</code></pre>
<ul>
  <li><code>make_payment('12.50', 'USD')</code> returns <code>'OK|pp-1'</code> on success. References are <code>'pp-1'</code>, <code>'pp-2'</code> and so on, counted per <code>PayPalService</code> object.</li>
  <li>An amount not written with exactly two decimals, such as <code>'12.5'</code>, returns <code>'ERR|bad amount'</code>.</li>
  <li>A currency that is not uppercase returns <code>'ERR|bad currency'</code>.</li>
  <li>An amount over <code>500.00</code> returns <code>'ERR|limit exceeded'</code>.</li>
  <li><code>cancel_payment('pp-1')</code> returns <code>'OK|pp-1-c'</code> for a reference it issued and has not cancelled yet. Otherwise it returns <code>'ERR|unknown payment'</code>.</li>
</ul>

<p><code>LegacyBankGateway</code> takes one dict holding the amount in cents and
the currency in uppercase. It answers with a tuple of a status code and a
reference:</p>
<pre><code>gateway.submit({'amt': 2500, 'cur': 'USD'})   # returns (status, reference)
gateway.reverse(reference)                    # returns (status, reference)</code></pre>
<ul>
  <li><code>submit</code> returns <code>(201, 'BNK0001')</code> on success. References are <code>'BNK0001'</code>, <code>'BNK0002'</code> and so on, counted per <code>LegacyBankGateway</code> object.</li>
  <li>It carries <code>'USD'</code> and <code>'EUR'</code> only. Any other currency returns <code>(402, '')</code>.</li>
  <li>An amount of <code>0</code> or less returns <code>(400, '')</code>.</li>
  <li><code>reverse('BNK0001')</code> returns <code>(200, 'BNK0001R')</code> for a reference it issued and has not reversed yet. Otherwise it returns <code>(404, '')</code>.</li>
</ul>

<h3>Common format</h3>
<ul>
  <li><code>charge</code> and <code>refund</code> on every processor return <code>'ok &lt;reference&gt;'</code> on success. The reference is the vendor's reference, unchanged.</li>
  <li>On failure they return <code>'failed &lt;reason&gt;'</code>. The reason is one of four words: <code>'limit'</code>, <code>'currency'</code>, <code>'unknown'</code> or <code>'error'</code>.</li>
  <li><code>amount_cents</code> is always an <code>int</code> number of cents. <code>currency</code> can arrive in any case, such as <code>'usd'</code> or <code>'USD'</code>.</li>
  <li>Every method returns a <code>str</code>. No dict, tuple or <code>None</code> leaves an adapter.</li>
</ul>

<h3>Extensibility requirement</h3>
<p><code>PaymentRouter</code> must work with any object that has
<code>name</code>, <code>charge</code> and <code>refund</code>, including the
harness's own processor. The router must not check the type of a processor,
and must not refer to any vendor name, unit or error format.</p>

<h3>StripeAdapter.charge(amount_cents, currency)</h3>
<p>Charge through <code>StripeApi</code> and return the result in the common format.</p>
<p>Requirements:</p>
<ul>
  <li>Call <code>create_charge(amount_cents, currency.lower())</code>.</li>
  <li>Status <code>'succeeded'</code>: return <code>'ok '</code> plus the id, for example <code>'ok ch_1'</code>.</li>
  <li>Status <code>'declined'</code>: return <code>'failed limit'</code>.</li>
  <li>Any other status: return <code>'failed error'</code>.</li>
</ul>

<h3>StripeAdapter.refund(txn_id)</h3>
<p>Refund through <code>StripeApi</code> and return the result in the common format.</p>
<p>Requirements:</p>
<ul>
  <li>Call <code>create_refund(txn_id)</code>.</li>
  <li>Status <code>'succeeded'</code>: return <code>'ok '</code> plus the id, for example <code>'ok re_ch_1'</code>.</li>
  <li>Any other status: return <code>'failed unknown'</code>.</li>
</ul>

<h3>PayPalAdapter.charge(amount_cents, currency)</h3>
<p>Charge through <code>PayPalService</code> and return the result in the common format.</p>
<p>Requirements:</p>
<ul>
  <li>Convert the amount to major units written with exactly two decimals: <code>1250</code> becomes <code>'12.50'</code>, <code>5</code> becomes <code>'0.05'</code>, <code>50000</code> becomes <code>'500.00'</code>.</li>
  <li>Call <code>make_payment(amount_text, currency.upper())</code>.</li>
  <li>Translate the answer with this table:</li>
</ul>
<pre><code>'OK|&lt;ref&gt;'             -&gt; 'ok &lt;ref&gt;'
'ERR|limit exceeded'   -&gt; 'failed limit'
'ERR|bad currency'     -&gt; 'failed currency'
'ERR|unknown payment'  -&gt; 'failed unknown'
any other 'ERR|...'    -&gt; 'failed error'</code></pre>

<h3>PayPalAdapter.refund(txn_id)</h3>
<p>Cancel the payment through <code>PayPalService</code> and return the result in the common format.</p>
<p>Requirements:</p>
<ul>
  <li>Call <code>cancel_payment(txn_id)</code>.</li>
  <li>Translate the answer with the same table as <code>charge</code>. <code>'OK|pp-1-c'</code> becomes <code>'ok pp-1-c'</code>, and <code>'ERR|unknown payment'</code> becomes <code>'failed unknown'</code>.</li>
</ul>

<h3>BankAdapter.charge(amount_cents, currency)</h3>
<p>Charge through <code>LegacyBankGateway</code> and return the result in the common format.</p>
<p>Requirements:</p>
<ul>
  <li>Call <code>submit({'amt': amount_cents, 'cur': currency.upper()})</code>.</li>
  <li>Status <code>201</code>: return <code>'ok '</code> plus the reference, for example <code>'ok BNK0001'</code>.</li>
  <li>Status <code>402</code>: return <code>'failed currency'</code>.</li>
  <li>Any other status: return <code>'failed error'</code>.</li>
</ul>

<h3>BankAdapter.refund(txn_id)</h3>
<p>Reverse the charge through <code>LegacyBankGateway</code> and return the result in the common format.</p>
<p>Requirements:</p>
<ul>
  <li>Call <code>reverse(txn_id)</code>.</li>
  <li>Status <code>200</code>: return <code>'ok '</code> plus the reference, for example <code>'ok BNK0001R'</code>.</li>
  <li>Status <code>404</code>: return <code>'failed unknown'</code>.</li>
  <li>Any other status: return <code>'failed error'</code>.</li>
</ul>

<h3>PaymentRouter.add(processor)</h3>
<p>Register a processor. Returns nothing.</p>
<p>Requirements:</p>
<ul>
  <li>Accept any object with <code>name</code>, <code>charge</code> and <code>refund</code>.</li>
  <li>Keep processors in the order they are added. <code>pay</code> tries them in that order.</li>
  <li>If a processor with the same <code>name</code> was already added, raise <code>ValueError('duplicate processor: stripe')</code> with that name, and do not add it.</li>
</ul>

<h3>PaymentRouter.names()</h3>
<p>Return the names of the added processors, in the order they were added, joined by a single space, for example <code>'paypal stripe bank'</code>.</p>
<p>Requirements:</p>
<ul>
  <li>Return <code>'-'</code> when no processor has been added.</li>
</ul>

<h3>PaymentRouter.pay(amount_cents, currency)</h3>
<p>Return <code>'&lt;name&gt; ok &lt;reference&gt;'</code> for the first processor that accepts the charge, for example <code>'stripe ok ch_1'</code>.</p>
<p>Requirements:</p>
<ul>
  <li>Call <code>charge(amount_cents, currency)</code> on each processor in the order they were added.</li>
  <li>Stop at the first result that starts with <code>'ok '</code>. Do not call the remaining processors.</li>
  <li>Remember which processor issued the reference, so <code>refund</code> can find it.</li>
  <li>If every processor fails, or no processor has been added, return <code>'declined'</code>.</li>
</ul>

<h3>PaymentRouter.refund(txn_id)</h3>
<p>Return <code>'&lt;name&gt; &lt;result&gt;'</code>, where <code>result</code> is what the issuing processor's <code>refund</code> returned, for example <code>'paypal ok pp-1-c'</code> or <code>'stripe failed unknown'</code>.</p>
<p>Requirements:</p>
<ul>
  <li>Call <code>refund(txn_id)</code> on the processor that issued <code>txn_id</code> through this router's <code>pay</code>, and on no other processor.</li>
  <li>If this router never issued <code>txn_id</code>, return <code>'unknown txn'</code> and call no processor.</li>
  <li>A reference stays linked to its processor after a refund. Refunding it again calls the same processor again.</li>
</ul>

<h3>Constraints</h3>
<ul>
  <li><code>amount_cents</code> is an <code>int</code>, <code>0</code> or more. <code>2500</code> means 25.00.</li>
  <li><code>currency</code> is a three letter code in uppercase or lowercase.</li>
  <li>Each adapter gets its own vendor object, so reference numbers start at 1 for each adapter.</li>
</ul>

<h3>Important</h3>
<p>The tests call the adapters directly and through routers, and compare every
returned string exactly. They read <code>processor.name</code> as an attribute,
not a method.</p>
<p>PayPal takes major units as text with exactly two decimals. Sending the cent
value as dollars charges 100 times the amount, and <code>str(1250 / 100)</code>
gives <code>'12.5'</code>, which PayPal rejects with
<code>'ERR|bad amount'</code>.</p>

<h3>Example</h3>
<pre><code>stripe = StripeAdapter(StripeApi())
stripe.charge(1250, 'USD')    # 'ok ch_1'
stripe.refund('ch_1')         # 'ok re_ch_1'

router = PaymentRouter()
router.add(stripe)
router.names()                # 'stripe'
router.pay(1250, 'USD')       # 'stripe ok ch_2'</code></pre>
`

export const adapterPaymentGateways: Problem = {
  slug: 'adapter-payment-gateways',
  title: 'Adapter: Payment Gateways',
  difficulty: 'Hard',
  budgetMinutes: 75,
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

<h3>Follow-ups the interviewer will reach for</h3>
<ul>
  <li><strong>Idempotency.</strong> Retrying a charge without an idempotency key double charges. This is the first thing a payments interviewer asks.</li>
  <li><strong>Partial failure.</strong> The vendor call times out but succeeded. Now you need reconciliation, not a retry.</li>
  <li><strong>Circuit breaking.</strong> A processor failing every call should be skipped, which is a Decorator over the processor interface rather than a change to the router.</li>
  <li><strong>Testing.</strong> Because the router depends only on the interface, a fake processor is a test double with no mocking framework required.</li>
  <li><strong>Two-way adapters.</strong> Webhooks arrive in vendor shape too, so the same boundary has to translate inbound events, not just outbound calls.</li>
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
