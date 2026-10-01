import type { Problem, ReviewSpec } from '../types'
import checkoutBefore from './review-promo-codes/before/shop/checkout.py?raw'
import checkoutAfter from './review-promo-codes/after/shop/checkout.py?raw'
import promoAfter from './review-promo-codes/after/shop/promo.py?raw'
import testPromoAfter from './review-promo-codes/after/tests/test_promo.py?raw'

const review: ReviewSpec = {
  title: 'Add promo codes to checkout',
  author: 'jordan-lee',
  description: `
<p>Adds promo codes to checkout. A code takes either a percentage or a fixed
amount off, and can carry a minimum spend, an expiry date and a usage cap.</p>
<ul>
  <li>New <code>shop/promo.py</code> looks a code up, checks it still applies
  and prices the discount.</li>
  <li><code>quote()</code> and <code>checkout()</code> take an optional
  <code>promo_code</code>. Tax is now worked out on the discounted subtotal.
  Free shipping is still judged on the cart before the discount, which is
  what marketing asked for.</li>
  <li>If a code is invalid the customer gets a clear error and nothing is
  charged.</li>
  <li>Codes are stored upper case, so lookups ignore case.</li>
</ul>
<p>Tests cover percentage, fixed and expired codes. Expiry dates are stored
in UTC.</p>
`,
  files: [
    { path: 'shop/promo.py', before: '', after: promoAfter },
    { path: 'shop/checkout.py', before: checkoutBefore, after: checkoutAfter },
    { path: 'tests/test_promo.py', before: '', after: testPromoAfter },
  ],
  issues: [
    {
      id: 'discount-exceeds-subtotal',
      file: 'shop/promo.py',
      anchor: '    return promo.amount_off_cents',
      severity: 'critical',
      title: 'A fixed discount larger than the cart makes the total negative',
      explanation: `
<p>Nothing caps the discount at the subtotal. A $20 off code on a $5 cart
returns 2000 cents of discount, <code>Quote.total_cents</code> goes negative,
and <code>charge()</code> is called with a negative amount. Depending on the
payment provider that is either an error at the last step of checkout or a
refund to the customer's card for money they never paid.</p>
<p>A percentage over 100 does the same thing, so clamp both branches, not just
this one.</p>
`,
      fix: `if promo.percent_off is not None:
    discount = subtotal_cents * promo.percent_off // 100
else:
    discount = promo.amount_off_cents
return min(discount, subtotal_cents)`,
    },
    {
      id: 'naive-expiry',
      file: 'shop/promo.py',
      anchor: 'if promo.expires_at < datetime.now():',
      severity: 'major',
      title: 'Expiry compares a UTC timestamp with local time',
      explanation: `
<p><code>expires_at</code> is stored in UTC, but <code>datetime.now()</code> is
the server's local time with no timezone attached. Python compares the two
naive values as if they were in the same zone, so on a server running at
UTC-5 every code lives five hours past its expiry, and at UTC+9 it dies nine
hours early.</p>
<p>The tests build their dates with the same <code>datetime.now()</code>, so
they agree with the bug and cannot catch it.</p>
`,
      fix: `from datetime import datetime, timezone

# store expires_at as an aware UTC datetime, then:
if promo.expires_at <= datetime.now(timezone.utc):
    raise PromoError("this code has expired")`,
    },
    {
      id: 'max-uses-off-by-one',
      file: 'shop/promo.py',
      anchor: 'if promo.uses > promo.max_uses:',
      severity: 'minor',
      title: 'A code capped at 100 uses can be used 101 times',
      explanation: `
<p>With <code>max_uses = 100</code> and <code>uses = 100</code> the check is
<code>100 &gt; 100</code>, which is false, so the hundred and first order gets
the discount. The cap is the number of uses allowed, so the code is used up
once <code>uses</code> reaches it.</p>
`,
      fix: `if promo.uses >= promo.max_uses:
    raise PromoError("this code has been used up")`,
    },
    {
      id: 'redeem-lost-update',
      file: 'shop/promo.py',
      anchor: 'new_uses = promo.uses + 1',
      extra: 1,
      severity: 'major',
      title: 'Redeeming reads the count, adds one in Python and writes it back',
      explanation: `
<p>Two checkouts that redeem the same code at the same moment both read
<code>uses = 41</code>, both write 42, and one redemption disappears. A
popular code shared on social media is exactly the case where this happens
hundreds of times, so the usage cap stops meaning anything.</p>
<p>The cap is also only checked at quote time, long before this write, so even
an atomic increment would let a code go over its limit. Do the check and the
increment in one statement and look at how many rows it touched.</p>
`,
      fix: `def redeem(code):
    updated = db.execute(
        "UPDATE promo_codes SET uses = uses + 1 "
        "WHERE code = ? AND uses < max_uses",
        (code.strip().upper(),),
    )
    if updated == 0:
        raise PromoError("this code has been used up")`,
    },
    {
      id: 'invalid-code-swallowed',
      file: 'shop/checkout.py',
      anchor: '    except PromoError:',
      extra: 2,
      severity: 'major',
      title: 'An invalid code is dropped silently and the full price is charged',
      explanation: `
<p>The description says an invalid code shows the customer an error and
charges nothing. The code does the opposite: it catches
<code>PromoError</code>, quotes again without the code and charges the full
price. The customer typed a code, saw no complaint, and pays more than they
were expecting. That is a support ticket at best and a chargeback at
worst.</p>
<p>The <code>PromoError</code> message was written for the customer. Let it
reach the caller so the checkout page can show it.</p>
`,
      fix: `def checkout(cart, region, card_token, promo_code=None):
    q = quote(cart, region, promo_code)  # PromoError reaches the page
    receipt = charge(card_token, q.total_cents)
    if promo_code:
        redeem(promo_code)
    return {"total_cents": q.total_cents, "receipt_id": receipt.id}`,
    },
    {
      id: 'expired-test-asserts-nothing',
      file: 'tests/test_promo.py',
      anchor: 'def test_expired_code_is_rejected():',
      extra: 6,
      severity: 'minor',
      title: 'The expired code test passes whether or not the code is rejected',
      explanation: `
<p>If <code>discount_for</code> raises, the <code>except</code> swallows it and
the test passes. If it does not raise, nothing fails either, so the test
passes. It cannot fail, which means it is not testing expiry at all.</p>
`,
      fix: `def test_expired_code_is_rejected():
    expired = make_promo(expires_at=datetime.now(timezone.utc) - timedelta(days=1))
    with mock.patch.object(promo, "find", return_value=expired):
        with pytest.raises(promo.PromoError):
            promo.discount_for("SAVE10", 5000)`,
    },
  ],
}

