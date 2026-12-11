import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './ramp-mentions-and-squares.leetcode.json'
import referenceJavaScript from './ramp-mentions-and-squares.reference.js?raw'
import referencePython from './ramp-mentions-and-squares.reference.py?raw'
import starterJavaScript from './ramp-mentions-and-squares.starter.js?raw'
import starterPython from './ramp-mentions-and-squares.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>Two short, unrelated questions, the way a two question online assessment
hands them over. Implement the following methods in the provided
<code>Solution</code> class (top-level functions in JavaScript). Each level
adds one method.</p>
`

const source = `
<p>PracHub files both questions under Ramp, Software Engineer, online
assessment, with an intern tag in its Ramp list and the date 7 November 2026:
<a href="https://prachub.com/coding-questions/count-per-user-at-mentions-with-comma-separated-ids-in-chat-messages" target="_blank" rel="noreferrer">count per user @ mentions in chat messages</a>
and
<a href="https://prachub.com/coding-questions/count-overlapping-pairs-of-2x2-squares-given-their-centers" target="_blank" rel="noreferrer">count overlapping pairs of 2 by 2 squares</a>.
Both also sit at the top of the
<a href="https://www.1point3acres.com/interview/problems/company/ramp" target="_blank" rel="noreferrer">1point3acres Ramp problem list</a>.</p>
<p>A
<a href="https://www.1point3acres.com/interview/thread/1197332" target="_blank" rel="noreferrer">1point3acres thread</a>
posted on 17 November 2026 describes the Ramp Software Engineer Intern
CodeSignal assessment for Fall 2026 as two questions that reward careful
reading. Its body is behind a login, so pairing it with these two questions
is a guess from the dates and the intern tag. Other intern reports from
early 2026 describe a four level scenario instead, so Ramp seems to send more
than one assessment.</p>
<p>What is reconstructed: the reports give each task in a line or two. The
exact mention grammar follows PracHub's write-up. PracHub notes that the
report does not say whether squares that only touch count, and this version
counts them. The output format of level 1 and every example are this
version's own.</p>
`

export const rampMentionsAndSquares: Problem = {
  slug: 'ramp-mentions-and-squares',
  title: 'Chat Mentions, Then Overlapping Squares',
  difficulty: 'Medium',
  budgetMinutes: 35,
  companies: ['ramp'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Strings', 'Parsing', 'Hash map', 'Geometry'],
  oopFocus: [
    'Scan a string once with an index instead of splitting on a character that means two things',
    'Count per message with a set so repeats inside one message do not add up',
    'Bucket points by position so each one looks at a fixed number of neighbors',
  ],
  summary:
    'Count how many chat messages mention each user when one @ can name several ids, then count the pairs of 2 by 2 squares that overlap or touch without comparing every pair.',
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 15,
      title: 'Mentions per user',
      goal: 'Parse @id,id groups and count messages',
      description: 'Count the messages that mention each user.',
      statement: `
<p>Implement <code>countMentions(messages)</code>. Each string is one chat
message. A message mentions users with <code>@</code>, and one
<code>@</code> can name several users separated by commas, as in
<code>@mia,leo</code>. For every mentioned user, count the messages that
mention them.</p>
<ul>
  <li>An id is a run of lowercase letters, digits and underscores, taken as long as possible.</li>
  <li>An <code>@</code> followed by an id character starts a mention, even in the middle of a word. An <code>@</code> followed by anything else, or at the end of the message, mentions nobody.</li>
  <li>After an id, a comma followed right away by an id character adds one more id to the same mention. Anything else ends the mention, and that includes a space after the comma: <code>@mia,leo</code> mentions both, <code>@mia, leo</code> mentions only <code>mia</code>.</li>
  <li>A user named several times in one message counts once for that message.</li>
  <li>Return one string per mentioned user, <code>"id count"</code> with one space. Highest count first. Ties go by id in plain string order, so <code>u10</code> comes before <code>u2</code>.</li>
  <li>If nobody is mentioned, return an empty list.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>messages</code> has 1 to 10<sup>4</sup> strings of 0 to 500 characters each.</li>
  <li>A message holds only lowercase letters, digits, underscores, spaces and the characters <code>@ , . ! ?</code></li>
</ul>
`,
    },
    {
      level: 2,
      minutes: 20,
      title: 'Overlapping squares',
      goal: 'Count close pairs without checking every pair',
      description: 'Count the pairs of 2 by 2 squares that overlap, given their centers.',
      statement: `
<p>Implement <code>countOverlappingPairs(centers)</code>. Every entry
<code>[x, y]</code> is the center of a square that is 2 wide and 2 tall, with
sides parallel to the axes. Return the number of pairs of squares that
overlap.</p>
<ul>
  <li>Two squares overlap when they share at least one point. Squares that only touch along an edge or at a corner count.</li>
  <li>Several squares can have the same center. Each of them is its own square, and they all overlap each other.</li>
  <li>A pair is two different entries of <code>centers</code>. Count each pair once.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>centers</code> has 1 to 10<sup>5</sup> entries.</li>
  <li>Every coordinate is an integer between -10<sup>9</sup> and 10<sup>9</sup>.</li>
  <li>The answer can pass 2<sup>31</sup>. Python and JavaScript hold it exactly.</li>
