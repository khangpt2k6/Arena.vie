import type { Problem, TestCase } from '../types'
import referencePython from './mini-twitter.reference.py?raw'
import runnerPython from './mini-twitter.runner.py?raw'
import starterPython from './mini-twitter.starter.py?raw'

const description = `
<h3>The idea</h3>
<p>A tiny Twitter. Users post short messages called tweets, and they follow
other users. When you open the app you see your <strong>feed</strong>: the
newest tweets from you and from everyone you follow, mixed together, newest
first.</p>

<p>This problem has two parts, like the real interview. Part 1 is the basic
feed. Part 2 is the follow-up the interviewer asks next, and it opens once
Part 1 passes.</p>

<pre><code>class Twitter:
    def __init__(self)
    def post(self, user, tweet_id) -&gt; None
    def feed(self, user) -&gt; list[int]
    def follow(self, follower, followee) -&gt; None
    def unfollow(self, follower, followee) -&gt; None</code></pre>

<h3>Users and tweets</h3>
<ul>
  <li>Users and tweets are ints. Every tweet id is unique.</li>
  <li>There is no sign up. A user exists as soon as any method names them.</li>
  <li>Following is one way. <code>follow(1, 2)</code> puts user 2's tweets in user 1's feed, not the other way round.</li>
  <li>A user always sees their own tweets. They never need to follow themselves.</li>
</ul>

<h3>What "newest" means</h3>
<ul>
  <li>Tweets are ordered by when they were posted, across all users. The tweet posted last is the newest.</li>
  <li>The tweet id says nothing about time. Tweet <code>3</code> posted after tweet <code>100</code> is the newer one.</li>
</ul>

<h3>Rules for every part</h3>
<ul>
  <li>User ids and tweet ids are ints, 0 or more.</li>
  <li>A feed holds at most 10 tweets.</li>
  <li>A feed uses who the reader follows at the moment it is read.</li>
  <li>A feed only needs a few tweets from each user it reads from. Sorting every tweet ever posted on each read is too slow.</li>
  <li>The tests check every list returned, including its order.</li>
</ul>
`

