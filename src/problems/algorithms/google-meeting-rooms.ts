import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './google-meeting-rooms.leetcode.json'
import referenceJavaScript from './google-meeting-rooms.reference.js?raw'
import referencePython from './google-meeting-rooms.reference.py?raw'
import starterJavaScript from './google-meeting-rooms.starter.js?raw'
import starterPython from './google-meeting-rooms.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>You are given meetings as <code>[start, end]</code> pairs. A meeting holds
its room from <code>start</code> up to, but not including, <code>end</code>.
A meeting that starts at 5 can use the room of one that ends at 5.</p>
<p>Implement the following methods in the provided <code>Solution</code>
class (top-level functions in JavaScript). Each level adds one method. Level
1 is LeetCode 253, Meeting Rooms II. Level 2 assigns a room to each meeting.
Level 3 is LeetCode 2402, Meeting Rooms III: a fixed number of rooms, and
meetings that have to wait.</p>
`

const source = `
<p>PracHub lists
<a href="https://prachub.com/coding-questions/find-minimum-rooms-needed" target="_blank" rel="noreferrer">Find Minimum Rooms Needed</a>
as a Google Software Engineer intern technical screen question, last updated
19 April 2026 (text locked). A 1point3acres thread of 2 February 2026,
<a href="https://www.1point3acres.com/interview/thread/1163669" target="_blank" rel="noreferrer">Google SDE intern tech phone screen</a>,
is summarized by the site as two coding rounds, one on the minimum number of
meeting rooms and one on a string problem solved with recursion or DP (body
locked).</p>
<p>In the
<a href="https://www.1point3acres.com/interview/problems/company/google" target="_blank" rel="noreferrer">1point3acres Google question bank</a>,
a meeting rooms entry with variants is the most reported coding question: 17 reports,
SWE and MLE, phone screen to onsite, last on 29 September 2026. It does not
say which of them were interns, and the text is locked.</p>
<p>Level 1 is LeetCode 253. Levels 2 and 3 are not from an intern report.
They are the common variants (name the rooms, then LeetCode 2402), chosen
because the bank calls the question a set of variants without saying which
ones.</p>
<p>Amazon uses the same question with jobs and machines. An SDE intern
candidate on
<a href="https://leetcode.com/discuss/post/8510382/" target="_blank" rel="noreferrer">LeetCode Discuss</a>
(September 2026, code on paper) had to find the fewest machines for jobs
with start and end times, where a machine is free again at the end time.
The interviewer gave no tests and asked for the candidate's own.</p>
<p>Morgan Stanley: Meeting Rooms II (LeetCode 253) is in Morgan Stanley's
all-time list in the <a href="https://github.com/snehasishroy/leetcode-companywise-interview-questions" target="_blank" rel="noreferrer">snehasishroy company-wise snapshot</a> (August 2026), with no dated report.</p>
`

export const googleMeetingRooms: Problem = {
  slug: 'google-meeting-rooms',
  title: 'Meeting Rooms',
  difficulty: 'Medium',
  budgetMinutes: 40,
  companies: ['google', 'amazon', 'morganstanley'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Intervals', 'Heap', 'Sorting', 'Simulation'],
  oopFocus: [
    'Sort by start and keep a min heap of the times rooms free up',
    'Keep a second heap of free room numbers when the room identity matters',
    'Turn a waiting meeting into a delayed one that keeps its length',
  ],
  summary:
    'The fewest rooms that fit every meeting (LeetCode 253), then which room each meeting gets, then a fixed number of rooms where meetings wait (LeetCode 2402).',
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 10,
      title: 'How many rooms',
      goal: 'The most meetings running at once',
      description: 'LeetCode 253, Meeting Rooms II.',
      statement: `
