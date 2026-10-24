import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './mongodb-avoid-flood.leetcode.json'
import referenceJavaScript from './mongodb-avoid-flood.reference.js?raw'
import referencePython from './mongodb-avoid-flood.reference.py?raw'
import starterJavaScript from './mongodb-avoid-flood.starter.js?raw'
import starterPython from './mongodb-avoid-flood.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>A city keeps a calendar of <code>rains</code>, one entry per day. An
entry above zero names the lake that it rains on that day: an empty lake
fills up, and a lake that is already full overflows. An entry of
<code>0</code> is a sunny day, when one lake of your choice can be pumped
out. Pumping a lake that is already empty changes nothing. Every lake starts
empty, and lake numbers can be any positive integer.</p>
<p>Plan the pumping so that no lake ever overflows, and return the plan as
an array of the same length:</p>
<ul>
  <li><code>-1</code> for every rainy day.</li>
  <li>For a sunny day, the lake pumped that day.</li>
  <li>If every plan lets some lake overflow, an empty array.</li>
</ul>
<p>Many plans can work. The judge compares exactly, so build this one:</p>
<ul>
  <li>Go through the days in order. When it rains on day <code>j</code> on a lake that is already full, that lake must have been pumped on a sunny day after its last rain and before <code>j</code>. Use the <strong>earliest</strong> such sunny day that no other lake has claimed.</li>
  <li>A sunny day that no lake needs pumps lake <code>1</code>.</li>
</ul>
<p>Write <code>avoidFlood(rains)</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= rains.length &lt;= 20,000</code></li>
  <li><code>0 &lt;= rains[i] &lt;= 10<sup>9</sup></code></li>
