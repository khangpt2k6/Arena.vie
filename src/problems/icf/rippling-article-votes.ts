import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './rippling-article-votes.leetcode.json'
import referenceJavaScript from './rippling-article-votes.reference.js?raw'
import referencePython from './rippling-article-votes.reference.py?raw'
import starterJavaScript from './rippling-article-votes.starter.js?raw'
import starterPython from './rippling-article-votes.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>Build the vote tracker behind an internal news feed, <code>ArticleVotes</code>,
in three levels. Each level adds methods to the same class, so write level 1
in a way the next levels can build on.</p>

<p>Articles get ids <code>1, 2, 3, ...</code> in the order they are added.
Users are identified by a positive integer and never need to be registered:
a user exists once they are mentioned. Every article id passed to a method
belongs to an article that was already added.</p>

<p>Each case is two lines: the operations, then their arguments. The judge
builds the object with the first one and calls the rest in order. The answer
is what each call returned, with <code>null</code> for the constructor.</p>
`

const source = `
<p>A Rippling machine coding round, reported on LeetCode Discuss three times.
An October 2025 onsite loop (written up June 2026, rejected) asked for an
article voting system: add an article, upvote, downvote, and the last three
flips, where a flip is a user turning an upvote into a downvote or the other
way round. The follow-ups were to list every article by score (upvotes minus
downvotes) and to return a user's last vote. A senior engineer in Bangalore
(January 2026) and an SDE-2 L6 candidate (June 2026) got the same system, the
latter as the last k flipped articles with "a few additional methods".</p>
<p>The reports do not pin down whether flips are counted per user or across
everyone; here they are per user, with k as an argument. Reported for SDE-2
and senior loops, not confirmed for US interns.</p>
`

export const ripplingArticleVotes: Problem = {
  slug: 'rippling-article-votes',
  title: 'Article Vote Tracker',
  difficulty: 'Medium',
  budgetMinutes: 35,
  companies: ['rippling'],
  category: 'icf',
  group: 'simulation',
  topics: ['Design', 'Hash map', 'Sorting'],
  oopFocus: [
    "Give each user an object that owns their votes, their flips and their last vote",
    'Have a vote report how far it moved the score, so the article side stays one addition',
    'Record history at the moment it happens instead of reconstructing it later',
  ],
  summary:
    'Track upvotes and downvotes with one vote per user per article, then report the articles a user flipped most recently, then rank every article and read back a user\'s last vote.',
  source,
  description,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 10,
      title: 'Articles and votes',
      goal: 'One vote per user per article, and a running score',
      description: 'Add articles, take up and down votes, report scores.',
      statement: `
<p>Implement the <code>ArticleVotes</code> class:</p>
<ul>
  <li><code>ArticleVotes()</code> starts with no articles and no votes.</li>
  <li><code>int addArticle(string title)</code> adds an article with a score of 0 and returns its id. The first article gets 1, the next 2, and so on. Titles may repeat; every call makes a new article.</li>
  <li><code>int upvote(int userId, int articleId)</code> records that the user upvotes the article and returns the article's score after the call.</li>
  <li><code>int downvote(int userId, int articleId)</code> does the same for a downvote.</li>
  <li><code>int getScore(int articleId)</code> returns the article's score: the number of users whose vote on it is up, minus the number whose vote is down.</li>
</ul>
<p>A user has at most one vote on each article:</p>
<ul>
  <li>A first vote moves the score by 1.</li>
  <li>Casting the same vote again changes nothing.</li>
  <li>Switching from up to down, or from down to up, replaces the old vote, so the score moves by 2.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= title.length &lt;= 50</code></li>
  <li><code>1 &lt;= userId &lt;= 10<sup>6</sup></code></li>
  <li>Every <code>articleId</code> was returned by an earlier <code>addArticle</code>.</li>
  <li>At most <code>2 * 10<sup>3</sup></code> calls per case.</li>
</ul>
`,
    },
    {
      level: 2,
      minutes: 10,
      title: 'Flips',
      goal: 'Remember the order in which a user switched votes',
      description: "Report the articles a user most recently switched their vote on.",
      statement: `
<p>A <strong>flip</strong> is a vote that switches a user's existing vote on
an article: up to down, or down to up. A user's first vote on an article is
not a flip, and neither is a repeated vote that changes nothing.</p>
<ul>
  <li><code>List[int] getLastFlips(int userId, int k)</code> returns the article ids of the user's last <code>k</code> flips, most recent first.</li>
  <li>An article appears once per flip, so a user who flipped the same article twice sees it twice.</li>
  <li>When the user has fewer than <code>k</code> flips, return all of them. A user with none gets <code>[]</code>.</li>
  <li>Only the user's own flips count.</li>
</ul>
<p>The interview asks for <code>k = 3</code>, the last three flips.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= k &lt;= 10</code></li>
  <li>At most <code>2 * 10<sup>3</sup></code> calls per case.</li>
</ul>
`,
    },
    {
      level: 3,
      minutes: 15,
      title: 'Ranking and last vote',
      goal: 'Order every article by score, and remember each user\'s last vote',
      description: "Rank every article by score and return a user's last vote.",
      statement: `