<p>Each entry of <code>intervals</code> is a meeting
<code>[start, end]</code>.</p>
<p>Implement <code>minMeetingRooms(intervals)</code>. Return the smallest
number of rooms that can hold all meetings, with no two meetings in the same
room at the same time.</p>
<ul>
  <li>A meeting uses its room from <code>start</code> up to, but not
  including, <code>end</code>. <code>[1, 5]</code> and <code>[5, 9]</code>
  can share a room.</li>
  <li>Meetings are in any order, and the same meeting may appear twice.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>Between 1 and 10<sup>4</sup> meetings.</li>
  <li>Times are whole numbers from 0 to 10<sup>6</sup>, and every meeting starts before it ends.</li>
</ul>
<p><strong>Follow-up:</strong> counting, for every meeting, how many others
are running at its start is O(n<sup>2</sup>). A hidden case has 5,000
meetings with a time limit. Can you do it in O(n log n)?</p>
`,
    },
    {
      level: 2,
      minutes: 15,
      title: 'Which room',
      goal: 'Name the room, lowest number first',
      description: 'Assign every meeting a room number, reusing the lowest free one.',
      statement: `
<p>Implement <code>assignRooms(intervals)</code>. Return the room number of
each meeting, in the order of <code>intervals</code>.</p>
<p>Rooms are numbered from 0. Process meetings by start time. Break ties by
position in <code>intervals</code>. When a meeting starts:</p>
<ol>
  <li>Every room whose meeting has ended (end at or before this start) becomes free.</li>
  <li>The meeting takes the lowest-numbered free room.</li>
  <li>If no room is free, it opens a new room, numbered one more than the highest so far.</li>
</ol>
<p>The number of rooms opened equals the level 1 answer.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>Same as level 1.</li>
</ul>
<p><strong>Follow-up:</strong> scanning every room for a free one is O(n)
per meeting, and a hidden case opens thousands of rooms. Can you keep each
meeting at O(log n)?</p>
`,
    },
    {
      level: 3,
      minutes: 15,
      title: 'Fixed rooms',
      goal: 'Meetings wait for a room and keep their length',
      description: 'LeetCode 2402, Meeting Rooms III: n rooms, delays, the busiest room.',
      statement: `
<p>There are exactly <code>n</code> rooms, numbered <code>0</code> to
<code>n - 1</code>. Every start time in <code>meetings</code> is
different.</p>
<p>Implement <code>mostBooked(n, meetings)</code>. Return the room that held
the most meetings. On a tie, return the lowest room number.</p>
<p>Process meetings by start time:</p>
<ol>
  <li>Rooms whose meeting has ended become free.</li>
  <li>If a room is free, the meeting takes the lowest-numbered free room and runs at its own time.</li>
  <li>If no room is free, the meeting waits for the room that frees up first (the lowest-numbered one if several free at the same moment). It then runs there for its original length.</li>
  <li>A meeting that waited keeps its place in the order: it goes before any meeting with a later original start.</li>
</ol>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>From 1 to 50 rooms, and from 1 to 2 &times; 10<sup>4</sup> meetings.</li>
  <li>Times are whole numbers from 0 to 10<sup>5</sup>. Every meeting starts before it ends, and no two start at the same time.</li>
