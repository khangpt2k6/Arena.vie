import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './rippling-music-analytics.leetcode.json'
import referenceJavaScript from './rippling-music-analytics.reference.js?raw'
import referencePython from './rippling-music-analytics.reference.py?raw'
import starterJavaScript from './rippling-music-analytics.starter.js?raw'
import starterPython from './rippling-music-analytics.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>Implement play analytics for a music player, <code>MusicPlayer</code>.
Each level adds methods to the same class.</p>
<p>These rules apply to every level:</p>
<ul>
  <li>Songs get integer ids in the order they are added, starting at 1. Two songs may share a name and are still different songs.</li>
  <li>Users are integer ids. A user exists as soon as a call names them. There is no call to add a user.</li>
  <li>Song names are compared as plain strings, character by character, by character code. Every uppercase letter sorts before every lowercase one, so <code>"Zebra"</code> comes before <code>"apple"</code>. A name comes before any longer name that begins with it.</li>
</ul>

<p>Each case is two lines: the operations, then their arguments. The judge
creates the object with the first operation and calls the rest in order. The
expected output is the return value of each call, with <code>null</code> for
the constructor.</p>
`

const source = `
<p>A Rippling coding round reported several times on LeetCode Discuss since
2024. The most complete write-up,
<a href="https://leetcode.com/discuss/post/6343001/rippling-interview-question-by-anonymous-yi4p/" target="_blank" rel="noreferrer">from January 2025</a>,
spells out the base spec in the most detail. In short: <code>add_song(name)</code> returns
an auto-incremented id starting at 1, <code>play_song(song_id, user_id)</code>
prints <code>Error: Song ID &lt;id&gt; does not exist.</code> for an unknown
id, a user counts once per song, and <code>print_analytics</code> sorts by
unique listeners, most first, then by name, printing
<code>&lt;name&gt; (&lt;count&gt; unique listeners)</code>. Here the methods
return those strings instead of printing them.</p>
<p>Other reports:
<a href="https://leetcode.com/discuss/post/5590877/rippling-sde-2-interview-experience-by-a-rtf9/" target="_blank" rel="noreferrer">SDE-2, August 2024</a>,
<a href="https://leetcode.com/discuss/post/6314198/rippling-l6-interview-experience-reject-7csud/" target="_blank" rel="noreferrer">L6, January 2025</a> and
<a href="https://leetcode.com/discuss/post/6523760/rippling-sde-2-rejected-by-anonymous_use-rccw/" target="_blank" rel="noreferrer">SDE-2, March 2025</a>.
The follow-ups they name became the later levels. The March 2025 candidate,
who was rejected, named one specific miss in a follow-up: the list it returned
was not unique.</p>
<p>These reports are for SDE-1, SDE-2 / SWE II and senior loops. None confirms
it for US interns. SWE II candidates say Rippling reuses the same questions
across levels, and that interviewers expect code that runs, not pseudocode.</p>
`

export const ripplingMusicAnalytics: Problem = {
  slug: 'rippling-music-analytics',
  title: 'Music Player Analytics',
  difficulty: 'Medium',
  budgetMinutes: 35,
  companies: ['rippling'],
  category: 'icf',
  group: 'simulation',
  topics: ['Simulation', 'Hashing', 'Sorting', 'Ordered dict'],
  oopFocus: [
    'Give each song an object that owns its set of listeners',
    'Give each user an object that owns their history, instead of parallel dicts on the player',
    'Write the sort order as one key, so the tie-breaks cannot drift apart',
  ],
  summary:
    'A Rippling round reported since 2024: count unique listeners per song and rank them, then return the last k distinct songs a user played, then star songs and list the latest favourites.',
  source,
  description,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 15,
      title: 'Songs and analytics',
      goal: 'Count each listener once and rank the songs',
      description: 'Add songs, record plays, report unique listeners per song.',
      statement: `
<p>Implement the <code>MusicPlayer</code> class:</p>
<ul>
  <li><code>MusicPlayer()</code> starts with no songs.</li>
  <li><code>int addSong(string name)</code> adds a song and returns its id: 1 for the first song, 2 for the second, and so on.</li>
  <li><code>string playSong(int songId, int userId)</code> records that the user played the song and returns <code>""</code>. If no song has that id, record nothing and return exactly <code>"Error: Song ID &lt;songId&gt; does not exist."</code>, with the id written as a plain integer.</li>
  <li><code>List[str] getAnalytics()</code> returns one line per song, for every song: <code>"&lt;name&gt; (&lt;count&gt; unique listeners)"</code>, where count is the number of distinct users who have played it.</li>
