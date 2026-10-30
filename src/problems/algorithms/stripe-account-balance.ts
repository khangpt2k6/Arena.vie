import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './stripe-account-balance.leetcode.json'
import referenceJavaScript from './stripe-account-balance.reference.js?raw'
import referencePython from './stripe-account-balance.reference.py?raw'
import starterJavaScript from './stripe-account-balance.starter.js?raw'
import starterPython from './stripe-account-balance.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>You are given a ledger as a list of transaction strings, each
<code>"account,timestamp,currency,amount"</code>, for example
<code>"acct_1,1700000300,usd,5000"</code>.</p>
<ul>
  <li><code>account</code> is 1 to 20 letters, digits or underscores. <code>currency</code> is a lower case code such as <code>usd</code>.</li>
  <li><code>timestamp</code> is a whole number of seconds. The list is <strong>not</strong> sorted by it.</li>
  <li><code>amount</code> is a whole number of minor units (cents): positive for money in, negative for money out, possibly 0.</li>
  <li>Spaces around a field are not part of it: <code>" acct_1 , 1700000400 , usd , -1500 "</code> is a valid row.</li>
</ul>
<p>An account holds a separate <strong>balance</strong> in each currency,
starting at 0. Transactions are applied in timestamp order. Transactions with
the same timestamp are applied in list order.</p>
<p>Implement the following methods in the provided <code>Solution</code> class
(top-level functions in JavaScript). Each level adds or changes one
method.</p>
`

const source = `
<p>A Stripe Software Engineer Intern candidate in Seattle (Glassdoor review
RVW102579691, January 2026, on page 3 of the
<a href="https://www.glassdoor.com/Interview/Stripe-Software-Engineer-Intern-Interview-Questions-EI_IE671932.0,6_KO7,31_IP3.htm" target="_blank" rel="noreferrer">Glassdoor intern interview list</a>)
says the second round computed account balances from transactions and that
they got through two parts. The review gives nothing more.</p>
<p>PracHub has the question as
<a href="https://prachub.com/interview-questions/process-transactions-and-compute-balances" target="_blank" rel="noreferrer">Process Transactions and Compute Balances</a>,
a Stripe Software Engineer technical screen dated November 2025. Its public
summary lists the pieces: rows of account, timestamp, currency and amount,
timestamps that may be unsorted, integer bookkeeping across accounts and
currencies, a stable sort by time, and overdraft rejection. It also mentions
borrowing backed by the platform, whose rules are not public, so that part is
left out. Levels 1 and 2 are built from that summary. The row format, the
output lines and the rule that a rejected debit still lists its pair at 0 are
this version's choices.</p>
<p>Level 3 is a different Stripe question, from a
<a href="https://leetcode.com/discuss/post/5647506/" target="_blank" rel="noreferrer">LeetCode Discuss post from August 2024</a>:
a few hundred bank accounts, some above a threshold of 100 and some below,
and money has to move so all reach it. The prompt asks for any working plan,
not the best one. The greedy order, one currency at a time and the
INSUFFICIENT line are this version's way of making a single answer
correct.</p>
`

export const stripeAccountBalance: Problem = {
  slug: 'stripe-account-balance',
  title: 'Account Balances',
  difficulty: 'Medium',
  budgetMinutes: 45,
  companies: ['stripe'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Parsing', 'Sorting', 'Hash table', 'Greedy'],
  oopFocus: [
    'Parse each row into typed fields once, then never touch the string again',
    'Sort by (timestamp, input index) so the tie rule is explicit, not luck',
    'Reuse the balance computation as the first step of the next part',
  ],
  summary:
    "Stripe's intern balance round: fold unsorted multi-currency transactions into balances, reject debits that would overdraw, then move money so every account reaches a minimum.",
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 10,
      title: 'Balances',
      goal: 'Parse, trim and group by account and currency',
      description: 'Add up every transaction per account and currency.',
      statement: `
<p>Implement <code>computeBalances(transactions)</code>. Return one line
<code>"account,currency,balance"</code> for every account and currency pair
that appears in the list.</p>
<ul>
  <li>Sort lines by account, then by currency, both compared as plain strings.</li>
  <li>In this level, no balance ever goes below 0 when the transactions are applied in timestamp order.</li>
  <li>A pair whose balance ends at 0 is still listed.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>0 &lt;= transactions.length &lt;= 10<sup>5</sup></code></li>
  <li><code>|amount| &lt;= 10<sup>9</sup></code> and <code>0 &lt;= timestamp &lt;= 2 * 10<sup>9</sup></code></li>
</ul>
`,
    },
    {
      level: 2,
      minutes: 15,
      title: 'Reject overdrafts',
      goal: 'Apply in timestamp order and refuse debits that would go below zero',
      description: 'A debit that would overdraw is rejected.',
      statement: `
<p><code>computeBalances</code> keeps its signature and output format. All
level 1 rules still apply, with one new rule.</p>
<ul>
  <li>A transaction that would take its account's balance in that currency below 0 is <strong>rejected</strong>: it changes nothing. A balance can reach exactly 0.</li>
  <li>Order now matters: apply transactions by timestamp, and equal timestamps in list order.</li>
  <li>A pair whose only transactions were rejected is still listed, with balance 0.</li>
