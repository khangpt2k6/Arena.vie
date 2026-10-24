import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './adobe-auth-manager.leetcode.json'
import referenceJavaScript from './adobe-auth-manager.reference.js?raw'
import referencePython from './adobe-auth-manager.reference.py?raw'
import starterJavaScript from './adobe-auth-manager.starter.js?raw'
import starterPython from './adobe-auth-manager.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>An authentication service hands out session tokens that expire a fixed
time after they are made or renewed. Build <code>AuthenticationManager</code>
(LeetCode 1797), then let each token carry its own lifetime and make the
count fast at scale. Each level adds to the same class.</p>
<p>Each case is two lines: the operations, then their arguments. The judge
builds the object with the first one and calls the rest in order. The answer
is what each call returned, with <code>null</code> for the constructor and for
a method that returns nothing.</p>
`

const source = `
<p>Design Authentication Manager is the most frequent Adobe question on
LeetCode's company tag right now. In the
<a href="https://github.com/liquidslr/leetcode-company-wise-problems/tree/main/Adobe" target="_blank" rel="noreferrer">liquidslr scrape of LeetCode's company lists</a>,
updated on 20 October 2026, it shares the top of Adobe's 30 day list with
Find Peak Element, and it is near the top of the 3 month and 6 month lists
as well. Those lists count every Adobe interview reported to LeetCode, full
time ones included, and say nothing about the round or the level. No intern
report we found names it, so treat it as a likely Adobe coding question, not
a confirmed intern one.</p>
<p>Level 1 is the LeetCode 1797 task, in this version's own words and with
its own examples. Level 2 is not from a report. It adds
a per token lifetime and a call count where scanning every token on each
count is too slow, which is where the usual interview follow-up goes: what
does <code>countUnexpiredTokens</code> cost, and can it be better than
O(n)?</p>
`

export const adobeAuthManager: Problem = {
  slug: 'adobe-auth-manager',
  title: 'Design Authentication Manager',
  difficulty: 'Medium',
  budgetMinutes: 35,
  companies: ['adobe'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Design', 'Hash map', 'Heap'],
  oopFocus: [
    'Expire before you act: every call first drops what died at or before now',
    'Keep a map of live tokens so renew and count read only live state',
    'Use a min heap of deadlines with lazy deletion once lifetimes differ',
  ],
  summary:
    'Session tokens that expire a fixed time after they are made or renewed (LeetCode 1797), then tokens with their own lifetimes and a count that stays fast with tens of thousands of calls.',
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 15,
      title: 'Tokens with one lifetime',
      goal: 'A map from token to expiry, expired before every call',
      description: 'The LeetCode 1797 class.',
      statement: `
<p>Every login opens a session with its own token, and a token stays valid
for a fixed number of seconds. Activity on the session pushes that deadline
back. Write the class that keeps track:</p>
<ul>
  <li><code>AuthenticationManager(int timeToLive)</code>: every token lasts <code>timeToLive</code> seconds from the last time it was issued or refreshed.</li>
  <li><code>void generate(string tokenId, int currentTime)</code>: issue <code>tokenId</code> now. Its deadline is <code>currentTime + timeToLive</code>.</li>
  <li><code>void renew(string tokenId, int currentTime)</code>: if <code>tokenId</code> is still valid, move its deadline to <code>currentTime + timeToLive</code>. An unknown or dead token is left alone.</li>
  <li><code>int countUnexpiredTokens(int currentTime)</code>: how many tokens are valid right now.</li>
</ul>
<p>A deadline is exclusive. At the deadline itself the token is already
dead, before anything else that happens at that second, so a
<code>renew</code> exactly then is too late and the count leaves it out.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= timeToLive &lt;= 10<sup>8</sup></code></li>
  <li><code>1 &lt;= currentTime &lt;= 10<sup>8</sup></code>, and <code>currentTime</code> strictly increases from one call to the next.</li>
  <li><code>tokenId</code> is 1 to 6 lowercase letters or digits, and every <code>generate</code> uses a new one.</li>
  <li>At most 2000 calls in total.</li>
</ul>
`,
    },
    {
      level: 2,
      minutes: 20,
      title: 'Own lifetimes, at scale',
      goal: 'A heap of deadlines, stale entries skipped',
      description: 'Each token can carry its own lifetime, and counting must not scan every token.',
      statement: `
<p>Add one method and keep the others:</p>
<ul>
  <li><code>void generateWithTtl(string tokenId, int currentTime, int ttl)</code> makes a new token that lives <code>ttl</code> seconds: it expires at <code>currentTime + ttl</code>.</li>
</ul>
<p>A token keeps its own lifetime for good. Renewing it sets its expiry to
<code>currentTime</code> plus that lifetime: <code>ttl</code> if it was made
by <code>generateWithTtl</code>, <code>timeToLive</code> if it was made by
<code>generate</code>. The expiry rule from level 1 still holds.</p>
<p>Tokens no longer expire in the order they were made or renewed, so the
oldest token is not always the next to go.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= timeToLive, ttl &lt;= 10<sup>8</sup></code></li>
  <li><code>1 &lt;= currentTime &lt;= 10<sup>8</sup></code>, strictly increasing from one call to the next.</li>
  <li><code>tokenId</code> is 1 to 6 lowercase letters or digits, and every <code>generate</code> or <code>generateWithTtl</code> uses a new one.</li>
  <li>At most 3 * 10<sup>4</sup> calls in total.</li>
