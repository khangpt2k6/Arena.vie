import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './twosigma-ipo-allocation.leetcode.json'
import referenceJavaScript from './twosigma-ipo-allocation.reference.js?raw'
import referencePython from './twosigma-ipo-allocation.reference.py?raw'
import starterJavaScript from './twosigma-ipo-allocation.starter.js?raw'
import starterPython from './twosigma-ipo-allocation.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>A company sells <code>totalShares</code> shares in an auction. Each bid is
<code>[userId, shares, price, timestamp]</code>: the bidder, how many shares
they want, the price they offer per share, and when the bid arrived.</p>
<p>When bidding closes, the shares are handed out one price at a time, from
the highest price down, until the shares run out or every bid has been
handled:</p>
<ul>
  <li>If one bidder offered the price, they get the shares they asked for, or all the shares that are left if that is fewer.</li>
  <li>If several bidders offered the same price, line them up by timestamp, earliest first. Go along the line and give each bidder one share, then start again from the front, and so on. A bidder who has received everything they asked for leaves the line. This stops when the line is empty or no shares are left.</li>
</ul>
<p>Implement <code>getResults(bids, totalShares)</code> as a method of the
provided <code>Solution</code> class (a top-level function in JavaScript).
Return the ids of the bidders who receive no shares at all, in ascending
order. Return an empty list if every bidder gets at least one share.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= bids.length &lt; 10<sup>4</sup></code></li>
  <li><code>1 &lt;= userId, shares, price, totalShares &lt; 10<sup>8</sup></code></li>
  <li><code>0 &lt;= timestamp &lt; 10<sup>8</sup></code></li>
  <li>Every bidder places one bid, so the user ids are all different.</li>
  <li>Two bids at the same price never have the same timestamp.</li>
