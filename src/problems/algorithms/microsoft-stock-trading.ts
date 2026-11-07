import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './microsoft-stock-trading.leetcode.json'
import referenceJavaScript from './microsoft-stock-trading.reference.js?raw'
import referencePython from './microsoft-stock-trading.reference.py?raw'
import starterJavaScript from './microsoft-stock-trading.starter.js?raw'
import starterPython from './microsoft-stock-trading.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>You are given an array <code>prices</code>, where <code>prices[i]</code>
is the price of one share on day <code>i</code>. Each level asks for the
largest profit you can make under a different trading rule.</p>
<ul>
  <li>In every level you hold at most one share at a time: you must sell before you buy again.</li>
  <li>Making no trade at all is allowed and earns <code>0</code>.</li>
</ul>
<p>Implement the following methods in the provided <code>Solution</code>
class (top-level functions in JavaScript). Each level adds one method.</p>
`

const source = `
<p>Three Glassdoor reviews of Microsoft intern interviews name this family.
A Redmond SWE intern candidate (review from October 2025,
<a href="https://www.glassdoor.com/Interview/Microsoft-Interview-E1651-RVW100529751.htm" target="_blank" rel="noreferrer">RVW100529751</a>)
got Best Time to Buy and Sell Stock in the final round. A UK and Dublin intern
candidate (November 2024,
<a href="https://www.glassdoor.com/Interview/Microsoft-Interview-E1651-RVW93305219.htm" target="_blank" rel="noreferrer">RVW93305219</a>)
was asked three versions back to back in about 30 minutes, which is why this
problem has three levels. A Canada intern review
(<a href="https://www.glassdoor.com/Interview/Microsoft-Interview-E1651-RVW100310725.htm" target="_blank" rel="noreferrer">RVW100310725</a>)
names it too.</p>
<p>The reviews give the problem names, not which three versions the UK
candidate got. The levels here are the common ladder: LeetCode 121, 122 and
188. LeetCode 123, at most two trades, is level 3 with <code>k = 2</code>.</p>
<p>Tesla asks it too. A Palo Alto Software Engineer candidate on
<a href="https://www.glassdoor.com/Interview/Tesla-Interview-E43129-RVW105147322.htm" target="_blank" rel="noreferrer">Glassdoor</a>
(July 2026) had a 30 minute technical round, then a presentation and a
second technical round, with best time to buy and sell a stock as the
coding question.</p>
<p>Best Time to Buy and Sell Stock (LeetCode 121) is on Adobe's 6 month list
in the
<a href="https://github.com/liquidslr/leetcode-company-wise-problems/tree/main/Adobe" target="_blank" rel="noreferrer">liquidslr scrape of LeetCode's company tags</a>,
updated 20 October 2026, with no level given.</p>
<p>ServiceNow: an IC2 candidate got a variation of the stock trading
question in their first round in August 2025
(<a href="https://leetcode.com/discuss/post/7126602/" target="_blank" rel="noreferrer">LeetCode Discuss</a>).
LeetCode 121 and 122 are both on the ServiceNow LeetCode list.</p>
<p>The
<a href="https://www.1point3acres.com/interview/problems/company/meta" target="_blank" rel="noreferrer">1point3acres Meta question bank</a>
has one onsite report of Best Time to Buy and Sell Stock (level 1 here)
from May 2026, and a cheapest round trip flight question of the same
shape in two phone screens in June and July 2026, no level given.</p>
<p>Morgan Stanley: Best Time to Buy and Sell Stock (LeetCode 121) is first
on Morgan Stanley's all-time list in the
<a href="https://github.com/liquidslr/leetcode-company-wise-problems" target="_blank" rel="noreferrer">liquidslr scrape of LeetCode's company tags</a> (October 2026). It came up as the coding question in a Montreal
Technology Summer Analyst interview in 2024 (Glassdoor), and a 2025 India
hiring drive asked for the buy and sell days rather than the profit
(<a href="https://leetcode.com/discuss/post/6656563/" target="_blank" rel="noreferrer">LeetCode Discuss</a>).
Level 1 is the version to have cold.</p>
`

export const microsoftStockTrading: Problem = {
  slug: 'microsoft-stock-trading',
  title: 'Best Time to Trade a Stock, Three Ways',
  difficulty: 'Medium',
  budgetMinutes: 35,
  companies: ['microsoft', 'tesla', 'adobe', 'servicenow', 'meta', 'morganstanley'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Arrays', 'Greedy', 'Dynamic programming'],
  oopFocus: [
    'Carry the one fact the next day needs instead of comparing every pair',
    'Prove the greedy step before trusting it: a long rise is a sum of daily rises',
    'Name the DP states out loud (holding, not holding, trades used) before coding them',
  ],
  summary:
    'Max profit from daily prices with one trade, then any number of trades, then at most k trades, each in one pass.',
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 5,
      title: 'One trade',
      goal: 'The cheapest day so far is the only buy worth remembering',
      description: 'LeetCode 121: the best single trade.',
      statement: `
