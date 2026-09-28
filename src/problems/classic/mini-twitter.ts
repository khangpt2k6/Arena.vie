import type { Problem, TestCase } from '../types'
import referencePython from './mini-twitter.reference.py?raw'
import runnerPython from './mini-twitter.runner.py?raw'
import starterPython from './mini-twitter.starter.py?raw'

const description = `
<h3>Objective</h3>
<p>Implement a small social feed. Users post tweets and follow other users. A user's feed shows the 10 most recent tweets posted by that user and by everyone they follow.</p>

<p>Implement the following class:</p>

<pre><code>class Twitter:
    def __init__(self)
    def post(self, user, tweet_id) -&gt; None
    def feed(self, user) -&gt; list[int]
    def follow(self, follower, followee) -&gt; None
    def unfollow(self, follower, followee) -&gt; None</code></pre>

<h3>Users and tweets</h3>
<ul>
  <li>Users and tweets are identified by ints.</li>
  <li>A user exists as soon as any method names them. There is no sign up step. A user who has never posted or followed anyone has an empty feed.</li>
  <li>Following is one way. <code>follow(1, 2)</code> puts user 2's tweets in user 1's feed. It does not put user 1's tweets in user 2's feed.</li>
  <li>A user always sees their own tweets in their feed. They never need to follow themselves.</li>
</ul>

<h3>Recency</h3>
<ul>
  <li>Tweets are ordered by when they were posted, across all users. The tweet posted last is the most recent.</li>
  <li>The tweet id says nothing about recency. A tweet with id <code>3</code> posted after a tweet with id <code>100</code> is the more recent of the two.</li>
</ul>

<h3>Twitter()</h3>
<p>Create an empty system with no users, no tweets and no follows.</p>

<h3>Twitter.post(user, tweet_id)</h3>
<p>Record that <code>user</code> posted the tweet <code>tweet_id</code>. It becomes the most recent tweet in the system.</p>

<h3>Twitter.feed(user)</h3>
<p>Return the ids of the 10 most recent tweets posted by <code>user</code> or by anyone <code>user</code> currently follows, newest first.</p>
<p>Requirements:</p>
<ul>
  <li>If there are fewer than 10 such tweets, return all of them, newest first.</li>
  <li>If there are none, return <code>[]</code>.</li>
  <li>The feed uses who <code>user</code> follows at the moment <code>feed</code> is called. After a follow, the followee's earlier tweets appear too. After an unfollow, none of that user's tweets appear, old or new.</li>
  <li>Each tweet appears at most once.</li>
  <li><code>feed</code> does not change any state.</li>
</ul>

<h3>Twitter.follow(follower, followee)</h3>
<p>Make <code>follower</code> follow <code>followee</code>.</p>
<p>Requirements:</p>
<ul>
  <li>If <code>follower</code> and <code>followee</code> are the same user, nothing changes.</li>
  <li>If <code>follower</code> already follows <code>followee</code>, nothing changes. A single <code>unfollow</code> still ends the follow.</li>
</ul>

<h3>Twitter.unfollow(follower, followee)</h3>
<p>Make <code>follower</code> stop following <code>followee</code>.</p>
<p>Requirements:</p>
<ul>
  <li>If <code>follower</code> does not follow <code>followee</code>, nothing changes. No error is raised.</li>
  <li>If <code>follower</code> and <code>followee</code> are the same user, nothing changes. The user still sees their own tweets.</li>
</ul>

<h3>Constraints</h3>
<ul>
  <li>User ids and tweet ids are ints, 0 or more.</li>
  <li>Every tweet id is unique.</li>
  <li><code>post</code>, <code>follow</code> and <code>unfollow</code> run in O(1) time.</li>
  <li><code>feed</code> runs in O(F + 10 log F) time, where F is the number of users the reader follows plus one. Its cost does not grow with the number of tweets posted.</li>
</ul>

<h3>Important</h3>
<p>The tests check the list returned by every <code>feed</code> call, including its order.</p>
<p>Sorting tweets by id gives the wrong order, because ids are not posted in increasing order. Keep a post counter shared by all users instead.</p>
<p>Collecting every tweet from every source and sorting them gives the right answer but costs O(T log T) for T tweets on every <code>feed</code> call.</p>

<h3>Example</h3>
<pre><code>twitter = Twitter()

twitter.post(1, 5)
twitter.feed(1)          # [5]
twitter.follow(1, 2)
twitter.post(2, 6)
twitter.feed(1)          # [6, 5]
twitter.unfollow(1, 2)
twitter.feed(1)          # [5]</code></pre>
`