</ul>
<p><strong>Follow-up:</strong> one bid can ask for tens of millions of
shares, and hidden cases do. Handing shares out one at a time will not
finish. Who can still end up with nothing once the first lap along the line
is over?</p>
`

const source = `
<p><a href="https://www.fastprep.io/problems/two-sigma-ipo-share-allocation" target="_blank" rel="noreferrer">FastPrep</a>
lists IPO Share Allocation as a Two Sigma online assessment question with 2
reports, the last in September 2026, labelled full time. A
<a href="https://prachub.com/interview-experiences/two-sigma-new-grad-software-engineer-interview-experience-two-oa-questions-advanced-the-next-day" target="_blank" rel="noreferrer">PracHub write-up</a>
of a new grad software engineer assessment from June 2026 has it as the first
of two questions. That candidate lost points by not sorting the bids at one
price by timestamp before the round robin.
<a href="https://quantvault.org/two-sigma-online-assessment.html" target="_blank" rel="noreferrer">QuantVault</a>
files it as "Initial Public Offering" in the HackerRank pool of about seven
questions that Two Sigma showed software engineers two at a time from 2021
to 2026. FastPrep also lists the same question for Point72.</p>
<p>No report found names an intern, so treat this as a question from the
same HackerRank assessment format that interns sit, not as a confirmed
intern question.</p>
<p>The rules, the function name, the bid layout and the limits follow
FastPrep's page, which says one line of the limits in its source was
unreadable. Two things are filled in here: every bidder places one bid, and
bids at one price have different timestamps. The timestamp may be 0 because
the reported sample uses 0. The largest hidden case has 3,000 bids, not the
full 10<sup>4</sup>, to keep the test file small. The wording and the
examples are this site's own.</p>
`

export const twosigmaIpoAllocation: Problem = {
  slug: 'twosigma-ipo-allocation',
  title: 'IPO Share Allocation',
  difficulty: 'Medium',
  budgetMinutes: 35,
  companies: ['twosigma'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Sorting', 'Grouping', 'Simulation', 'Greedy'],
  oopFocus: [
    'Read a long rule set for the one fact the answer depends on',
    'Group by price, then order inside the group by time',
    'Replace a share by share loop with arithmetic on the group',
  ],
  summary:
    'An auction hands out shares from the highest price down, round robin by timestamp among equal prices. Return who gets nothing, without playing out up to 10^8 single shares.',
  source,
  description,
  functional: true,
  leetcode,
  levels: [],
  hints: [
    'Group the bids by price and handle the groups from the highest price down. Keep one number: how many shares are left.',
    'The question is only who gets nothing. You do not have to report how many shares each bidder received.',
    'Inside one price, the first lap gives one share to each bidder in timestamp order. If the shares left cover the whole line, everyone at this price gets something.',
    'If fewer shares are left than there are bidders in the line, exactly the earliest ones get a share, one each, and the rest of the line gets nothing. After that no shares remain.',
    'After a group, the shares left drop by the total the group asked for, or to zero. The round robin never hands out more than that and never less while shares remain. Sort the collected ids before returning them.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>What is returned?</strong> Only the ids that received nothing, sorted ascending. A bidder who wanted 10 shares and got 1 is not in the list.</li>
  <li><strong>How are equal prices ordered?</strong> By timestamp, earliest first. The input order of the bids means nothing.</li>
  <li><strong>Does a single bidder at a price need its own rule?</strong> No. A line of one is the round robin with one person in it.</li>
  <li><strong>How large are the numbers?</strong> Up to 10<sup>8</sup> shares in one bid. That rules out a loop that moves one share per step.</li>
</ul>

<h3>The round robin, without playing it out</h3>
<p>Take one price group with <code>k</code> bidders asking for
<code>want</code> shares in total, and <code>left</code> shares still
available.</p>
<ul>
  <li>If <code>left &gt;= k</code>, the first lap reaches the end of the line. Every bidder in the group has at least one share, so none of them is in the answer.</li>
  <li>If <code>left &lt; k</code>, the shares run out during the first lap. The earliest <code>left</code> bidders get one each. The other <code>k - left</code> get nothing.</li>
</ul>
<p>Either way the group takes <code>min(left, want)</code> shares: the line
only empties when everyone is satisfied, and otherwise it keeps going until
the shares are gone.</p>
<pre><code>def getResults(self, bids, totalShares):
    groups = defaultdict(list)
    for bid in bids:
        groups[bid[2]].append(bid)
    left, unserved = totalShares, []
    for price in sorted(groups, reverse=True):
        line = sorted(groups[price], key=lambda bid: bid[3])
        if left &lt; len(line):
            unserved += [bid[0] for bid in line[left:]]
        left -= min(left, sum(bid[1] for bid in line))
    return sorted(unserved)</code></pre>
<p>When <code>left</code> is 0, <code>line[0:]</code> is the whole line, so
every later group lands in the answer with no special case.</p>

<h3>Complexity</h3>
<ul>
  <li>Time: O(n log n) for the sorts. The size of the share counts does not matter.</li>
  <li>Space: O(n) for the groups.</li>
  <li>The literal simulation: O(totalShares), up to 10<sup>8</sup> steps.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Running the round robin in input order. The reported candidate did this and failed cases: sort each price group by timestamp first.</li>
  <li>Sorting all bids by timestamp and ignoring the price. Price decides the group, time only decides the order inside it.</li>
  <li>Returning bidders who got fewer shares than they asked for. Only zero counts.</li>
  <li>Forgetting to sort the result by id. The groups are visited by price, so the ids come out in no useful order.</li>
  <li>Stopping at the first group that exhausts the shares and not adding the bidders of the cheaper groups.</li>
</ul>

<h3>Follow-ups the interviewer may reach for</h3>
<ul>
  <li><strong>How many shares does each bidder get?</strong> Now the round robin matters. Sort the group by shares wanted: with <code>left</code> shares and <code>m</code> bidders still in line, everyone gets <code>left // m</code> if the smallest request allows it, otherwise the smallest request is filled and removed. The remainder of the last lap goes to the earliest timestamps.</li>
  <li><strong>What price clears the auction?</strong> The price of the last group that received any share.</li>
  <li><strong>Bids arrive as a stream and can be cancelled.</strong> Keep a map from price to an ordered set of bids, and only settle at the close.</li>
  <li><strong>A bidder may bid several times.</strong> Decide whether a user with one empty bid and one filled bid counts as unserved, then track a per-user total.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./twosigma-ipo-allocation.tests.json').then((module) => module.default as TestCase[]),
}