</ul>
<p><strong>Follow-up:</strong> a hidden case has 8,000 centers and a 2
second limit. Checking every pair is 32 million comparisons. Can each square
look only at the places where a partner could be?</p>
`,
    },
  ],
  hints: [
    'Level 1: do not split on commas or spaces. Walk the message with an index and act only when you stand on an @.',
    'After the @, read an id as far as it goes. If the next character is a comma and the one after it is an id character, read another id. Otherwise the mention is over.',
    'Collect the ids of one message in a set, then add 1 to each. That is what makes a repeat inside one message count once.',
    'Sort the users with a key of (-count, id).',
    'Level 2: two squares meet exactly when their centers are at most 2 apart in x and at most 2 apart in y.',
    'The coordinates are integers, so a partner of a square at (x, y) can only sit on one of 25 centers: x - 2 to x + 2 and y - 2 to y + 2.',
    'Count how many squares sit on each center in a hash map. Squares on one center give n * (n - 1) / 2 pairs. For two different centers, multiply the two counts, and make sure you count that pair of centers from one side only.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>What ends an id?</strong> Any character that is not a lowercase letter, a digit or an underscore. So <code>@leo!</code> mentions <code>leo</code>.</li>
  <li><strong>Does a comma always continue the mention?</strong> Only when an id character follows it at once. <code>@mia, leo</code> and <code>@mia,</code> both mention only <code>mia</code>.</li>
  <li><strong>Is the count per mention or per message?</strong> Per message. This is the line people misread.</li>
  <li><strong>Do touching squares count?</strong> Ask. The report does not say. Here they do, which makes the test <code>&lt;= 2</code> and not <code>&lt; 2</code>.</li>
</ul>

<h3>Level 1: one scan per message</h3>
<p>Splitting the message on spaces or commas goes wrong fast, because a
comma means two things: part of a mention, or plain punctuation. An index
scan has no such problem. Stand on an <code>@</code>, then read
<code>id</code>, <code>,id</code>, <code>,id</code> for as long as the
pattern holds.</p>
<pre><code>def read_group(self, message, i, found):
    while True:
        end = i
        while end &lt; len(message) and message[end] in ID_CHARS:
            end += 1
        if end == i:
            return i            # no id here
        found.add(message[i:end])
        if end == len(message) or message[end] != ',':
            return end
        i = end + 1             # past the comma</code></pre>
<p>The function returns the index where it stopped, and the outer loop goes
on from there. That matters for <code>@x,@y</code>: the group stops on the
second <code>@</code>, and the outer loop starts a new mention on it.</p>
<p>Each message fills its own set, and every id in the set adds 1 to that
user's count. Sorting by <code>(-count, id)</code> gives the order. The scan
is O(total characters), the sort is O(u log u) for u users.</p>

<h3>Level 2: bucket the centers</h3>
<p>Two squares of side 2 meet when their centers differ by at most 2 in x
and at most 2 in y. Checking every pair with that test is O(n<sup>2</sup>):
correct, and too slow for 10<sup>5</sup> centers.</p>
<p>The centers are integers. So the partners of a square at
<code>(x, y)</code> can only sit on the 25 centers from
<code>x - 2</code> to <code>x + 2</code> and <code>y - 2</code> to
<code>y + 2</code>. Count the squares on each center in a hash map and look
those places up.</p>
<pre><code>def countOverlappingPairs(self, centers):
    at = {}
    for x, y in centers:
        at[(x, y)] = at.get((x, y), 0) + 1
    pairs = 0
    for (x, y), here in at.items():
        pairs += here * (here - 1) // 2
        for dx, dy in HALF_OFFSETS:
            pairs += here * at.get((x + dx, y + dy), 0)
    return pairs</code></pre>
<p><code>HALF_OFFSETS</code> holds 12 of the 24 offsets around a center: the
ones with <code>dx &gt; 0</code>, plus <code>dx == 0</code> with
<code>dy &gt; 0</code>. Every pair of different centers is then seen from
exactly one of its two ends. The other way is to use all 24 offsets and
halve the total. O(n) time and space.</p>

<h3>Common traps</h3>
<ul>
  <li>Level 1: counting every mention, so a user named twice in one message gets 2.</li>
  <li>Level 1: a regular expression like <code>@[a-z0-9_,]+</code>. It swallows trailing commas and double commas, and <code>@a,,b</code> should mention only <code>a</code>.</li>
  <li>Level 1: sorting ids as numbers. <code>u10</code> before <code>u2</code> is plain string order.</li>
  <li>Level 2: using <code>&lt; 2</code>, which drops the squares that only touch.</li>
  <li>Level 2: counting each pair of different centers from both sides, which doubles the answer.</li>
  <li>Level 2 in JavaScript: packing <code>x</code> and <code>y</code> into one number. With coordinates up to 10<sup>9</sup> the product passes 2<sup>53</sup>. Use a string key.</li>
</ul>

<h3>Follow-ups the interviewer may reach for</h3>
<ul>
  <li><strong>The centers are not integers.</strong> Bucket by <code>floor(x / 2)</code> and <code>floor(y / 2)</code>. Partners are in the same cell or one of the 8 around it, and each candidate still needs the real distance test.</li>
  <li><strong>Squares of different sizes.</strong> Sort by left edge and sweep, keeping the active squares in a structure ordered by y.</li>
  <li><strong>Mentions arrive as a stream.</strong> Keep the counts map between messages. The top users at any moment come from a heap or a sorted structure keyed by count.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () => import('./ramp-mentions-and-squares.tests.json').then((module) => module.default as TestCase[]),
}