</ul>
<ul>
  <li>A user who plays the same song many times counts once for it.</li>
  <li>The line always says <code>unique listeners</code>, even for 1 or 0.</li>
  <li>Lines are sorted by count, highest first. Equal counts are sorted by name in ascending order. Songs with the same name and count are sorted by id, smallest first.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= name.length &lt;= 30</code>, printable ASCII characters only.</li>
  <li><code>-10<sup>9</sup> &lt;= songId &lt;= 10<sup>9</sup></code> and <code>1 &lt;= userId &lt;= 10<sup>6</sup></code></li>
  <li>At most <code>10<sup>4</sup></code> calls in total, at most <code>10<sup>3</sup></code> of them to <code>addSong</code> and at most <code>100</code> to <code>getAnalytics</code>.</li>
  <li><code>playSong</code> runs in <code>O(1)</code> on average.</li>
</ul>
`,
    },
    {
      level: 2,
      minutes: 10,
      title: 'Recently played',
      goal: "Keep each user's distinct songs in order of last play",
      description: 'Return the last k distinct songs a user played.',
      statement: `
<p>All level 1 rules still apply.</p>
<p>Implement <code>List[str] recentSongs(int userId, int k)</code>. Return the
names of the last <code>k</code> distinct songs the user played, most recently
played first.</p>
<ul>
  <li>Each song appears at most once, at the position of its latest play. Playing a song again moves it to the front.</li>
  <li>Two different songs with the same name are two entries.</li>
  <li>A failed <code>playSong</code> recorded nothing, so it is not in the history.</li>
  <li>If the user played fewer than <code>k</code> distinct songs, return all of them.</li>
  <li>If <code>k</code> is 0 or the user has never played a song, return <code>[]</code>.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>The level 1 constraints hold.</li>
  <li><code>0 &lt;= k &lt;= 10<sup>3</sup></code></li>
  <li><code>playSong</code> still runs in <code>O(1)</code> on average, however long a user's history gets.</li>
</ul>
`,
    },
    {
      level: 3,
      minutes: 10,
      title: 'Favourites',
      goal: 'Star and unstar songs, newest star first',
      description: 'Let users star songs and list their latest favourites.',
      statement: `
<p>Users can now star songs. All earlier rules still apply. Implement three
more methods:</p>
<ul>
  <li><code>boolean starSong(int userId, int songId)</code> stars the song for that user and returns <code>true</code>. If no song has that id or the user has already starred it, return <code>false</code> and change nothing.</li>
  <li><code>boolean unstarSong(int userId, int songId)</code> removes the user's star from the song and returns <code>true</code>. If the user has not starred that song, return <code>false</code>.</li>
  <li><code>List[str] lastStarred(int userId, int n)</code> returns the names of the user's currently starred songs, most recently starred first, at most <code>n</code> of them.</li>
</ul>
<ul>
  <li>A user can star a song without having played it.</li>
  <li>A star is not a play. It changes neither <code>getAnalytics</code> nor <code>recentSongs</code>.</li>
  <li>A song that is unstarred and starred again counts as starred at the later time.</li>
  <li>If <code>n</code> is 0 or the user has no starred songs, return <code>[]</code>.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>The earlier constraints hold.</li>
  <li><code>0 &lt;= n &lt;= 10<sup>3</sup></code></li>
  <li><code>starSong</code> and <code>unstarSong</code> run in <code>O(1)</code> on average.</li>
</ul>
`,
    },
  ],
  hints: [
    'Give each song a set of user ids. Its size is the unique listener count, and a replay changes nothing.',
    'Sort with one key: (-count, name, id). In JavaScript compare names with < and >, not localeCompare, which puts "apple" before "Banana".',
    'For recent songs, a list per user with remove then append is correct but O(n) per play. An OrderedDict with move_to_end, or a JavaScript Map with delete then set, keeps songs in order of last play in O(1).',
    'Read the newest k from the end: islice(reversed(history.values()), k) in Python.',
    'Stars use the same structure, keyed by song id in the order starred. Unstar deletes the key, so starring again lands at the newest end.',
    'Keep stars apart from plays. A star is not a play and changes neither the analytics nor the recent songs.',
  ],
  editorial: `