</ul>
`,
    },
  ],
  hints: [
    'Level 1: sort by start. Keep a min heap of the end times of meetings holding a room. If the smallest end is at or before the next start, that room is free: replace its end. Otherwise open a room. The heap size is the answer.',
    'Equivalently: sort the starts and the ends separately and sweep. A start before the next end needs a room; an end at or before the next start frees one.',
    'Level 2: the heap of end times no longer says which room. Keep (end, room) pairs for busy rooms and a second min heap of free room numbers. Before each meeting, move every busy room that has ended into the free heap.',
    'Release every room that has ended before choosing, not just one. Otherwise a lower-numbered room that is already free can be missed.',
    'Level 3: when no room is free, pop the busy room with the smallest (end, room) and push it back with end + (meeting length). The delayed meeting runs there.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Does a meeting ending at 5 clash with one starting at 5?</strong> Here it does not. Some versions say it does: then the comparison becomes <code>&lt;</code> instead of <code>&lt;=</code>.</li>
  <li><strong>Is the input sorted?</strong> No.</li>
  <li><strong>Level 2: which room on a tie?</strong> The lowest number. Ask, because "any free room" makes the answer not unique.</li>
  <li><strong>Level 3: can starts repeat?</strong> No, all starts differ, so the order is fixed.</li>
</ul>

<h3>Level 1: a heap of end times</h3>
<pre><code>def minMeetingRooms(self, intervals):
    ends = []
    for start, end in sorted(intervals):
        if ends and ends[0] &lt;= start:
            heapreplace(ends, end)      # reuse the room that freed first
        else:
            heappush(ends, end)         # open a room
    return len(ends)</code></pre>
<p>Rooms are never closed, only reused, so the heap size at the end is the
most that were ever needed. O(n log n) time, O(n) space. The two pointer
version sorts starts and ends separately and keeps a running count; it has
the same cost and no heap.</p>

<h3>Level 2: two heaps</h3>
<pre><code>free, busy, opened = [], [], 0
for i in sorted(range(n), key=lambda i: (intervals[i][0], i)):
    start, end = intervals[i]
    while busy and busy[0][0] &lt;= start:
        heappush(free, heappop(busy)[1])
    room = heappop(free) if free else opened
    if room == opened:
        opened += 1
    room_of[i] = room
    heappush(busy, (end, room))</code></pre>
<p>Every room enters and leaves each heap at most once per meeting, so this
is O(n log n). The <code>while</code> matters: releasing only the earliest
room can leave room 0 sitting free in <code>busy</code> while the meeting
takes room 3.</p>

<h3>Level 3: LeetCode 2402</h3>
<pre><code>free = list(range(n)); busy = []; held = [0] * n
for start, end in sorted(meetings):
    while busy and busy[0][0] &lt;= start:
        heappush(free, heappop(busy)[1])
    if free:
        room = heappop(free)
        heappush(busy, (end, room))
    else:
        frees_at, room = heappop(busy)
        heappush(busy, (frees_at + end - start, room))
    held[room] += 1
return held.index(max(held))</code></pre>
<p>A waiting meeting does not need a queue of its own. Meetings are taken in
start order, and the one that waits simply takes the room that frees first,
shifted by its own length. The <code>(end, room)</code> tuple order makes a
tie on end pick the lower room. O(m log n) for m meetings.</p>

<h3>Common traps</h3>
<ul>
  <li><code>&lt;</code> where the rule wants <code>&lt;=</code>, which opens a room for back to back meetings.</li>
  <li>Level 1: counting, for each meeting, how many others overlap it anywhere. <code>[0, 10]</code> overlaps both <code>[1, 2]</code> and <code>[3, 4]</code>, yet 2 rooms are enough. Count what runs at one moment, a start time.</li>
  <li>Level 2: releasing one room per meeting instead of all that have ended.</li>
  <li>Level 3: a delayed meeting keeping its original end time instead of its length.</li>
  <li>Level 3: in a typed language, end times grow with delays; they fit in 64 bits, not always in 32.</li>
</ul>

<h3>Follow-ups the interviewer will reach for</h3>
<ul>
  <li><strong>Can one person attend everything?</strong> (LeetCode 252) Sort and check neighbours.</li>
  <li><strong>The busiest moment.</strong> The sweep that answers level 1 also says when it happens.</li>
  <li><strong>Meetings arrive one at a time.</strong> Keep the heaps between calls; the order assumption breaks if a later call has an earlier start, which needs a sorted map of bookings instead (LeetCode 731, 732).</li>
  <li><strong>Room capacities.</strong> Each meeting has a size and each room a capacity: take the smallest free room that fits, a sorted structure keyed by capacity.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () => import('./google-meeting-rooms.tests.json').then((module) => module.default as TestCase[]),
}