</ul>
<p><strong>Follow-up:</strong> counting by checking every token is O(n) per
call, and a hidden case makes 7,000 calls, half of them counts, with thousands of live tokens
under a time limit. Can each call cost O(log n) amortized?</p>
`,
    },
  ],
  hints: [
    'Level 1: a hash map from token to expiry time is enough for generate and renew. Before acting on any call, a token whose expiry is at or before currentTime is dead.',
    'The simplest count walks the map and counts the expiries greater than currentTime. It passes level 1 with 2000 calls.',
    'Level 2: you want to drop dead tokens as time passes instead of checking all of them on each count. Keep a min heap of (expiry, token). On every call, pop while the smallest expiry is at or before currentTime, and delete those tokens from the map.',
    'A renew changes a token\'s expiry, but you cannot update an entry inside a heap. Push a new entry instead. When the old entry comes out of the heap later, its time no longer matches the map, so skip it.',
    'Remember each token\'s own lifetime so that renew knows how far to push it.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>What happens at exactly the expiry time?</strong> The token is already gone. Expire first, then act.</li>
  <li><strong>Does time only move forward?</strong> Yes, strictly. That is what makes "drop everything that has died" safe: nothing comes back to life.</li>
  <li><strong>Can a renew bring an expired token back?</strong> No. It only extends live tokens.</li>
  <li><strong>Can a token id be reused?</strong> Not here. Ask, because reuse after expiry changes the bookkeeping slightly.</li>
</ul>

<h3>Level 1: a map and a check</h3>
<pre><code>class AuthenticationManager:
    def __init__(self, timeToLive):
        self.ttl, self.expiry = timeToLive, {}

    def generate(self, tokenId, currentTime):
        self.expiry[tokenId] = currentTime + self.ttl

    def renew(self, tokenId, currentTime):
        if self.expiry.get(tokenId, 0) &gt; currentTime:
            self.expiry[tokenId] = currentTime + self.ttl

    def countUnexpiredTokens(self, currentTime):
        return sum(1 for t in self.expiry.values() if t &gt; currentTime)</code></pre>
<p>generate and renew are O(1); count is O(n) for n tokens ever made. The
map keeps dead tokens forever, which is fine for 2000 calls. With one shared
lifetime, the expiry order is the order of the last generate or renew, so an
ordered map (a <code>LinkedHashMap</code>, an <code>OrderedDict</code>, or a
JavaScript <code>Map</code> with delete then set on renew) lets you pop dead
tokens from the front in amortized O(1). That is the nicer level 1.</p>

<h3>Level 2: a heap of deadlines</h3>
<p>Once lifetimes differ, the front of an ordered map is no longer the next
token to die. A min heap keyed on expiry is. Keep the map for the live
tokens and their lifetimes, and the heap for the deadlines:</p>
<pre><code>def _expire(self, now):
    while self.deadlines and self.deadlines[0][0] &lt;= now:
        when, token = heappop(self.deadlines)
        if self.expires_at.get(token) == when:   # skip stale entries
            del self.expires_at[token]
            del self.lifetime[token]</code></pre>
<p>Every public method calls <code>_expire(currentTime)</code> first. Then
count is just <code>len(self.expires_at)</code>, and renew pushes a fresh
entry without touching the old one. Because time strictly increases, a
renewed expiry is always later than the old one, so the stale entry can
never match the map again.</p>
<p>Every heap entry is pushed once and popped at most once, so each call is
O(log n) amortized, and the map only ever holds live tokens.</p>

<h3>Common traps</h3>
<ul>
  <li>Treating a token as alive at its expiry time: <code>expiry &gt;= currentTime</code> instead of <code>&gt;</code>.</li>
  <li>Renewing a token that has already expired.</li>
  <li>Renewing with the default lifetime instead of the token's own.</li>
  <li>Removing a token from the map but trusting every heap entry, so a renewed token is deleted by its old deadline.</li>
  <li>In JavaScript, using a plain object with <code>Object.keys(...).length</code> on every count, which is O(n) again.</li>
</ul>

<h3>Follow-ups the interviewer may reach for</h3>
<ul>
  <li><strong>Revoke a token.</strong> Delete it from the map; its heap entries go stale and are skipped.</li>
  <li><strong>Many servers.</strong> Tokens in a shared store with a native TTL (Redis <code>EXPIRE</code>), or signed tokens like JWTs that carry their own expiry so no server needs to remember them.</li>
  <li><strong>Count tokens alive at a past time.</strong> Then you need the history, not just live state: keep every (start, end) interval and answer with two sorted lists and binary search.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./adobe-auth-manager.tests.json').then((module) => module.default as TestCase[]),
}
