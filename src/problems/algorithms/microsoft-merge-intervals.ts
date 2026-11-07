import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './microsoft-merge-intervals.leetcode.json'
import referenceJavaScript from './microsoft-merge-intervals.reference.js?raw'
import referencePython from './microsoft-merge-intervals.reference.py?raw'
import starterJavaScript from './microsoft-merge-intervals.starter.js?raw'
import starterPython from './microsoft-merge-intervals.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>You are given byte ranges of a blob in cloud storage. Several uploads
write pieces of the blob in parallel. Each piece is a range
<code>[start, end]</code> that includes both ends, like an HTTP
<code>Range: bytes=0-499</code> header.</p>
<p>Implement the following methods in the provided <code>Solution</code>
class (top-level functions in JavaScript). Each level adds one method.</p>
`

const source = `
<p>A Microsoft SWE intern candidate for Redmond wrote on
<a href="https://www.glassdoor.com/Interview/Microsoft-Interview-E1651-RVW103932794.htm" target="_blank" rel="noreferrer">Glassdoor</a>
that their final round, interviewed in September 2024, included merge
intervals. Another Redmond intern candidate, interviewed in December 2024,
<a href="https://www.glassdoor.com/Interview/Microsoft-Interview-E1651-RVW93833721.htm" target="_blank" rel="noreferrer">reported</a>
"an intervals question" next to an LRU cache design. The 1point3acres
Microsoft question bank lists merge intervals too, last reported on 15 August
2026, with no level.</p>
<p>Levels 1 and 2 are LeetCode 56 and 57. Level 3 is not from a report. It is
the follow-up that fits an Azure Storage team: given the ranges written so
far, which bytes still have to be sent. It is close to LeetCode 163, Missing
Ranges. Ask in the real round whether ranges that only touch end to end
count as overlapping, because the answer changes level 1.</p>
<p>Persona asked the same thing of its Summer 2022 interns. Their HackerRank
online assessment was two mediums in two hours, one of them merging intervals
(<a href="https://www.1point3acres.com/interview/thread/792197" target="_blank" rel="noreferrer">1point3acres, August 2021</a>;
a <a href="https://www.1point3acres.com/interview/thread/793662" target="_blank" rel="noreferrer">second report</a>
in September 2021), and the
<a href="https://www.1point3acres.com/interview/thread/792548" target="_blank" rel="noreferrer">phone screen</a>
asked interval coverage, which is close to level 3 here. Only the post titles
and summaries are public.</p>
<p>Google has a similar intern question. A 1point3acres thread of 29 October
2024,
<a href="https://www.1point3acres.com/interview/thread/1094639" target="_blank" rel="noreferrer">a Google intern phone screen</a>
(body locked), is summarized by the site as interval scheduling with merging
and blocked intervals, followed by a DP question. A reply asks whether the
first part was LeetCode 56; the public replies do not answer.</p>
<p>A LinkedIn US intern wrote on Glassdoor that the one technical question
was merging intervals (interviewed November 2022, an older report). More
recently, a
<a href="https://leetcode.com/discuss/post/7479450/linkedin-ai-enabled-coding-round-staff-s-0jv0/" target="_blank" rel="noreferrer">staff candidate</a>
got a modified merge intervals in three steps in LinkedIn's AI coding round
(January 2026).</p>
<p>Merge Intervals is sixth on the all time Adobe list in the
<a href="https://github.com/liquidslr/leetcode-company-wise-problems/tree/main/Adobe" target="_blank" rel="noreferrer">liquidslr scrape of LeetCode's company tags</a>
(updated 20 October 2026), with no level given.</p>
<p>Amazon asked merge intervals in a 6 month SDE intern round, per a
<a href="https://leetcode.com/discuss/post/5931693/" target="_blank" rel="noreferrer">LeetCode Discuss report</a>
from October 2024, after a question on removing one element to make an
array strictly increasing.</p>
<p>MongoDB asks it too: LeetCode 56 is at the top of MongoDB's three-month
LeetCode company list and LeetCode 57 is on its all-time list (the
<a href="https://github.com/snehasishroy/leetcode-companywise-interview-questions/tree/master/mongodb" target="_blank" rel="noreferrer">GitHub snapshot</a>
updated in August 2026). No dated MongoDB report gives a level.</p>
<p>ServiceNow: an Associate Software Engineer candidate in Hyderabad listed
merge intervals among three online assessment questions, interviewed
November 2024
(<a href="https://www.glassdoor.com/Interview/ServiceNow-Interview-E403326-RVW99208339.htm" target="_blank" rel="noreferrer">Glassdoor</a>).</p>
<p>Merge Intervals is on Meta's list as well, 17th on LeetCode's all-time
Meta ranking (in the
<a href="https://github.com/liquidslr/leetcode-company-wise-problems/tree/main/Meta" target="_blank" rel="noreferrer">liquidslr mirror</a>,
updated 21 October 2026). A Meta SWE intern candidate got the related
Interval List Intersections (LeetCode 986) in January 2025, per their
<a href="https://leetcode.com/discuss/post/6242211/meta-swe-intern-by-anonymous_user-dm4b/" target="_blank" rel="noreferrer">LeetCode Discuss post</a>.</p>
<p>Morgan Stanley: Merge Intervals (LeetCode 56) or a variant was in the
India Summer Analyst online assessment in three separate reports, February
2022, October 2023 and February 2024 (LeetCode Discuss
<a href="https://leetcode.com/discuss/post/5773157/" target="_blank" rel="noreferrer">5773157</a>
and
<a href="https://leetcode.com/discuss/post/4160432/" target="_blank" rel="noreferrer">4160432</a>),
and it tops the six month list in the <a href="https://github.com/liquidslr/leetcode-company-wise-problems" target="_blank" rel="noreferrer">liquidslr scrape of LeetCode's company tags</a> (October 2026). No US report
names it.</p>
`

export const microsoftMergeIntervals: Problem = {
  slug: 'microsoft-merge-intervals',
  title: 'Merge Byte Ranges',
  difficulty: 'Medium',
  budgetMinutes: 35,
  companies: ['microsoft', 'persona', 'google', 'linkedin', 'adobe', 'amazon', 'mongodb', 'servicenow', 'meta', 'morganstanley'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Intervals', 'Sorting', 'Arrays'],
  oopFocus: [
    'Sort by start once, then only the last merged range can overlap the next one',
    'Use the input order when it is already sorted instead of sorting again',
    'Track a cursor over the ranges instead of a bitmap over the bytes',
  ],
  summary:
    'Merge overlapping byte ranges, insert one range into a merged list in one pass, then find the bytes of a blob that no write covered.',
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 10,
      title: 'Merge',
      goal: 'Sort by start, then extend or append',
      description: 'LeetCode 56 on byte ranges.',
      statement: `