<p>The base question is a warm up, and the reports agree on what decides it:
each listener counted once, the exact output format, and whether the
follow-ups slot into the same objects or force a rewrite. One rejected
candidate named the miss in a follow-up: the list was not unique.</p>

<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Does a replay count?</strong> No. Unique listeners means distinct users.</li>
  <li><strong>Are unplayed songs in the analytics?</strong> Yes, with 0.</li>
  <li><strong>How do equal counts sort?</strong> By name, then by id. Ask whether the name order is case sensitive; here it is plain character order.</li>
  <li><strong>Can two songs share a name?</strong> Yes. They are different songs with different ids.</li>
  <li><strong>Is a failed play recorded anywhere?</strong> No.</li>
</ul>

<h3>Level 1</h3>
<p>A <code>Song</code> owns its id, its name and a set of the users who played
it. The player keeps a dict from id to song, and the next id is the number of
songs plus one.</p>
<pre><code>def getAnalytics(self):
    ranked = sorted(self._songs.values(), key=lambda s: (-s.count(), s.name, s.song_id))
    return ['%s (%d unique listeners)' % (s.name, s.count()) for s in ranked]</code></pre>
<p>A play is O(1) and the analytics are O(S log S) for S songs. One sort key
with every tie-break in it is easier to get right than a chain of
<code>if</code>s in a comparator. In JavaScript, write the comparator with
<code>&lt;</code> and <code>&gt;</code>: <code>localeCompare</code> sorts
<code>"apple"</code> before <code>"Banana"</code>, Python's order does the
opposite, and the judge uses Python's.</p>

<h3>Level 2</h3>
<p>Each user now needs their own history, so give them an object. The history
is "the songs in order of last play, each once", which is exactly an ordered
dict with move-to-end:</p>
<pre><code>def play(self, song):
    self._recent[song.song_id] = song
    self._recent.move_to_end(song.song_id)

def recent(self, k):
    return [s.name for s in islice(reversed(self._recent.values()), k)]</code></pre>
<p>A play stays O(1), and the query is O(k). Key it on the song id, not the
name, or two songs called <code>"Intro"</code> collapse into one. A list with
<code>remove</code> then <code>append</code> gives the same answers in O(n)
per play, and scanning the whole play log backwards gives them in O(plays)
per query. Both are fine to say first. This is LeetCode 146's LRU order
without the eviction.</p>
<p>In JavaScript a <code>Map</code> keeps insertion order and
<code>delete</code> then <code>set</code> moves a key to the end, but a Map
cannot be walked backwards, so the query copies it: O(distinct songs) rather
than O(k). For O(k), keep a doubly linked list of songs plus a Map from id to
node, which is the LRU cache.</p>

<h3>Level 3</h3>
<p>Favourites are the same structure: an ordered dict per user, keyed by song
id, in the order starred. <code>starSong</code> checks the song exists and the
key is absent, <code>unstarSong</code> pops the key, and
<code>lastStarred</code> reads the newest <code>n</code> from the end. A
second star after an unstar is a fresh insert, so it lands at the newest end
with no special case.</p>
<p>Keep stars apart from plays. A star should not create a play, and starring
a song nobody has played is allowed.</p>

<h3>Common traps</h3>
<ul>
  <li>Counting plays instead of distinct users.</li>
  <li>Dropping songs with 0 listeners from the analytics.</li>
  <li>An error message that differs by a character: the capital ID and the final period are part of it.</li>
  <li>Recent songs with duplicates, or in order of first play instead of last.</li>
  <li>Recording the play before checking the song exists.</li>
  <li>Keying history by name, which merges two songs that share one.</li>
</ul>

<h3>Follow-ups interviewers push</h3>
<ul>
  <li><strong>Top k songs only.</strong> A heap of size k gives O(S log k) instead of a full sort. For a live leaderboard, keep songs in buckets by count: a play moves one song up one bucket.</li>
  <li><strong>Memory.</strong> If only the last 3 songs are ever asked for, cap each history at 3 and evict the oldest.</li>
  <li><strong>Remove a song.</strong> Delete it from the catalogue and lazily skip it when reading histories, or keep a back reference from the song to the users who hold it.</li>
  <li><strong>Many servers.</strong> Plays arrive as events, and unique listeners per song become a distributed count distinct. HyperLogLog is the usual answer when an estimate is good enough.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./rippling-music-analytics.tests.json').then((module) => module.default as TestCase[]),
}