export const reviewPromoCodes: Problem = {
  slug: 'review-promo-codes',
  title: 'Review: Promo Codes at Checkout',
  difficulty: 'Easy',
  budgetMinutes: 25,
  category: 'review',
  group: 'review',
  topics: ['Code review', 'Money', 'Time zones', 'Testing'],
  oopFocus: [
    'Reading a diff against what its description promises',
    'Checking every boundary a new rule introduces: zero, the cap, the subtotal',
    'Telling a real bug from code that only looks unusual',
  ],
  summary:
    'Review a pull request that adds promo codes to checkout. Six problems hide in about 130 changed lines, next to code that only looks wrong.',
  description:
    '<p>Review a pull request that adds promo codes to checkout. Comment on every line that should not merge as written.</p>',
  levels: [],
  hints: [
    'Read the description first, then check each claim against the code. One of them is not true.',
    'For every number the PR compares, ask what happens exactly at the limit and just past it.',
    'Follow a $20 off code through a $5 cart all the way to charge().',
    'A test that wraps the call in try and except has to fail somewhere when the call does not raise.',
  ],
  editorial: `
<p>This PR is small enough to read twice, and reading it twice in two
different ways is the habit it trains.</p>

<h3>First pass: the description against the code</h3>
<p>Most of the description holds up: tax is worked out on
<code>sub - discount</code>, free shipping is judged before the discount as
marketing asked, and <code>find()</code> upper cases the code before looking
it up. Two claims do not. "Nothing is charged" for an invalid code turns out
to be a <code>try</code> that falls back to the full price, and "tests cover
expired codes" is true of a test name only. A claim in a description is a test
case you get for free, so check every one.</p>

<h3>Second pass: the new module, boundary by boundary</h3>
<p><code>discount_for</code> is a row of comparisons, and each one has an edge
to probe:</p>
<ul>
  <li>Expiry: what time is <code>now()</code>, and what zone is
  <code>expires_at</code> in? The dataclass comment says UTC. The call does not
  pass one.</li>
  <li>The cap: at <code>uses == max_uses</code>, is the code used up? With
  <code>&gt;</code> it is not.</li>
  <li>The discount: can it be larger than what it is taken from? Nothing stops
  it, and the total goes negative.</li>
</ul>
<p>Then look at the write. <code>redeem</code> reads a count, adds one in
Python and writes the result back, the textbook lost update.</p>

<h3>Last: the tests</h3>
<p>For each test, ask what change to the code would make it fail. For the
expired code test the answer is none.</p>

<h3>What is not a bug</h3>
<p>Some lines here look wrong and are fine, and commenting on them costs you
precision:</p>
<ul>
  <li><code>subtotal_cents * promo.percent_off // 100</code> is integer
  arithmetic on cents. Flooring a discount by under a cent is the usual
  rule.</li>
  <li><code>code.strip().upper()</code> goes into a parameterised query. It is
  neither an injection nor a lookup bug, since codes are stored upper
  case.</li>
  <li><code>shipping(sub)</code> on the undiscounted subtotal is the stated
  business rule.</li>
</ul>
`,
  starter: {},
  runner: {},
  reference: {},
  loadTests: () => Promise.resolve([]),
  review,
}
