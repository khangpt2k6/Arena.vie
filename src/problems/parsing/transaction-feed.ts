import type { Problem, TestCase } from '../types'
import referencePython from './transaction-feed.reference.py?raw'
import runnerPython from './transaction-feed.runner.py?raw'
import starterPython from './transaction-feed.starter.py?raw'

const description = `
<h3>Objective</h3>
<p>A bank data provider sends your app a feed of accounts and transactions as JSON, one payload at a time. Implement a class that loads these payloads and reports account balances and monthly spending, in integer cents.</p>
<p>The feed is messy. Amounts arrive as strings or as numbers. A card charge first shows up as pending and later comes back posted, under a new id. The same transaction can be sent twice. Some records are missing fields.</p>

<p>Implement the following class:</p>

<pre><code>class TransactionFeed:
    def __init__(self)
    def load(self, payload) -&gt; int
    def balance(self, account_id) -&gt; int | None
    def available(self, account_id) -&gt; int | None
    def spending(self, month) -&gt; dict[str, int]</code></pre>

<h3>The payload</h3>
<p>A payload is a string holding one JSON object:</p>
<pre><code>{
  "accounts": [
    {"account_id": "chk", "name": "Checking", "balances": {"opening": "1500.00"}}
  ],
  "transactions": [
    {"transaction_id": "t1", "account_id": "chk", "amount": "42.10",
     "date": "2026-09-03", "pending": true, "category": ["food", "groceries"]},
    {"transaction_id": "t3", "account_id": "chk", "amount": 45.6,
     "date": "2026-09-05", "pending": false, "pending_transaction_id": "t1"}
  ]
}</code></pre>
<ul>
  <li>If the payload is not valid JSON, or is valid JSON but not an object, the load changes nothing.</li>
  <li><code>accounts</code> and <code>transactions</code> are lists. A missing key, or a key holding anything other than a list, counts as an empty list.</li>
  <li>Every account in the payload is read before any transaction in it, so a transaction can use an account from the same payload. Inside each list, records are read in order.</li>
  <li>A record that is not a JSON object is skipped. Fields not named below are ignored.</li>
</ul>

<h3>Amounts</h3>
<ul>
  <li>An amount is in dollars. It is either a JSON number, or a string of an optional <code>-</code>, one or more digits, and optionally a <code>.</code> followed by one or more digits. Nothing else is allowed in the string: no <code>$</code>, no commas, no spaces, no <code>+</code>, no exponent.</li>
  <li>JSON <code>true</code> and <code>false</code> are not amounts, and neither is <code>null</code>, a list or an object.</li>
  <li>The amount must be a whole number of cents. <code>12.5</code>, <code>"12.50"</code> and <code>"12.500"</code> are all 1250 cents. <code>"12.345"</code> and <code>0.001</code> are malformed.</li>
  <li>An amount that breaks these rules makes its record malformed.</li>
  <li>A transaction amount is money leaving the account. A negative amount (a refund, a deposit) is money coming in.</li>
</ul>

<h3>Accounts</h3>
<ul>
  <li>An account record needs <code>account_id</code>, a non-empty string, and <code>balances</code>, an object whose <code>opening</code> is a valid amount. Otherwise it is malformed and skipped.</li>
  <li>An account whose id is already known is ignored. Its first opening balance stays.</li>
</ul>

<h3>Transactions</h3>
<ul>
  <li>A transaction record needs all of:
    <ul>
      <li><code>transaction_id</code>: a non-empty string,</li>
      <li><code>account_id</code>: a string naming an account that is known when the record is read,</li>
      <li><code>amount</code>: a valid amount,</li>
      <li><code>date</code>: a string of the form <code>YYYY-MM-DD</code>, that is four digits, <code>-</code>, two digits, <code>-</code>, two digits and nothing else (only the shape is checked),</li>
      <li><code>pending</code>: <code>true</code> or <code>false</code>.</li>
    </ul>
    A record that lacks one, or has one of the wrong type or shape, is malformed and skipped.</li>
  <li><code>category</code> is optional. When it is a list whose first item is a non-empty string, that string is the transaction's category. In every other case (missing, <code>null</code>, an empty list, a plain string, a list starting with something else) the category is <code>"uncategorized"</code>.</li>
  <li><code>pending_transaction_id</code> is optional and only read on a posted transaction (<code>pending</code> is <code>false</code>). It counts only when it is a non-empty string.</li>
</ul>

<h3>Duplicates and replacements</h3>
<ul>
  <li>A transaction whose id has been <strong>seen</strong> is ignored, even when its other fields differ. An id is seen once a transaction with that id is recorded.</li>
  <li>When a posted transaction with a <code>pending_transaction_id</code> is recorded, the pending transaction with that id is removed, if one is held. The posted one takes its place. If no such pending transaction is held, the posted one is simply recorded.</li>
  <li>The id a posted transaction names in <code>pending_transaction_id</code> is seen from then on. A pending transaction that arrives after the posted one that replaced it is ignored.</li>
  <li>A malformed record leaves no trace. It does not mark its id as seen and does not replace anything, so the same id can still arrive, well-formed, later.</li>
</ul>

<h3>TransactionFeed()</h3>
<p>Create a feed with no accounts and no transactions.</p>

<h3>TransactionFeed.load(payload)</h3>
<p>Read one payload. Return how many transactions it recorded.</p>
<p>Requirements:</p>
<ul>
  <li>Count only transactions that were recorded. Accounts, malformed records and ignored duplicates do not count. A posted transaction that replaces a pending one counts as one.</li>
  <li>Return <code>0</code> for a payload that is not a JSON object.</li>
</ul>

<h3>TransactionFeed.balance(account_id)</h3>
<p>Return the account's opening balance minus the amounts of its posted transactions, in cents.</p>
<p>Requirements:</p>
<ul>
  <li>Pending transactions do not count.</li>
  <li>Return <code>None</code> for an account that is not known.</li>
</ul>

<h3>TransactionFeed.available(account_id)</h3>
<p>Return <code>balance(account_id)</code> minus the amounts of the account's pending transactions that are still held, in cents.</p>
<p>Requirements:</p>
<ul>
  <li>A pending transaction that was replaced no longer counts. Its posted one counts in the balance instead.</li>
  <li>Return <code>None</code> for an account that is not known.</li>
</ul>

<h3>TransactionFeed.spending(month)</h3>
<p>Return a dict from category to the sum of the amounts of posted transactions dated in <code>month</code>, in cents, across every account.</p>
<p>Requirements:</p>
<ul>
  <li>A transaction is in the month when its date starts with <code>month</code> followed by <code>-</code>.</li>
  <li>Pending transactions do not count. A posted transaction counts in the month of its own date, not the date of the pending one it replaced.</li>
  <li>Refunds reduce their category. A category with at least one posted transaction in the month appears even when its sum is 0 or negative.</li>
  <li>Category names are compared exactly. <code>"Food"</code> and <code>"food"</code> are two categories.</li>
  <li>Return <code>{}</code> when nothing was posted in the month.</li>
</ul>

<h3>Constraints</h3>
<ul>
  <li><code>payload</code> is a string with no newline in it.</li>
  <li><code>month</code> is a string of the form <code>YYYY-MM</code>.</li>
  <li>An amount can have up to 15 digits before the decimal point. That is more than a float holds exactly.</li>
  <li>JSON numbers in a payload are written without an exponent.</li>
  <li>A <code>pending_transaction_id</code> never names a transaction on a different account.</li>
</ul>

<h3>Important</h3>
<p>The tests check the return value of every call. The runner prints cents as integers, <code>None</code> as <code>none</code>, and the <code>spending</code> dict sorted by category.</p>
<p>Money must stay exact. <code>int(float("19.99") * 100)</code> is <code>1998</code>, and <code>json.loads</code> turns <code>19.99</code> into a float before you ever see it. Pass <code>parse_float=Decimal</code> to <code>json.loads</code> so numbers arrive with the digits that were written, and convert strings with <code>Decimal</code> too.</p>
<p>In Python, <code>isinstance(True, int)</code> is <code>True</code>. Check for <code>bool</code> before you accept an int amount.</p>
<p>Validate a record completely before recording any part of it. A posted record that turns out to be malformed must not remove its pending transaction.</p>

<h3>Example</h3>
<pre><code>feed = TransactionFeed()
feed.load('{"accounts": [{"account_id": "chk", "balances": {"opening": "1500.00"}}], '
          '"transactions": ['
          '{"transaction_id": "t1", "account_id": "chk", "amount": "42.10", "date": "2026-09-03", '
          '"pending": true, "category": ["food", "groceries"]}, '
          '{"transaction_id": "t2", "account_id": "chk", "amount": 18.5, "date": "2026-09-04", '
          '"pending": false, "category": ["travel"]}]}')
# 2
feed.balance('chk')     # 148150 (150000 - 1850, the pending t1 does not count)
feed.available('chk')   # 143940 (148150 - 4210)

feed.load('{"transactions": ['
          '{"transaction_id": "t3", "account_id": "chk", "amount": "45.60", "date": "2026-09-05", '
          '"pending": false, "pending_transaction_id": "t1", "category": ["food", "groceries"]}, '
          '{"transaction_id": "t2", "account_id": "chk", "amount": 18.5, "date": "2026-09-04", '
          '"pending": false, "category": ["travel"]}, '
          '{"transaction_id": "t4", "account_id": "chk", "amount": "-5.25", "date": "2026-09-06", '
          '"pending": false, "category": ["food"]}, '
          '{"transaction_id": "t5", "account_id": "chk", "amount": "12.345", "date": "2026-09-06", '
          '"pending": false}]}')
# 2 (t3 replaces t1, t2 is a duplicate, t4 is a refund, t5 is malformed)
feed.balance('chk')         # 144115
feed.available('chk')       # 144115 (nothing pending any more)
feed.spending('2026-09')    # {'food': 4035, 'travel': 1850}
feed.balance('sav')         # None</code></pre>
`