<p>Implement <code>merge(intervals)</code>. Each entry of
<code>intervals</code> is a byte range
<code>[start<sub>i</sub>, end<sub>i</sub>]</code> written by an upload.
Merge the ranges that overlap. Return the smallest list of separate ranges
that covers exactly the same bytes as the input.</p>
<ul>
  <li>A range includes both ends: <code>[2, 4]</code> is bytes 2, 3 and 4.</li>
  <li>Two ranges <strong>overlap</strong> if they share at least one byte. <code>[3, 7]</code> and <code>[7, 9]</code> share byte 7 and merge into <code>[3, 9]</code>.</li>
  <li><code>[1, 2]</code> and <code>[3, 4]</code> share no byte, so they stay separate.</li>
  <li>Return the ranges sorted by start.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>There are 1 to 10<sup>4</sup> ranges, in any order, and the same range may appear more than once.</li>
  <li>Every range has <code>0 &lt;= start &lt;= end &lt;= 10<sup>9</sup></code>.</li>
</ul>
<p><strong>Follow-up:</strong> hidden cases have 4,000 ranges with a time
limit. Can you solve it in O(n log n)?</p>
`,
    },
    {
      level: 2,
      minutes: 10,
      title: 'Insert',
      goal: 'One pass over a list that is already merged',
      description: 'LeetCode 57: a new write lands in an already merged list.',
      statement: `
<p>You are given <code>intervals</code>, a list of non-overlapping ranges
sorted by start (the output of level 1), and a new range
<code>newInterval = [start, end]</code>.</p>
<p>Implement <code>insert(intervals, newInterval)</code>. Add the new range
to the list, merging it with every range it overlaps. Return the result,
sorted by start, with no two ranges overlapping.</p>
<ul>
  <li>Overlap means the same as in level 1: at least one shared byte.</li>
  <li><code>intervals</code> may be empty.</li>
  <li>You may build a new list instead of changing the input in place.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>intervals</code> holds up to 10<sup>4</sup> ranges, possibly none, sorted by start with no two overlapping.</li>
  <li>Every range, <code>newInterval</code> included, has <code>0 &lt;= start &lt;= end &lt;= 10<sup>9</sup></code>.</li>
