import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './servicenow-music-playlists.leetcode.json'
import referenceJavaScript from './servicenow-music-playlists.reference.js?raw'
import referencePython from './servicenow-music-playlists.reference.py?raw'
import starterJavaScript from './servicenow-music-playlists.starter.js?raw'
import starterPython from './servicenow-music-playlists.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>A music player holds <code>n</code> different songs. You are building a
playlist: an ordered list of exactly <code>goal</code> plays, where each play
is one of the songs. Two playlists count as different when they differ at any
position.</p>
<p>Implement the following methods in the provided <code>Solution</code> class
(top-level functions in JavaScript). Each level adds one method. Level 2 is
the reported question, and level 1 is a warm-up for it.</p>
`

const source = `
<p><a href="https://prachub.com/interview-questions/count-fixed-length-playlists-that-use-every-song-with-a-replay-gap" target="_blank" rel="noreferrer">PracHub</a>
files this question under ServiceNow, reported on 1 September 2026 and
updated on 6 November 2026. It is the only question in PracHub's ServiceNow
bank that PracHub files as a ServiceNow report. The page gives the round as
"Other" and the role as Software Engineer, with no level, location or
interview date. PracHub also lists Google and Oracle for it.</p>
<p>The reported prompt: <code>n</code> different songs, a playlist of exactly
<code>goal</code> plays, every song at least once, and a song may play again
only after <code>k</code> other songs have played. Return the count modulo
10<sup>9</sup> + 7, with <code>0 &lt;= k &lt; n &lt;= goal &lt;= 100</code>.
That is LeetCode 920, Number of Music Playlists, and level 2 is that
question.</p>
<p>Level 1 is this site's warm-up, not part of the report: the same count
with no replay gap, which is the reported question with <code>k = 0</code>.
The samples are this site's own.</p>
`

export const servicenowMusicPlaylists: Problem = {
  slug: 'servicenow-music-playlists',
  title: 'Music Playlists, Then a Replay Gap',
  difficulty: 'Advanced',
  budgetMinutes: 45,
  companies: ['servicenow'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Dynamic programming', 'Combinatorics', 'Math'],
  oopFocus: [
    'Describe a partial playlist by the two numbers the next play depends on: its length and how many songs it has used',
    'Split every step into a new song or a repeat, and count each choice on its own',
    'Keep one row of the table and take the modulus at every step',
  ],
  summary:
    'Count the playlists of goal plays that use all n songs at least once, then count them again when a song may repeat only after k other plays (LeetCode 920), modulo 10^9 + 7.',
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 20,
      title: 'Every song at least once',
      goal: 'Count by how many songs are used so far',
      description: 'Count the playlists that play every song at least once.',
      statement: `
<p>Implement <code>numPlaylists(n, goal)</code>. Return how many playlists of
exactly <code>goal</code> plays use every one of the <code>n</code> songs at
least once.</p>
<ul>
  <li>A song may play any number of times, and it may play twice in a row.</li>
  <li>The count gets very large, so return it modulo 10<sup>9</sup> + 7.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= n &lt;= goal &lt;= 100</code></li>
</ul>
<p><strong>Follow-up:</strong> listing the playlists one by one takes
n<sup>goal</sup> steps. Can you count them in O(n &times; goal) time?</p>
`,
    },
    {
      level: 2,
      minutes: 25,
      title: 'The replay gap',
      goal: 'Only j - k of the used songs may repeat',
      description: 'The reported question, LeetCode 920: a song repeats only after k other plays.',
      statement: `
<p>The player now has a <strong>replay gap</strong> <code>k</code>. After a
song plays, at least <code>k</code> other plays must happen before that song
can play again. In other words, a play may not repeat any of the
<code>k</code> plays right before it.</p>
<p>Implement <code>numMusicPlaylists(n, goal, k)</code>. Return how many
playlists of exactly <code>goal</code> plays use every song at least once and
keep the gap, modulo 10<sup>9</sup> + 7.</p>
<ul>
  <li>The gap is counted in plays. Between two plays of the same song there are at least <code>k</code> plays of other songs.</li>
  <li>With <code>k = 0</code> there is no gap, and the answer is the level 1 count.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>0 &lt;= k &lt; n &lt;= goal &lt;= 100</code></li>