<p>Implement <code>maxProfit(prices)</code>. Choose one day to buy a single
share and a later day to sell it. Return the largest profit from that one
trade, or <code>0</code> if every trade would lose money or break even.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>There are 1 to 10<sup>5</sup> days.</li>
  <li>Every price is a whole number from 0 to 10<sup>4</sup>.</li>
</ul>
<p><strong>Follow-up:</strong> hidden cases have 50,000 days and a 500 ms
limit. Can you solve it in one pass with O(1) extra space?</p>
`,
    },
    {
      level: 2,
      minutes: 10,
      title: 'Any number of trades',
      goal: 'Every daily rise is profit you can take',
      description: 'LeetCode 122: any number of trades.',
      statement: `
<p>Implement <code>maxProfitMany(prices)</code>. You may now trade as many
times as you like. Return the largest total profit.</p>
<ul>
  <li>You still hold at most one share at a time.</li>
  <li>You may sell and buy again on the same day.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>There are 1 to 3 * 10<sup>4</sup> days, and every price is from 0 to 10<sup>4</sup>.</li>
</ul>
<p><strong>Follow-up:</strong> can you explain in one sentence why your
answer is optimal?</p>
`,
    },
    {
      level: 3,
      minutes: 20,
      title: 'At most k trades',
      goal: 'A DP over trades used and whether you hold a share',
      description: 'LeetCode 188: at most k trades.',
      statement: `
<p>Implement <code>maxProfitK(k, prices)</code>. You may now make at most
<code>k</code> trades. Return the largest total profit.</p>
<ul>
  <li>A <strong>trade</strong> is one buy together with the sale that closes it.</li>
  <li>You still hold at most one share at a time.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>k</code> is from 1 to 100.</li>
  <li>There are 1 to 1000 days, and every price is from 0 to 1000.</li>
