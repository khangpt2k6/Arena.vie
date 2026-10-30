import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './stripe-invoice-reconciliation.leetcode.json'
import referenceJavaScript from './stripe-invoice-reconciliation.reference.js?raw'
import referencePython from './stripe-invoice-reconciliation.reference.py?raw'
import starterJavaScript from './stripe-invoice-reconciliation.starter.js?raw'
import starterPython from './stripe-invoice-reconciliation.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>You are given a customer's open invoices and one payment that is not
attached to any of them. Find the invoice the payment settles.</p>
<ul>
  <li>A payment is a string <code>"paymentId,amount,memo"</code>, for example <code>"pay_17,4200,Paying off: inv_102"</code>.</li>
  <li>Each invoice is a string <code>"invoiceId,dueDate,amount"</code>, for example <code>"inv_102,2025-04-01,4200"</code>.</li>
  <li>Amounts are whole minor units (<code>$1.00 = 100</code>). Due dates are <code>YYYY-MM-DD</code>.</li>
  <li>Spaces around a field are not part of it. The memo never contains a comma, and may be empty.</li>
  <li>Ids are letters, digits and underscores. Invoice ids are unique.</li>
</ul>
<p>A match is reported as one line:</p>
<pre><code>"&lt;paymentId&gt; pays off &lt;amount&gt; for &lt;invoiceId&gt; due on &lt;dueDate&gt;"</code></pre>
<p>where <code>amount</code> is the payment's amount. If nothing matches, the
line is <code>"&lt;paymentId&gt; could not be matched"</code>.</p>
<p>Implement the following methods in the provided <code>Solution</code> class
(top-level functions in JavaScript). Each level adds or changes one
method.</p>
`

const source = `
<p>A Stripe new grad virtual onsite in March 2026, reported on
<a href="https://leetcode.com/discuss/post/7691354/" target="_blank" rel="noreferrer">LeetCode Discuss</a>,
gives three parts: match the payment by the invoice id in its memo; when the
memo has no id, match by amount and take the earliest due date; then allow a
whole-number tolerance on the amount and show the difference in the output.
The same question opened a full time
<a href="https://leetcode.com/discuss/post/7379560/" target="_blank" rel="noreferrer">Round 1 in November 2025</a>,
which describes the memo and output formats used in level 1, and an
<a href="https://leetcode.com/discuss/post/6696304/" target="_blank" rel="noreferrer">L2 phone screen in Bangalore in April 2025</a>,
whose author says to be ready to build your own inputs and test cases.
InterviewDB lists a Stripe question named Payment Invoices, last reported
October 2026, with the text locked. No intern report names it, so treat it
as a new grad and full time question that an intern loop may borrow.</p>
<p>The new grad report writes the memo reference as some text, a colon and
the id, so level 2 takes the text after the last colon. The "could not be
matched" line, the short and over notes, list order for equal due dates, and
that a memo match ignores the tolerance are this version's choices. The
reports do not give them.</p>
`

export const stripeInvoiceReconciliation: Problem = {
  slug: 'stripe-invoice-reconciliation',
  title: 'Invoice Reconciliation',
  difficulty: 'Easy',
  budgetMinutes: 30,
  companies: ['stripe'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Strings', 'Parsing', 'Simulation'],
  oopFocus: [
    'Parse the payment and the invoices into typed fields before matching anything',
    'Order the matching rules explicitly: memo first, then amount',
    'Grow one matching function across the parts instead of copying it',
  ],
  summary:
    "Stripe's invoice question: match a standalone payment to an open invoice by the id in its memo, then by amount with the earliest due date, then within a forgiveness.",
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 10,
      title: 'Match by memo',
      goal: 'Split the payment, pull the invoice id out of the memo, find it',
      description: 'The memo always names the invoice.',
      statement: `
<p>Implement <code>reconcile(payment, invoices)</code>. Return the match line
for the invoice the memo names.</p>
<ul>
  <li>In this level, the memo is always <code>"Paying off: &lt;invoiceId&gt;"</code>, and that invoice is always in the list.</li>
  <li>The memo decides the match even when the amounts differ.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>0 &lt;= invoices.length &lt;= 1000</code></li>
  <li><code>0 &lt;= amount &lt;= 10<sup>9</sup></code></li>
</ul>
`,
    },
    {
      level: 2,
      minutes: 10,
      title: 'Fall back to the amount',
      goal: 'Detect a missing reference and pick the earliest due invoice with the same amount',
      description: 'The memo may not name an open invoice.',
      statement: `