</ul>
<p><strong>Follow-up:</strong> can you keep a single row of the table, so the
extra space is O(n) instead of O(n &times; goal)?</p>
`,
    },
  ],
  hints: [
    'Level 1: build the playlist one play at a time. What the next play depends on is the length so far and how many different songs have been used, not which songs they were.',
    'Let ways[i][j] be the number of playlists of i plays that use exactly j different songs. The next play is either a song not used yet (n - j choices) or one already used (j choices).',
    'So ways[i][j] = ways[i - 1][j - 1] * (n - j + 1) + ways[i - 1][j] * j, starting from ways[0][0] = 1. The answer is ways[goal][n]. Take the modulus at every step.',
    'Level 2: a song never played before is never blocked, so the first term stays. Only the repeat term changes. Of the j songs used so far, which ones may play now?',
    'The k plays right before the new one are k different songs, because the gap forces that. All of them are blocked, so j - k used songs may repeat, or none when j <= k: ways[i - 1][j] * max(j - k, 0).',
    'In Java or C++, multiply in a 64-bit type before taking the modulus. A count close to 10^9 times a factor up to 100 does not fit in 32 bits.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Does order matter?</strong> Yes. Two playlists differ when any position differs.</li>
  <li><strong>Must every song play?</strong> Yes, at least once. That is what makes it more than a product of choices.</li>
  <li><strong>Is the gap counted in plays or in different songs?</strong> In plays. Between two plays of one song there are at least <code>k</code> other plays.</li>
  <li><strong>How big?</strong> Up to 100 songs and 100 plays, so listing playlists (n<sup>goal</sup> of them) is out. The answer is taken modulo 10<sup>9</sup> + 7.</li>
</ul>

<h3>Level 1: count by songs used so far</h3>
<pre><code>def numPlaylists(self, n, goal):
    MOD = 10**9 + 7
    ways = [1] + [0] * n            # ways[j]: playlists using exactly j songs
    for _ in range(goal):
        longer = [0] * (n + 1)
        for j in range(1, n + 1):
            new_song = ways[j - 1] * (n - j + 1)
            old_song = ways[j] * j
            longer[j] = (new_song + old_song) % MOD
        ways = longer
    return ways[n]</code></pre>
<p>A partial playlist only needs two numbers to decide its future: how long
it is and how many different songs it has used. The next play either picks
one of the <code>n - j</code> songs not heard yet, which moves the count from
<code>j</code> to <code>j + 1</code>, or one of the <code>j</code> songs
already heard, which keeps it at <code>j</code>. Every playlist is built by
exactly one sequence of such choices, so adding the two terms counts each one
once. The answer is the entry for all <code>n</code> songs after
<code>goal</code> plays.</p>
<p>There is also a formula. With no need to use every song there are
n<sup>goal</sup> playlists. Inclusion-exclusion over the songs left out gives
the sum of (-1)<sup>j</sup> C(n, j) (n - j)<sup>goal</sup> for j from 0 to n.
It is worth mentioning, but the table is easier to extend to level 2.</p>

<h3>Level 2: the gap only changes the repeat term</h3>
<pre><code>def numMusicPlaylists(self, n, goal, k):
    MOD = 10**9 + 7
    ways = [1] + [0] * n
    for _ in range(goal):
        longer = [0] * (n + 1)
        for j in range(1, n + 1):
            new_song = ways[j - 1] * (n - j + 1)
            old_song = ways[j] * max(j - k, 0)
            longer[j] = (new_song + old_song) % MOD
        ways = longer
    return ways[n]</code></pre>
<p>A song never heard before can always play. A song heard before can play
only if it is not one of the last <code>k</code> plays. Those <code>k</code>
plays are always <code>k</code> different songs, because the rule itself
stops any repeat inside a window of <code>k + 1</code> plays. So exactly
<code>j - k</code> of the used songs are allowed. Early on, while
<code>j &lt;= k</code>, no repeat is allowed at all, and the
<code>max</code> keeps that term at zero. With <code>k = 0</code> this is the
level 1 table.</p>

<h3>Complexity</h3>
<ul>
  <li>Both levels: O(n &times; goal) time.</li>
  <li>O(n) extra space with one row, as above. The full table is O(n &times; goal).</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Returning the sum over every <code>j</code> instead of the entry for <code>j = n</code>, which counts playlists that skip songs.</li>
  <li>Writing <code>j - k</code> without the <code>max</code>. It goes negative while <code>j &lt; k</code> and subtracts playlists.</li>
  <li>An off by one in the gap: <code>j - k - 1</code> blocks one song too many.</li>
  <li>Taking the modulus only at the end. Python survives it with big integers, but a 32-bit or 64-bit count overflows long before the last play.</li>
  <li>Recursion over (plays left, songs used) with no memo: exponential.</li>
</ul>

<h3>Follow-ups the interviewer will reach for</h3>
<ul>
  <li><strong>A closed form for level 2</strong>: with m songs allowed and no need to use all of them, play i has m - min(i, k) choices. Inclusion-exclusion over the songs left out then gives the answer in O(n log goal) with factorials and fast powers.</li>
  <li><strong>Songs do not all have to play</strong>: drop the inclusion-exclusion and multiply the choices: n &times; (n - 1) &times; ... down to n - k, then (n - k) for every later play.</li>
  <li><strong>Build one valid playlist</strong>: play the songs in a fixed order and loop. Any gap below <code>n</code> is kept.</li>
  <li><strong>Level 1 as a formula</strong>: it is n! times the Stirling number S(goal, n), the ways to split the plays into <code>n</code> unlabelled groups.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./servicenow-music-playlists.tests.json').then((module) => module.default as TestCase[]),
}