</ul>
<!-- examples -->
<p><strong>Follow-up:</strong> sorting is <code>O(n log n)</code>. If the list
were already sorted, which part of the work would remain?</p>
`,
    },
    {
      level: 3,
      minutes: 20,
      title: 'Top every account up',
      goal: 'Pair accounts that are short with accounts that have spare money, greedily',
      description: 'Move money so every account has at least a minimum.',
      statement: `
<p>Implement <code>rebalance(transactions, minimum)</code>. Compute the
balances with the level 2 rules. Then, for each currency in increasing code
order:</p>
<ul>
  <li>The accounts holding that currency are the ones listed for it in level 2, taken in the order each account <strong>first appears</strong> in <code>transactions</code> (its first row in the list, of any currency).</li>
  <li>If their total is below <code>minimum</code> times their number, no transfer can fix it. Write <code>"currency,INSUFFICIENT"</code> and move on.</li>
  <li>Otherwise, take the accounts below <code>minimum</code> in that order. Each one is filled from the accounts above <code>minimum</code>, also in that order: take as much as it still needs from the first one with money to spare, then the next, and so on. An account can give only what it holds above <code>minimum</code>.</li>
  <li>Every move is one line <code>"from,to,currency,amount"</code>, in the order made. No line has amount 0.</li>
</ul>
<p>Return all the lines. An account at exactly <code>minimum</code> neither
gives nor receives.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>0 &lt;= minimum &lt;= 10<sup>9</sup></code></li>
</ul>
`,
    },
  ],
  hints: [
    'Split each row on commas and strip every field. int(" 1500 ") works in Python, but the account " acct_1 " would not equal "acct_1" without the strip.',
    'Keep a dict keyed by (account, currency). Level 1 is a sum per key, then a sorted print.',
    'For level 2, sort rows by (timestamp, index in the list). Including the index makes the tie rule explicit, and it is what a stable sort on timestamp alone would do anyway.',
    'When a debit is rejected, still store the key with its current balance, so the pair is listed.',
    'For level 3, record each account\'s first row index in one pass over the list. Then per currency, build the donor list once and walk it with a pointer while you fill the accounts that are short.',
  ],
  editorial: `
<h3>Parse once</h3>
<pre><code>rows = []
for index, line in enumerate(transactions):
    account, stamp, currency, amount = (f.strip() for f in line.split(','))
    rows.append((int(stamp), index, account, currency, int(amount)))</code></pre>
<p>Integers for money and time. The index is there for the tie rule.</p>

<h3>Level 1</h3>
<p>Without overdrafts the order does not change any sum, so a dictionary of
totals keyed by <code>(account, currency)</code> is enough. Sort the keys and
print. Sorting the tuples sorts by account, then currency.</p>

<h3>Level 2: order matters</h3>
<pre><code>balances = {}
for _, _, account, currency, amount in sorted(rows):
    current = balances.get((account, currency), 0)
    balances[(account, currency)] = current + amount if current + amount &gt;= 0 else current</code></pre>
<p>Sorting <code>(stamp, index, ...)</code> tuples orders by timestamp and
then by position in the list, which is the tie rule. The else branch stores
the key even when it rejects, which is what keeps a rejected-only pair in the
output. <code>O(n log n)</code> for the sort, <code>O(n)</code> for the
pass.</p>

<h3>Level 3: a two-pointer greedy</h3>
<p>Per currency, the accounts that are short and the accounts with money to
spare are two queues in first-appearance order. Fill the first short account
from the first donor until one of them is done, then advance that one:</p>
<pre><code>donors = [[a, have - minimum] for a, have in held if have &gt; minimum]
d = 0
for account, have in held:
    need = minimum - have
    while need &gt; 0:
        give = min(need, donors[d][1])
        out.append(f"{donors[d][0]},{account},{currency},{give}")
        need -= give
        donors[d][1] -= give
        if donors[d][1] == 0:
            d += 1</code></pre>
<p>The total check first is what guarantees the donors never run out inside
the loop. Every iteration either finishes an account or empties a donor, so
there are at most <code>accounts</code> transfer lines per currency.</p>
<p>This is not the fewest transfers. That version is NP-hard in general
(it contains subset sum), which is why the original prompt says a working
answer is enough.</p>

<h3>Common traps</h3>
<ul>
  <li>Forgetting to strip fields, so <code>"acct_1"</code> and <code>" acct_1 "</code> become two accounts.</li>
  <li>Applying rows in list order in level 2. The example breaks immediately.</li>
  <li>Sorting with a key that is not stable for ties, or sorting by <code>(timestamp, account)</code>, which changes which of two same-second debits wins.</li>
  <li>Dropping a pair whose debits were all rejected.</li>
  <li>Ordering level 3 by account name or by timestamp instead of first appearance.</li>
</ul>

<h3>Follow-ups</h3>
<ul>
  <li><strong>Platform-backed borrowing.</strong> Let a rejected debit borrow from a platform account in the same currency, and report how much each account owes it.</li>
  <li><strong>Audit trail.</strong> Return the rejected rows too, with the balance at the time, so support can explain each rejection.</li>
  <li><strong>Fewer transfers.</strong> Pair the largest donor with the largest need first. It is a heuristic, not an optimum.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./stripe-account-balance.tests.json').then((module) => module.default as TestCase[]),
}
