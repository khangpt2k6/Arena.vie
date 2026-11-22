import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './gemini-net-flow-windows.leetcode.json'
import referenceJavaScript from './gemini-net-flow-windows.reference.js?raw'
import referencePython from './gemini-net-flow-windows.reference.py?raw'
import starterJavaScript from './gemini-net-flow-windows.starter.js?raw'
import starterPython from './gemini-net-flow-windows.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>You are given a wallet ledger as an array <code>deltas</code> of balance
changes in time order, and an integer <code>k</code>.
<code>deltas[i]</code> is positive for a deposit, negative for a withdrawal,
and <code>0</code> for an entry that did not change the balance.</p>
<p>A <strong>window</strong> is a contiguous non-empty sequence of entries
<code>deltas[i..j]</code>. Its <strong>net flow</strong> is the sum of those
entries.</p>
<p>Implement <code>countWindows(deltas, k)</code>. Return the number of
windows whose net flow equals <code>k</code>. Windows over different index
ranges count separately, even if their entries are the same.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= deltas.length &lt;= 6 * 10<sup>4</sup></code></li>
  <li><code>-1000 &lt;= deltas[i] &lt;= 1000</code></li>
  <li><code>-10<sup>7</sup> &lt;= k &lt;= 10<sup>7</sup></code></li>
</ul>
<p><strong>Follow-up:</strong> the largest hidden ledger has about 1.8
billion windows. Can you count them in O(n)?</p>
`

const source = `
<p>LeetCode 560, Subarray Sum Equals K, over a wallet ledger. The deltas can
be negative, which is what rules out a sliding window.</p>
<p>From prep-site lists (TechPrep, Dataford) that collect questions for
Gemini's online assessment. No round report quotes this exact prompt, so treat
it as likely practice rather than a known question.</p>
<p>Meta asks the same question, LeetCode 560: the
<a href="https://www.1point3acres.com/interview/problems/company/meta" target="_blank" rel="noreferrer">1point3acres Meta question bank</a>
lists Subarray Sum Equals K with 3 reports from March to August 2026, in
phone screens and onsites, with no level given. It ranks eighth on
LeetCode's all-time Meta list (as mirrored in the
<a href="https://github.com/liquidslr/leetcode-company-wise-problems/tree/main/Meta" target="_blank" rel="noreferrer">liquidslr lists</a>).</p>
<p>ServiceNow: <a href="https://www.fastprep.io/problems/service-now-subarray-sum-equals-k" target="_blank" rel="noreferrer">FastPrep</a>
lists Subarray Sum Equals K as a ServiceNow onsite question (one report, last
seen November 2026). In round 2 of a Senior Software Engineer (IC3) loop in
Bengaluru, the interviewer told a long story that came down to counting the
subarrays whose sum equals a target, and the candidate matched it to
LeetCode 560. The story itself was not shared.</p>
`

export const geminiNetFlowWindows: Problem = {
  slug: 'gemini-net-flow-windows',
  title: 'Net Flow Windows',
  difficulty: 'Medium',
  budgetMinutes: 30,
  companies: ['gemini', 'meta', 'servicenow'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Arrays', 'Prefix sums', 'Hashing'],
  oopFocus: [
    'Turn a range sum into a difference of two prefix sums',
    'Count matches with a hash map of prefixes seen so far',
    'Notice when negatives break the two pointer window',
  ],
  summary:
    'Given a ledger of signed balance changes, count the contiguous windows whose deltas add up to exactly k.',
  source,
  description,
  functional: true,
  leetcode,
  levels: [],
  hints: [
    'The sum of deltas[i..j] is prefix[j + 1] - prefix[i], where prefix[t] is the sum of the first t entries.',
    'So a window ending at j sums to k exactly when some earlier prefix equals prefix[j + 1] - k.',
    'Walk left to right, keep a count of every prefix seen so far, and add the count of running - k before you record running.',
    'Start the counter with prefix 0 seen once. Without it, windows that start at index 0 are never counted.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Can deltas be negative or zero?</strong> Yes. That is the whole problem: with only positive values a two pointer window would work.</li>
  <li><strong>Can k be 0 or negative?</strong> Yes. A window that deposits and withdraws the same amount has net flow 0.</li>
  <li><strong>Do equal looking windows count twice?</strong> Yes. Windows are index ranges.</li>
</ul>

<h3>Why the sliding window fails</h3>
<p>A two pointer window grows the right end while the sum is below
<code>k</code> and shrinks the left end while it is above. That relies on
adding an entry always raising the sum. With <code>[3, -3, 3]</code> and
<code>k = 3</code> there are three answers, <code>[3]</code>,
<code>[3, -3, 3]</code> and the last <code>[3]</code>, and the shrinking rule
skips one of them.</p>

<h3>Approach: prefix sums and a counter</h3>
<pre><code>def countWindows(self, deltas, k):
    seen = {0: 1}
    running = windows = 0
    for delta in deltas:
        running += delta
        windows += seen.get(running - k, 0)
        seen[running] = seen.get(running, 0) + 1
    return windows</code></pre>
<p>The order inside the loop matters. Look up <code>running - k</code>
before recording <code>running</code>, or with <code>k = 0</code> every entry
counts itself as an empty window.</p>

<h3>Complexity</h3>
<ul>
  <li>Time O(n), one dictionary lookup and one update per entry.</li>
  <li>Space O(n) for the counter in the worst case.</li>
  <li>The brute force over every pair <code>(i, j)</code> is O(n<sup>2</sup>) with a running sum, and O(n<sup>3</sup>) if it re-adds each window.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Using a sliding window, which is wrong as soon as a delta is negative.</li>
  <li>Forgetting <code>seen = {0: 1}</code>, which drops every window that starts at index 0.</li>
  <li>Recording the current prefix before the lookup, which overcounts when <code>k = 0</code>.</li>
  <li>Assuming the answer fits in 32 bits. A ledger of 20,000 zeros with <code>k = 0</code> has 200,010,000 windows, and a longer one passes 2<sup>31</sup>. Python and JavaScript numbers are fine here, Java's <code>int</code> is not.</li>
</ul>

<h3>Follow-ups</h3>
<ul>
  <li><strong>Return the windows, not the count.</strong> Store the indexes of each prefix instead of a count. The output itself can be O(n<sup>2</sup>), so say so.</li>
  <li><strong>The longest window with net flow k.</strong> Store only the first index of each prefix and take <code>j - first[running - k]</code>.</li>
  <li><strong>A stream.</strong> The counter already works online: each new entry is one lookup and one update.</li>
  <li><strong>Net flow divisible by m.</strong> Key the counter by <code>running mod m</code> instead (LeetCode 974).</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./gemini-net-flow-windows.tests.json').then((module) => module.default as TestCase[]),
}