</ul>
<p><strong>Follow-up:</strong> walking forward day by day from a lake's last
rain to find a free sunny day is O(n<sup>2</sup>) in the worst case. A hidden
case fills 6,000 lakes, then has 6,000 sunny days, then fills every lake
again, with a tight time limit. Can you find each sunny day in O(log n)?</p>
`

const source = `
<p>The same task as LeetCode 1488, Avoid Flood in The City, with one fixed
answer where LeetCode accepts any valid plan.</p>
<p>A candidate for MongoDB's software engineering summer internship, hired
on campus in India, posted the loop on
<a href="https://leetcode.com/discuss/post/8498691/mongodb-summer-internship-on-campus-inte-dz5r/" target="_blank" rel="noreferrer">LeetCode Discuss</a>
in September 2026. After a two question online assessment, the 45 minute
DSA interview was this one question, which the poster rated between medium
and hard. By the poster's account, the interviewer weighed the reasoning and
the approach more than the finished code. The next round was projects and CS
fundamentals (OOP, OS, DBMS), which is where the poster was rejected.</p>
<p>US intern loops run differently: a Karat screen with two LeetCode easy to
medium questions, then a final with a 45 minute LeetCode round. A question
of this weight fits that round too.</p>
`

export const mongodbAvoidFlood: Problem = {
  slug: 'mongodb-avoid-flood',
  title: 'Pump the Lakes Before It Rains',
  difficulty: 'Medium',
  budgetMinutes: 40,
  companies: ['mongodb'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Greedy', 'Hash map', 'Binary search', 'Union find'],
  oopFocus: [
    'Decide which lake to pump only when a lake rains a second time, not on the sunny day itself',
    'Remember the free sunny days in sorted order and take the first one after the last rain',
    'Argue why the earliest usable sunny day is always a safe choice',
  ],
  summary:
    'Pick which lake to pump on each sunny day so that no lake gets rain while full: a greedy that assigns sunny days lazily, with a sorted set or a union-find.',
  source,
  description,
  functional: true,
  leetcode,
  levels: [],
  hints: [
    'On a sunny day you do not know yet which lake will need it. Do not decide then. Save the day and decide later.',
    'The moment that forces a decision is a rain on a lake that is already full. Then you know which lake must have been pumped, and when it filled last.',
    'That lake needs a saved sunny day after its last rain and before today. If there is none, an overflow is unavoidable: return [].',
    'If there are several, take the earliest one. A later sunny day can serve every lake an earlier one can, and more, so keep the later ones for later refills.',
    'You need "the first saved sunny day after day x", with days being removed. A sorted list with binary search works (bisect in Python), as does a TreeSet in Java.',
    'For O(n) total, use a union-find over the days where every day that is not a free sunny day points to the next day. Finding from x lands on the first free sunny day at or after x.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>What does pumping an empty lake do?</strong> Nothing. So a sunny day nobody needs can pump any lake. This judge wants lake 1.</li>
  <li><strong>Is any valid plan accepted?</strong> On LeetCode, yes. In the interview, ask; here the plan is fixed so it can be compared exactly.</li>
  <li><strong>Can lake numbers be huge?</strong> Up to 10<sup>9</sup>, so track full lakes in a hash map, not an array.</li>
</ul>

<h3>The key idea: decide late</h3>
<p>Choosing a lake on the sunny day itself forces a guess about the future.
Instead, remember every sunny day you have not used. When it rains on a lake
that is already full, you finally know what the sunny day was needed for, and
you can pick one: it has to come after the lake's last rain and before
today.</p>
<p>Which one? The earliest that is still free. Any lake that could use a
later sunny day could also use that later day after you take the earlier one,
because its own window ends later than today or it would have come up
already. Taking the earliest keeps every later day available for later
refills. That exchange argument is what the interviewer wants to hear.</p>

<h3>Sorted list with binary search</h3>
<pre><code>def avoidFlood(self, rains):
    dry = []                 # free sunny days, increasing
    last = {}                # lake -&gt; day it last filled
    ans = [1] * len(rains)
    for day, lake in enumerate(rains):
        if lake == 0:
            dry.append(day)
            continue
        ans[day] = -1
        if lake in last:
            k = bisect_right(dry, last[lake])
            if k == len(dry):
                return []
            ans[dry.pop(k)] = lake
        last[lake] = day
    return ans</code></pre>
<p>Days are appended in increasing order, so <code>dry</code> stays sorted
without any sorting. <code>dry.pop(k)</code> is O(n) in theory, a memory
move inside C that is fast in practice. In Java, a <code>TreeSet</code>
with <code>higher(last)</code> makes every step O(log n).</p>

<h3>Union-find for the next free sunny day</h3>
<p>The reference avoids the pop. Give every day a pointer: a free sunny day
points to itself, any other day to the day after it. Following pointers
from day <code>x</code> lands on the first free sunny day at or after
<code>x</code>, and path compression makes the walks almost free. Using a
sunny day just points it at the next day.</p>
<pre><code>nxt = [d if rains[d] == 0 else d + 1 for d in range(n)] + [n]
dry = find(last[lake] + 1)
if dry &gt; day:            # the first free one is in the future
    return []
ans[dry] = lake
nxt[dry] = dry + 1</code></pre>
<p>Future sunny days are free too, which is why the found day has to be
checked against today.</p>

<h3>Complexity</h3>
<ul>
  <li>Sorted list: O(n log n) for the searches, plus the pops.</li>
  <li>Union-find: O(n &alpha;(n)), effectively O(n). O(n) memory either way.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Pumping a lake on the sunny day itself, for example whichever lake is full. The lake that needed it may be one that has not refilled yet.</li>
  <li>Taking any free sunny day instead of one after the lake's last rain. Pumping before the rain does nothing.</li>
  <li>Using the latest free sunny day instead of the earliest. In <code>[1, 0, 2, 0, 1, 2]</code>, giving day 3 to lake 1 leaves lake 2 nothing, since day 1 comes before lake 2 filled.</li>
  <li>Forgetting to set <code>ans[i] = -1</code> on rain days, or leaving unused sunny days as 0.</li>
  <li>Walking day by day from the last rain to find a free sunny day, which is O(n<sup>2</sup>) on the hidden case.</li>
</ul>

<h3>Follow-ups</h3>
<ul>
  <li><strong>Return the first day an overflow becomes unavoidable.</strong> The same greedy fails at exactly that day, because it never wastes a sunny day another refill could have used.</li>
  <li><strong>Each sunny day can pump two lakes.</strong> Keep a count per sunny day and remove it from the free set only when it is used up.</li>
  <li><strong>Talk about it as scheduling.</strong> Each refill is a job that needs one slot inside a window, and filling windows in order of their deadline with the earliest free slot is optimal. Interviewers like hearing the general name.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./mongodb-avoid-flood.tests.json').then((module) => module.default as TestCase[]),
}