<p>Add two methods:</p>
<ul>
  <li><code>List[int] getArticlesByScore()</code> returns the id of every article, highest score first. Articles with equal scores come in increasing id order. With no articles it returns <code>[]</code>.</li>
  <li><code>string getUserLastVote(int userId)</code> returns the user's most recent vote that changed something, written <code>"up &lt;articleId&gt;"</code> or <code>"down &lt;articleId&gt;"</code>, like <code>"up 3"</code>. A first vote and a flip both count. A repeated vote that changed nothing does not. A user who never voted gets <code>""</code>.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>At most 50 articles.</li>
  <li>At most <code>2 * 10<sup>3</sup></code> calls per case.</li>
</ul>
<p><strong>Follow-up:</strong> sorting on every call is fine at this size.
How would you serve the ranking if it were read far more often than votes
change, over millions of articles?</p>
`,
    },
  ],
  hints: [
    "Store each user's vote per article as +1 or -1, with no entry meaning no vote. Then a vote moves the score by new minus old, which is 1 for a first vote, 2 for a switch and 0 for a repeat.",
    'Keep the score per article as a running total. Recomputing it from every vote on each call works, but it is the slow version the interviewer asks you to improve.',
    'A flip is exactly the case where the old vote existed and differs from the new one. Append the article id to that user\'s list of flips at that moment.',
    'The last k flips are the end of that list, reversed. In Python, flips[-k:][::-1]; in JavaScript, flips.slice(-k).reverse().',
    'For the ranking, sort the ids with the key (-score, id). For the last vote, store a string on the user whenever a vote changes something, and only then.',
  ],
  editorial: `
<p>This round is graded on structure more than on algorithms. The reports
stress clean classes, the right data structure for each question, and code
that runs. Every method here is a few lines once the state is right, and the
state is the decision to make before typing.</p>

<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>What does voting twice do?</strong> Here the same vote again does nothing. Some products treat it as taking the vote back; ask.</li>
  <li><strong>Is a flip per user or global?</strong> The reports do not say. Per user is the version here; the global version is one shared list instead of one per user.</li>
  <li><strong>Is a first vote a flip?</strong> No. A flip needs an earlier opposite vote.</li>
  <li><strong>What is the score?</strong> Upvotes minus downvotes, among votes currently held.</li>
  <li><strong>How are ties ordered?</strong> Increasing id here. Say it out loud, because sorting on score alone leaves the order to the sort.</li>
</ul>

<h3>The state</h3>
<p>Two things: a score per article and, per user, a small object.</p>
<pre><code>class _Voter:
    def __init__(self):
        self._votes = {}   # article id -&gt; +1 or -1
        self._flips = []   # article ids, oldest flip first
        self._last = ''

    def cast(self, article_id, direction):
        before = self._votes.get(article_id, 0)
        if before == direction:
            return 0
        self._votes[article_id] = direction
        if before:
            self._flips.append(article_id)
        self._last = '%s %d' % ('up' if direction &gt; 0 else 'down', article_id)
        return direction - before</code></pre>
<p><code>cast</code> returns how far the score moved, and
<code>ArticleVotes</code> adds that to the article's running total. The one
expression <code>direction - before</code> covers every case: 1 or -1 for a
first vote, 2 or -2 for a switch, and the early return for a repeat. Writing
the three cases out by hand is where off-by-one scores come from.</p>

<h3>Level 2</h3>
<p>The flip is detected at the moment it happens, inside
<code>cast</code>, so the history is a list append. Reconstructing flips
later from a log of raw votes is possible, but it is more code and slower.
<code>getLastFlips</code> is <code>self._flips[-k:][::-1]</code>. With
<code>k</code> fixed at 3 a <code>deque(maxlen=3)</code> per user bounds the
memory; with <code>k</code> as an argument you have to keep more.</p>

<h3>Level 3</h3>
<pre><code>def getArticlesByScore(self):
    ids = range(1, len(self._scores) + 1)
    return sorted(ids, key=lambda i: (-self._scores[i - 1], i))</code></pre>
<p>The last vote is a field on the voter, written in <code>cast</code> after
the early return, so a repeat never overwrites it.</p>

<h3>Complexity</h3>
<ul>
  <li><code>addArticle</code>, <code>upvote</code>, <code>downvote</code>, <code>getScore</code>, <code>getUserLastVote</code>: O(1).</li>
  <li><code>getLastFlips</code>: O(k).</li>
  <li><code>getArticlesByScore</code>: O(n log n) for n articles.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li><strong>Counting a repeat as a flip</strong>, or a first vote as one.</li>
  <li><strong>Moving the score by 1 on a switch.</strong> The old vote has to come off as well.</li>
  <li><strong>Updating the last vote before the repeat check</strong>, so a vote that changed nothing becomes the last vote.</li>
  <li><strong>Oldest first.</strong> The flips list is appended in time order, so it has to be reversed on the way out.</li>
  <li><strong>Ties by insertion order or by accident.</strong> State the tie-break and put it in the sort key.</li>
</ul>

<h3>Follow-ups interviewers push</h3>
<ul>
  <li><strong>A ranking read all the time.</strong> Keep articles in a structure ordered by (score, id): a balanced tree or <code>SortedList</code>, removing and reinserting an article when its score changes. Each vote is O(log n) and the top k is O(k). Since a vote moves a score by at most 2, buckets keyed by score are another option.</li>
  <li><strong>Global last flips.</strong> One list for everyone, entries of (user, article).</li>
  <li><strong>Taking a vote back.</strong> A third state, 0, and a decision on whether removing a vote is a flip.</li>
  <li><strong>Concurrency.</strong> Two votes on one article from different threads race on the score. A lock per article, or an atomic add, since the score update is a single increment.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () => import('./rippling-article-votes.tests.json').then((module) => module.default as TestCase[]),
}