export const transactionFeed: Problem = {
  slug: 'transaction-feed',
  title: 'Bank Transaction Feed',
  difficulty: 'Medium',
  budgetMinutes: 40,
  category: 'classic',
  group: 'parsing',
  topics: ['JSON', 'Money', 'Validation', 'Idempotency'],
  oopFocus: [
    'Keep money in integer cents from the moment it is parsed',
    'Validate a nested record completely before it changes any state',
    'Make loading idempotent by remembering what has been seen',
  ],
  summary:
    'Load nested JSON bank feeds with string and number amounts, pending charges that come back posted, duplicates and broken records, and report balances and spending in exact cents.',
  description,
  levels: [],
  hints: [
    'Start with the money. Write one function that takes whatever the amount field holds and returns int cents or None. Everything else gets easier once that is trustworthy.',
    'json.loads(payload, parse_float=Decimal) keeps a number like 19.99 as Decimal("19.99"). For strings, check the characters first, then Decimal(text). Multiply by 100 and reject anything that is not a whole number.',
    'Write a reader that turns one raw record into a clean transaction or None. Only once it says yes do you touch any state. That is what keeps a malformed posted record from removing its pending one.',
    'One set of seen ids handles three rules: duplicates in one payload, duplicates across payloads, and a pending transaction that arrives after the posted one that replaced it. Add the pending_transaction_id to the set when the posted one is recorded.',
    'Per account, keep the opening balance, a running total of posted cents, and a dict of pending id to cents. balance and available are then one subtraction each.',
    'For spending, key a dict by date[:7]. A posted transaction adds its cents to its category there. Pending ones never go in.',
  ],
  editorial: `
<p>There are three separate jobs here, and the bugs come from mixing them: turning raw JSON values into trustworthy values, deciding whether a transaction is new, and keeping the totals.</p>

<h3>Money first</h3>
<pre><code>def to_cents(value):
    if isinstance(value, str):
        whole, dot, fraction = value.removeprefix('-').partition('.')
        if not is_digits(whole) or (dot and not is_digits(fraction)):
            return None
        value = Decimal(value)
    if isinstance(value, bool) or not isinstance(value, (int, Decimal)):
        return None
    cents = value * 100
    if cents != int(cents):
        return None          # a fraction of a cent
    return int(cents)</code></pre>
<p>The payload is parsed with <code>json.loads(payload, parse_float=Decimal)</code>, so a JSON number never becomes a float. It arrives as an <code>int</code> or as a <code>Decimal</code> with exactly the digits that were written. Strings get their shape checked by hand, because <code>Decimal</code> itself accepts <code>"1e2"</code>, <code>" 12"</code> and <code>"NaN"</code>. After that both forms take the same path, and the whole-cents check is one comparison.</p>
<p>The float version fails in two different ways. <code>int(0.29 * 100)</code> is 28, because <code>0.29 * 100</code> is <code>28.999999999999996</code>. Rounding fixes that, but not the second way: past about 90 trillion dollars, a float cannot hold every cent, so <code>round(float("99999999999999.99") * 100)</code> is off by one. The tests have both.</p>
<p>The <code>bool</code> check is there because <code>True</code> is an <code>int</code> in Python, so <code>"amount": true</code> would otherwise be 100 cents.</p>

<h3>A record is all or nothing</h3>
<p>The reference reads each record into a small frozen <code>Transaction</code> or returns <code>None</code>, and only then records it. Checking <code>account_id</code> with <code>isinstance(..., str)</code> before looking it up matters too: a list in that field would make a dict lookup raise <code>TypeError</code>.</p>

<h3>Seen ids</h3>
<pre><code>def _record(self, transaction):
    self._seen.add(transaction.transaction_id)
    account = self._accounts[transaction.account_id]
    if transaction.pending:
        account.hold(transaction.transaction_id, transaction.cents)
        return
    if transaction.replaces is not None:
        self._seen.add(transaction.replaces)
        account.release(transaction.replaces)
    account.post(transaction.cents)
    ...</code></pre>
<p>One set answers every "have I seen this" question. A resend of <code>t2</code> is in it. A pending <code>p1</code> that arrives after the posted transaction that replaced it is in it, because recording the posted one added <code>p1</code>. Nothing else about the feed needs to remember history.</p>

<h3>Totals</h3>
<p>Each <code>Account</code> keeps its opening balance, a running total of posted cents and a dict of held pending amounts, so <code>balance</code> is one subtraction and <code>available</code> is two. Spending is a dict keyed by <code>date[:7]</code> and then by category, updated as each posted transaction lands. Nothing is ever recomputed from the raw payloads.</p>

<h3>Common traps</h3>
<ul>
  <li>Using floats anywhere on the money path, including <code>json.loads</code> without <code>parse_float</code>.</li>
  <li>Accepting <code>"$5.00"</code> or <code>"1,000.00"</code> by stripping characters. The statement says they are malformed.</li>
  <li>Removing a pending transaction before the posted record has been fully validated.</li>
  <li>Counting pending transactions in <code>balance</code> or in <code>spending</code>.</li>
  <li>Marking a malformed record's id as seen, which blocks the good copy that arrives later.</li>
</ul>
`,
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  loadTests: () =>
    import('./transaction-feed.tests.json').then((module) => module.default as TestCase[]),
}