export const miniTwitter: Problem = {
  slug: 'mini-twitter',
  title: 'Mini Twitter',
  difficulty: 'Medium',
  budgetMinutes: 40,
  category: 'classic',
  group: 'modelling',
  topics: ['Heap', 'Hash map', 'K-way merge', 'Binary search', 'Modelling'],
  oopFocus: [
    'Store data in the shape the reads need',
    'Keep the follow graph and the tweets apart',
    'Make repeated and pointless calls harmless',
  ],
  summary:
    'Build a follow graph and a feed that merges the newest few tweets from each user, then page further back with a cursor.',
  description,
  levels: [
    {
      level: 1,
      minutes: 25,
      title: 'Post, follow and read',
      goal: 'post, feed, follow and unfollow',
      description: 'Post tweets, follow users, and read the 10 newest tweets in a feed.',
      statement: `
<h3>Part 1: post, follow and read</h3>
<p>Build the four methods.</p>

<h3>Twitter()</h3>
<p>Start with no users, no tweets and no follows.</p>

<h3>post(user, tweet_id)</h3>
<p><code>user</code> posts the tweet <code>tweet_id</code>. It becomes the
newest tweet in the system. Return nothing.</p>

<h3>feed(user)</h3>
<p>Return the ids of the 10 newest tweets posted by <code>user</code> or by
anyone <code>user</code> follows right now, newest first.</p>
<ul>
  <li>Fewer than 10 such tweets: return them all, newest first.</li>
  <li>None at all: return <code>[]</code>.</li>
  <li>After a follow, the followee's older tweets show up too. After an unfollow, none of that user's tweets show up, old or new.</li>
  <li>Each tweet shows up at most once.</li>
  <li>Reading a feed changes nothing.</li>
</ul>

<h3>follow(follower, followee)</h3>
<p><code>follower</code> starts following <code>followee</code>.</p>
<ul>
  <li>Following yourself changes nothing.</li>
  <li>Following someone you already follow changes nothing. One <code>unfollow</code> still ends it.</li>
</ul>

<h3>unfollow(follower, followee)</h3>
<p><code>follower</code> stops following <code>followee</code>.</p>
<ul>
  <li>Unfollowing someone you do not follow changes nothing. It does not raise.</li>
  <li>Unfollowing yourself changes nothing. You still see your own tweets.</li>
</ul>

<h3>Example</h3>
<pre><code>twitter = Twitter()
twitter.post(1, 5)
twitter.feed(1)          # [5]
twitter.follow(1, 2)
twitter.post(2, 6)
twitter.feed(1)          # [6, 5]
twitter.unfollow(1, 2)
twitter.feed(1)          # [5]</code></pre>
`,
    },
    {
      level: 2,
      minutes: 15,
      title: 'The next page',
      goal: 'Read further back with a cursor',
      description: 'The follow-up: one more method that reads further back.',
      statement: `
<h3>Part 2: the next page</h3>
<p>The interviewer's follow-up: "A feed only shows 10 tweets. When the user
scrolls down, the app asks for the next 10. Add that."</p>
<p>Add one method:</p>

<pre><code>def feed_before(self, user, tweet_id) -&gt; list[int]</code></pre>

<h3>What changes</h3>
<p>The app passes the last tweet the user can already see, called the
<strong>cursor</strong>. <code>feed_before</code> returns the next page: the
same feed, but only tweets posted before the cursor.</p>
<ul>
  <li>Return the ids of the 10 newest tweets posted by <code>user</code> or by anyone <code>user</code> follows right now, posted <strong>before</strong> tweet <code>tweet_id</code>, newest first.</li>
  <li>The cursor tweet itself is never in the page.</li>
  <li>Fewer than 10 such tweets: return them all. None: return <code>[]</code>.</li>
  <li><code>tweet_id</code> is always a tweet that has been posted. It does not have to be in the reader's feed. Only the time it was posted matters, so the cursor still works after the reader unfollows its author.</li>
  <li>Tweets posted after the cursor never show up, so a new post does not shift the next page.</li>
  <li>Reading a page changes nothing. <code>feed</code> works as before.</li>
</ul>

<h3>Why this is harder</h3>
<p>The Part 1 merge always starts each user at their newest tweet. A page has
to start each user somewhere in the middle of their list, just before the
cursor's time. Walking down from the newest tweet until you pass the cursor
works, but each page then costs more than the one before it. Each user's list is
already sorted by time, so a binary search can find the starting point. Paging
by number ("skip the first 20") does not work either: every new post pushes the
old tweets down by one.</p>

<h3>Example</h3>
<pre><code>twitter = Twitter()
twitter.follow(1, 2)
for tweet_id in range(1, 13):    # user 2 posts tweets 1 to 12, in that order
    twitter.post(2, tweet_id)
twitter.feed(1)                  # [12, 11, 10, 9, 8, 7, 6, 5, 4, 3]
twitter.feed_before(1, 3)        # [2, 1], the next page
twitter.post(2, 13)
twitter.feed_before(1, 3)        # [2, 1], the new post does not shift it
twitter.feed_before(1, 1)        # [], nothing is older</code></pre>
`,
    },
  ],
  hints: [
    'Part 1: give every post a number from one counter shared by all users. That number, not the tweet id, is what newest means.',
    "Keep each user's tweets in their own list, in post order. The newest one is always at the end.",
    'Store who each user follows as a set. Following twice and unfollowing a stranger then need no special code.',
    'A feed needs only 10 tweets. Start a heap with the newest tweet of each source, pop the newest, and push the next older tweet from the same source.',
    'Add the reader to the sources when you build the feed rather than storing them as their own followee. Then unfollowing yourself cannot hide your own tweets.',
    'Part 2: remember the post number of every tweet id in a dict. The cursor is that number, not a position in the feed.',
    "Part 2: each user's list is sorted by post number, so bisect finds the last tweet before the cursor. Start that user there, and the rest of the merge is the same as Part 1.",
  ],
  editorial: `
<h3>Part 1: store tweets per user, merge only what the feed returns</h3>
<p>The feed reads the newest tweets of a handful of users. So each user keeps
their own list, in post order, and every post takes a number from one counter
shared by everyone. The list for one user is already sorted by that number,
oldest first, so the newest tweet is the last element and the next older one is
the element before it.</p>
<p>The follow graph is a separate map from a user to the set of users they
follow. A set makes a second follow a no op and makes unfollowing a stranger a
no op, with no extra checks.</p>

<pre><code>heap = [newest tweet of each source]
while heap and fewer than 10 ids:
    pop the newest, keep its id
    push the next older tweet from that source</code></pre>
<p>This is a k way merge of sorted lists that stops after 10 results. Each heap
entry is <code>(-time, tweet_id, source, index)</code>. Negating the time turns
Python's min heap into a newest first heap, and the index says where in that
source's list the next older tweet sits. The heap never holds more than one
entry per source, and the tweets that do not make the feed are never looked
at.</p>
<p>The reader is a source, not a followee. The reference builds the sources as
the reader plus the followee set at read time, and never stores the reader in
their own followee set. So <code>follow(u, u)</code> and
<code>unfollow(u, u)</code> can both be ignored. A solution that stores users as
their own followee has to special case <code>unfollow(u, u)</code>, and when it
forgets, the user loses their own tweets.</p>
<p>Cost: <code>post</code>, <code>follow</code> and <code>unfollow</code> are
O(1). <code>feed</code> is O(F) to build the heap for F sources, then at most 10
pops and 10 pushes at O(log F) each.</p>
<p>The traps:</p>
<ul>
  <li>Ordering by tweet id instead of by post time.</li>
  <li>Sorting every tweet of every source on each feed call.</li>
  <li>Storing follows in a list, so a second follow shows every tweet twice.</li>
  <li>Letting <code>unfollow(u, u)</code> remove the user's own tweets.</li>
  <li>Raising when a user who follows nobody, or who does not exist yet, reads a feed or unfollows someone.</li>
</ul>

<h3>Part 2: a cursor is a time, not a position</h3>
<p>The next page is the same merge with a different starting point. Instead of
"start every source at its newest tweet", it is "start every source at its
newest tweet posted before the cursor". So the whole change is one dict and one
binary search.</p>

<pre><code>def feed(self, user):
    return self._merge(user, self._clock + 1)       # before "now"

def feed_before(self, user, tweet_id):
    return self._merge(user, self._posted_at[tweet_id])

# inside _merge, per source:
index = bisect_left(self._tweets.get(source, []), (cutoff,)) - 1
if index &gt;= 0:
    heap.append(self._entry(source, index))</code></pre>
<ul>
  <li><code>_posted_at</code> maps a tweet id to its post number. The cursor is that number, so it still works after the reader unfollows the cursor's author.</li>
  <li>Each list holds <code>(time, tweet_id)</code> pairs. The probe <code>(cutoff,)</code> is a one item tuple, which sorts before every pair that starts with <code>cutoff</code>. So <code>bisect_left</code> lands on the first tweet at or after the cutoff, and the one before it is where this source starts.</li>
  <li><code>feed</code> becomes the same merge with a cutoff after every tweet. Writing both on one helper means the two can never disagree.</li>
  <li>A page costs O(F log T + 10 log F) for F sources and T tweets per source. It does not get slower the deeper the user scrolls.</li>
</ul>
<p>What the follow-up breaks: an answer that pages by number, or that finds the
cursor's position inside the old feed list. A new post shifts every position by
one, and an unfollow removes tweets from the middle, so a position from a
moment ago no longer points at the same place. A post time never moves.</p>

<h3>What else they might ask</h3>
<ul>
  <li><strong>Delete a tweet.</strong> Remove it from the author's list, or keep a set of deleted ids and let the merge skip them while it still fills 10.</li>
  <li><strong>Millions of followers.</strong> Merging at read time is "fan out on read". The other choice, "fan out on write", pushes each new tweet into every follower's stored feed. Real systems mix the two, with reads for celebrities and writes for everyone else.</li>
  <li><strong>Show new tweets.</strong> The opposite cursor: tweets posted after the newest one the user has seen, for a "3 new tweets" button. It is the same binary search, aimed the other way.</li>
</ul>
`,
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  loadTests: () =>
    import('./mini-twitter.tests.json').then((module) => module.default as TestCase[]),
}