export const miniTwitter: Problem = {
  slug: 'mini-twitter',
  title: 'Mini Twitter',
  difficulty: 'Medium',
  budgetMinutes: 40,
  category: 'classic',
  group: 'modelling',
  topics: ['Heap', 'Hash map', 'K-way merge', 'Modelling'],
  oopFocus: [
    'Store data in the shape the reads need',
    'Keep the follow graph and the tweets apart',
    'Make repeated and pointless calls harmless',
  ],
  summary:
    'Build a follow graph and a feed that merges the newest few tweets from each source instead of sorting every tweet.',
  description,
  levels: [],
  hints: [
    'Give every post a number from one counter shared by all users. That number, not the tweet id, is what most recent means.',
    "Keep each user's tweets in their own list, in post order. The newest one is always at the end.",
    'Store who each user follows as a set. Following twice and unfollowing a stranger then need no special code.',
    'A feed needs only 10 tweets. Start a heap with the newest tweet of each source, pop the newest, and push the next older tweet from the same source.',
    'Add the reader to the sources when you build the feed rather than storing them as their own followee. Then unfollowing yourself cannot hide your own tweets.',
  ],
  editorial: `
<h3>Store tweets per user</h3>
<p>The feed reads the newest tweets of a handful of users. So each user keeps their own list, in post order, and every post takes a number from one counter shared by everyone. The list for one user is already sorted by that number, oldest first, so the newest tweet is the last element and the next older one is the element before it.</p>
<p>The follow graph is a separate map from a user to the set of users they follow. A set makes a second follow a no op and makes unfollowing a stranger a no op, with no extra checks.</p>

<h3>Merge only what the feed returns</h3>
<pre><code>heap = [newest tweet of each source]
while heap and fewer than 10 ids:
    pop the newest, keep its id
    push the next older tweet from that source</code></pre>
<p>This is a k way merge of sorted lists that stops after 10 results. Each heap entry is <code>(-time, tweet_id, source, index)</code>. Negating the time turns Python's min heap into a newest first heap, and the index says where in that source's list the next older tweet sits. The heap never holds more than one entry per source, and the tweets that do not make the feed are never looked at.</p>

<h3>The reader is a source, not a followee</h3>
<p>The reference builds the sources as the reader plus the followee set at read time. The reader is never stored in their own followee set, so <code>follow(u, u)</code> and <code>unfollow(u, u)</code> can both be ignored. A solution that stores users as their own followee has to special case <code>unfollow(u, u)</code>, and when it forgets, the user loses their own tweets.</p>

<h3>Complexity</h3>
<ul>
  <li><code>post</code>, <code>follow</code> and <code>unfollow</code>: O(1).</li>
  <li><code>feed</code>: O(F) to build and heapify the first entries for F sources, then at most 10 pops and 10 pushes at O(log F) each.</li>
  <li>Memory: O(T + E) for T tweets and E follow edges. Each list could be capped at 10 tweets, since a feed never uses more than 10 from one source.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Ordering by tweet id instead of by post time.</li>
  <li>Sorting every tweet of every source on each feed call.</li>
  <li>Storing follows in a list, so a second follow shows every tweet twice.</li>
  <li>Letting <code>unfollow(u, u)</code> remove the user's own tweets from their feed.</li>
  <li>Raising when a user who follows nobody, or who does not exist yet, reads a feed or unfollows someone.</li>
</ul>
`,
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  loadTests: () =>
    import('./mini-twitter.tests.json').then((module) => module.default as TestCase[]),
}