</ul>
<p><strong>Follow-up:</strong> hidden cases have 1,000 days and
<code>k = 100</code>, with a 500 ms limit. Can you solve it in O(k n) time
and O(k) space?</p>
`,
    },
  ],
  hints: [
    'Level 1: walk the days once. Keep the lowest price seen so far, and on each day check what selling today at that low would earn.',
    'Level 2: a rise from a low to a high is the sum of the day to day rises in between. Add every positive prices[i] - prices[i - 1].',
    'Level 3: describe each day by two kinds of state for every j from 1 to k: the best cash while holding the share of trade j, and the best cash after selling trade j.',
    'buy[j] = max(buy[j], sell[j - 1] - price) and sell[j] = max(sell[j], buy[j] + price). Start buy at minus infinity and sell at 0, and the answer is sell[k].',
    'If 2 * k is at least the number of days, k can never be the limit, so return the level 2 answer. That also keeps a huge k from blowing up the arrays.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Can I hold more than one share?</strong> No. Sell before you buy again, in every level.</li>
  <li><strong>Can I sell and buy on the same day?</strong> Yes at level 2. It never helps, because it is the same as holding through the day.</li>
  <li><strong>What if every trade loses?</strong> Return 0: making no trade is allowed.</li>
  <li><strong>Is a trade the buy, or the buy and the sale?</strong> The pair. At level 3 that is what <code>k</code> counts.</li>
  <li><strong>Profit or the days?</strong> Profit here. Returning the days is a common follow-up, see below.</li>
</ul>

<h3>Level 1: remember the cheapest day</h3>
<pre><code>def maxProfit(self, prices):
    cheapest = prices[0]
    best = 0
    for price in prices:
        cheapest = min(cheapest, price)
        best = max(best, price - cheapest)
    return best</code></pre>
<p>The best sale on any day buys at the lowest price before it, so that low is
the only thing worth carrying forward. Updating <code>cheapest</code> before
the profit is fine: on the day itself it gives a profit of 0, never a sale
before the buy. O(n) time, O(1) space.</p>
<p>This is Kadane in disguise: the profit of buying on day a and selling on
day b is the sum of the daily changes between them, so level 1 is the maximum
subarray sum of those changes, floored at 0.</p>

<h3>Level 2: take every rise</h3>
<pre><code>def maxProfitMany(self, prices):
    return sum(max(0, b - a) for a, b in zip(prices, prices[1:]))</code></pre>
<p>Any trade from day a to day b earns the sum of the daily changes inside it.
A plan of trades collects some daily changes, each at most once. The best you
can do is collect all the positive ones and none of the negative ones, and
buying before every up day and selling after it does exactly that.</p>

<h3>Level 3: states for trades used</h3>
<pre><code>def maxProfitK(self, k, prices):
    if 2 * k &gt;= len(prices):
        return self.maxProfitMany(prices)
    buy = [float("-inf")] * (k + 1)
    sell = [0] * (k + 1)
    for price in prices:
        for j in range(1, k + 1):
            buy[j] = max(buy[j], sell[j - 1] - price)
            sell[j] = max(sell[j], buy[j] + price)
    return sell[k]</code></pre>
<ul>
  <li><code>buy[j]</code> is the most cash you can have after the j-th buy, while holding the share. It is either yesterday's value, or you buy today with the cash from having finished j - 1 trades.</li>
  <li><code>sell[j]</code> is the most cash after the j-th sale. Either yesterday's value, or you sell today the share bought in trade j.</li>
  <li>Updating both in place on the same day lets you buy and sell on the same day, which adds zero profit and so never changes the answer. That is why one pass with two small arrays is enough.</li>
  <li>The shortcut for large <code>k</code> matters in the real LeetCode version, where <code>k</code> can be far larger than the number of rises. n days hold at most n / 2 useful trades.</li>
</ul>
<p>Check it on <code>k = 2, [5, 1, 4, 2, 7, 3, 6]</code>: the first trade
holds from 1 to 7, the second buys at 3 and sells at 6, and
<code>sell[2] = 9</code>. Taking the two biggest single rises would give only
8.</p>

<h3>The O(k n<sup>2</sup>) trap</h3>
<p>The textbook table is <code>dp[j][i]</code>, the best profit with j trades
by day i, as the max of <code>dp[j][i - 1]</code> and, for every buy day m
before i, <code>prices[i] - prices[m] + dp[j - 1][m]</code>. The inner loop
over m is the slow part. Carry
<code>max(dp[j - 1][m] - prices[m])</code> as you move i forward instead, and
it becomes O(k n), the same thing as <code>buy[j]</code> above.</p>

<h3>Complexity</h3>
<ul>
  <li>Level 1: O(n) time, O(1) space.</li>
  <li>Level 2: O(n) time, O(1) space.</li>
  <li>Level 3: O(k n) time, O(k) space. With the shortcut, O(n min(k, n)).</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Level 1 with the global min and max. The max may come before the min: <code>[2, 9, 1, 4]</code> has min 1 and max 9, but the answer is 7.</li>
  <li>Level 1 returning a negative number when prices only fall. Start <code>best</code> at 0.</li>
  <li>Level 2 searching for local lows and highs with index juggling. It works, but the sum of positive differences is one line and has no off-by-one.</li>
  <li>Level 3 starting <code>buy</code> at 0. That pretends you got the first share for free.</li>
  <li>Level 3 allocating a k by n table for a huge k without the shortcut. On LeetCode 188 that is a memory error.</li>
  <li>Treating LeetCode 123 as a separate problem. It is level 3 with <code>k = 2</code>, and the four variables people memorise for it are <code>buy[1], sell[1], buy[2], sell[2]</code>.</li>
</ul>

<h3>Follow-ups the interviewer will reach for</h3>
<ul>
  <li><strong>Return the days, not the profit.</strong> At level 1 remember the index of <code>cheapest</code> and update the pair when <code>best</code> improves.</li>
  <li><strong>A fee on every trade</strong> (LeetCode 714). Keep two states, holding and not holding, and subtract the fee on each sale. The greedy from level 2 no longer works.</li>
  <li><strong>A cooldown day after each sale</strong> (LeetCode 309). Add a third state for the day after a sale.</li>
  <li><strong>Prices arrive as a stream.</strong> Level 1 and level 2 already are streaming: O(1) state per new price. That is the answer for "the data does not fit in memory".</li>
  <li><strong>Many stocks at once.</strong> Each stock is independent, so shard by ticker and run the same pass per shard.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./microsoft-stock-trading.tests.json').then((module) => module.default as TestCase[]),
}