<p><code>reconcile</code> keeps its signature. The memo can now be any text.
Return the match line, or the no-match line.</p>
<ul>
  <li>The memo names an invoice when it contains a colon and the text after its <strong>last</strong> colon, trimmed, is the id of an invoice in the list. Then that invoice is the match, as in level 1. <code>"Re:inv_7"</code> names inv_7.</li>
  <li>Otherwise, match the invoice whose amount equals the payment's. If several do, take the earliest due date. If their due dates are also equal, take the one listed first.</li>
  <li>If neither rule finds an invoice, return <code>"&lt;paymentId&gt; could not be matched"</code>.</li>
</ul>
<!-- examples -->
`,
    },
    {
      level: 3,
      minutes: 10,
      title: 'Forgiveness',
      goal: 'Widen the amount match to a window and report the difference',
      description: 'Amounts that are close enough now match.',
      statement: `
<p>Implement <code>reconcileWithForgiveness(payment, invoices, forgiveness)</code>.
The memo rule is unchanged. The amount rule now accepts every invoice whose
amount is within <code>forgiveness</code> of the payment's:
<code>invoiceAmount - forgiveness &lt;= amount &lt;= invoiceAmount + forgiveness</code>.</p>
<ul>
  <li>Among those, the earliest due date wins, then list order, exactly as in level 2. It does not matter which amount is closest.</li>
  <li>If the matched invoice's amount differs from the payment's, append <code>" (short by N)"</code> if the payment is lower, or <code>" (over by N)"</code> if it is higher, where <code>N</code> is the difference.</li>
  <li>A match found through the memo gets no note.</li>
  <li>With <code>forgiveness = 0</code>, this is the same as level 2.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>0 &lt;= forgiveness &lt;= 10<sup>9</sup></code></li>
</ul>
`,
    },
  ],
  hints: [
    'Split the payment on its first two commas only, and strip each field. Do the same for each invoice.',
    'For level 1, the id is what follows "Paying off:". Splitting on ":" and stripping the last piece also works for level 2\'s other prefixes.',
    'Check the memo before the amount, and only fall back when the named id is not in the list.',
    'Dates in YYYY-MM-DD order compare correctly as strings. Use a strict < when you keep the best, so an equal date keeps the earlier invoice.',
    'Write one function that takes forgiveness, and have reconcile call it with 0.',
  ],
  editorial: `
<h3>Parse first</h3>
<pre><code>payment_id, amount, memo = (f.strip() for f in payment.split(',', 2))
amount = int(amount)
rows = []
for line in invoices:
    invoice_id, due, owed = (f.strip() for f in line.split(','))
    rows.append((invoice_id, due, int(owed)))</code></pre>
<p>The reports agree that the prompt is long and the logic is short, so the
time goes into reading it and into the format. Get one example printing
correctly before writing the rules.</p>

<h3>Rule 1: the memo</h3>
<pre><code>if ':' in memo:
    named = memo.rsplit(':', 1)[1].strip()
    for invoice_id, due, _ in rows:
        if invoice_id == named:
            return f"{payment_id} pays off {amount} for {invoice_id} due on {due}"</code></pre>
<p>A memo that names an unknown id is not a dead end: the next rule still
runs. That is the case most first attempts get wrong.</p>

<h3>Rule 2: the amount, with a window</h3>
<pre><code>best = None
for row in rows:
    if abs(amount - row[2]) &lt;= forgiveness and (best is None or row[1] &lt; best[1]):
        best = row</code></pre>
<p>Level 2 is <code>forgiveness = 0</code>, so level 3 is one parameter, not a
second copy of the function. Add the note after the line is built.
Everything is one pass, <code>O(n)</code>.</p>

<h3>Common traps</h3>
<ul>
  <li>Splitting on <code>", "</code>. One report's strings have spaces after commas and another's do not.</li>
  <li>Taking the text after the <em>first</em> colon, which reads <code>"batch 4: invoiceA"</code> as the id.</li>
  <li>Matching by amount before checking the memo.</li>
  <li>Choosing the closest amount in level 3 instead of the earliest due date.</li>
  <li>Comparing dates after converting them badly. As strings they already sort.</li>
  <li>Not testing. The April 2025 report says to be ready to write your own inputs and more than two test cases.</li>
</ul>

<h3>Follow-ups</h3>
<ul>
  <li><strong>A batch of payments.</strong> Each invoice can be paid once, so the order you process payments in now changes the answer. Ask for the rule.</li>
  <li><strong>Partial payments.</strong> Track the remaining balance per invoice and let several payments settle one invoice.</li>
  <li><strong>Many lookups.</strong> Index invoices by id, and by amount with each list sorted by due date.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./stripe-invoice-reconciliation.tests.json').then((module) => module.default as TestCase[]),
}