</ul>
<p><strong>Follow-up:</strong> the input list is already sorted. Can you
solve it in O(n)?</p>
`,
    },
    {
      level: 3,
      minutes: 15,
      title: 'Missing bytes',
      goal: 'The gaps, without touching the bytes',
      description: 'Which bytes of the blob has no upload written yet?',
      statement: `
<p>You are given a blob of <code>size</code> bytes, numbered <code>0</code>
to <code>size - 1</code>, and <code>ranges</code>, the ranges written so
far. The ranges are in any order and may overlap.</p>
<p>Implement <code>missingRanges(ranges, size)</code>. Return the bytes that
no range covers, as ranges <code>[start, end]</code> sorted by start, each as
long as possible. Return an empty list if every byte has been written.</p>
<ul>
  <li>A gap exists only if it contains at least one byte. <code>[0, 4]</code> and <code>[5, 9]</code> share no byte, but together they leave nothing missing in a 10 byte blob.</li>
  <li>Missing bytes can be before the first range, between ranges, or after the last one.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= size &lt;= 10<sup>9</sup></code></li>
  <li><code>0 &lt;= ranges.length &lt;= 10<sup>4</sup></code></li>
  <li><code>0 &lt;= start &lt;= end &lt; size</code> for every range.</li>
</ul>
<p><strong>Follow-up:</strong> a hidden case is a 1 GB blob with three
writes. Can your solution run in O(n log n) for n ranges, regardless of
<code>size</code>?</p>
`,
    },
  ],
  hints: [
    'Level 1: sort the ranges by start. After that, a range can only overlap the last range you have already merged, never an earlier one.',
    'If the next range starts at or before the end of the last merged one, extend that end to the larger of the two ends. Otherwise start a new merged range.',
    'Taking the larger end matters: [1, 10] followed by [2, 3] must stay [1, 10], not shrink to [1, 3].',
    'Level 2: walk the sorted list in three phases. Copy every range that ends before the new one starts. Fold every range that starts at or before the new one ends into it. Copy the rest.',
    'Level 3: sort by start and keep nextFree, the first byte nothing has covered yet. A range that starts after nextFree leaves the gap [nextFree, start - 1]. Then nextFree becomes the larger of itself and end + 1.',
    'Do not forget the tail: if nextFree is still below size after the last range, [nextFree, size - 1] is missing too.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Do the ends count?</strong> Yes, both. A range is a set of whole bytes, like an HTTP byte range.</li>
  <li><strong>Do ranges that only touch merge?</strong> At level 1, ranges that share a byte merge; <code>[1, 2]</code> and <code>[3, 4]</code> do not. That is LeetCode's rule. Some interviewers want adjacent ranges merged as well, so ask: the fix is <code>start &lt;= last_end + 1</code>.</li>
  <li><strong>Is the input sorted?</strong> No at level 1 and 3, yes at level 2. That is the whole difference between O(n log n) and O(n).</li>
  <li><strong>May I change the input?</strong> Safer not to. Sort a copy.</li>
  <li><strong>How big is the blob?</strong> Up to 10<sup>9</sup> bytes, which rules out anything that walks the bytes.</li>
</ul>

<h3>Level 1: sort, then extend or append</h3>
<pre><code>def merge(self, intervals):
    merged = []
    for start, end in sorted(intervals):
        if merged and start &lt;= merged[-1][1]:
            merged[-1][1] = max(merged[-1][1], end)
        else:
            merged.append([start, end])
    return merged</code></pre>
<p>After sorting by start, every range that could overlap the next one has
already been folded into the last merged range, so one comparison is
enough. The <code>max</code> matters: a short range inside a long one must
not pull the end back. O(n log n) for the sort, O(n) for the output.</p>
<p>In JavaScript, <code>sort()</code> with no comparator compares as
strings, so <code>[10, 12]</code> lands before <code>[9, 9]</code>. Pass
<code>(a, b) =&gt; a[0] - b[0]</code>.</p>

<h3>Level 2: three phases, no sort</h3>
<pre><code>def insert(self, intervals, newInterval):
    start, end = newInterval
    result, i, n = [], 0, len(intervals)
    while i &lt; n and intervals[i][1] &lt; start:      # ends before: copy
        result.append(intervals[i]); i += 1
    while i &lt; n and intervals[i][0] &lt;= end:       # overlaps: fold in
        start = min(start, intervals[i][0])
        end = max(end, intervals[i][1])
        i += 1
    result.append([start, end])
    result.extend(intervals[i:])                   # starts after: copy
    return result</code></pre>
<p>The list is sorted and disjoint, so the ranges that overlap the new one
form one contiguous block. Everything before that block ends before
<code>start</code>; everything after starts after <code>end</code>. O(n)
time. A binary search can find where the block starts, but building the
output is O(n) anyway, so it only helps if you are allowed to splice in
place.</p>

<h3>Level 3: a cursor, not a bitmap</h3>
<pre><code>def missingRanges(self, ranges, size):
    gaps, next_free = [], 0
    for start, end in sorted(ranges):
        if start &gt; next_free:
            gaps.append([next_free, start - 1])
        next_free = max(next_free, end + 1)
    if next_free &lt; size:
        gaps.append([next_free, size - 1])
    return gaps</code></pre>
<p><code>next_free</code> is the first byte not covered by any range seen so
far. It only moves forward, which is why a range inside an earlier one
changes nothing. This is level 1 and the complement in one pass: you could
merge first and then read off the gaps between merged ranges, and it would
cost the same O(n log n).</p>
<p>Notice the rule changed. At level 1, <code>[0, 4]</code> and
<code>[5, 9]</code> stay apart. Here they leave no gap, because a gap has to
hold a byte. Say that out loud; it shows you read the question.</p>

<h3>Complexity</h3>
<ul>
  <li>Level 1: O(n log n) time, O(n) space for the sorted copy and the output.</li>
  <li>Level 2: O(n) time and space.</li>
  <li>Level 3: O(n log n) time, O(n) space, independent of <code>size</code>.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Comparing with the first merged range instead of the last, or with the previous input range instead of the merged one.</li>
  <li><code>merged[-1][1] = end</code> without the <code>max</code>, which shrinks <code>[1, 10]</code> to <code>[1, 3]</code> when <code>[2, 3]</code> follows.</li>
  <li><code>start &lt; last_end</code> instead of <code>&lt;=</code>, which keeps <code>[3, 7]</code> and <code>[7, 9]</code> apart although they share byte 7.</li>
  <li>The default JavaScript sort, which sorts numbers as strings.</li>
  <li>Level 2: forgetting the new range when the list is empty or when it goes after every range, so it never gets appended.</li>
  <li>Level 3: a boolean array of <code>size</code> entries. Fine for a 20 byte example, fatal for a 1 GB blob.</li>
  <li>Level 3: dropping the gap after the last range, or reporting <code>[next_free, start]</code> with the first written byte inside the gap.</li>
</ul>

<h3>Where this shows up in Azure Storage</h3>
<ul>
  <li><strong>Page blobs</strong>, which back Azure managed disks, are written in 512 byte aligned ranges. Their <em>Get Page Ranges</em> call returns exactly the merged list of ranges that hold data, so a backup or a snapshot diff only reads those.</li>
  <li><strong>Resumable uploads.</strong> A block blob is uploaded as many blocks in parallel and committed with one call. If a client dies halfway, level 3 is how it works out what is left to send.</li>
  <li><strong>Leases and locks on byte ranges.</strong> A file share that locks byte ranges has to answer "does this new lock overlap one already held?", which is level 2's search.</li>
</ul>

<h3>Follow-ups the interviewer will reach for</h3>
<ul>
  <li><strong>Ranges arrive one at a time and you query in between.</strong> Keep the merged ranges in a sorted map keyed by start (a <code>TreeMap</code> in Java, <code>sortedcontainers</code> in Python). Each insert finds its neighbours in O(log n) and removes the ones it swallows. That is LeetCode 352 and 715.</li>
  <li><strong>Total bytes written.</strong> Sum <code>end - start + 1</code> over the merged list.</li>
  <li><strong>Too many ranges for one machine.</strong> Partition by byte offset, merge each partition on its own, then fix up the one range that may cross each boundary.</li>
  <li><strong>Meeting rooms.</strong> The same sort, asking how many ranges overlap at once instead (LeetCode 253): sort the starts and the ends and sweep, or keep a min heap of ends.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./microsoft-merge-intervals.tests.json').then((module) => module.default as TestCase[]),
}
