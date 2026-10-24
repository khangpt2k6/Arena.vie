import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './persona-go-links.leetcode.json'
import referenceJavaScript from './persona-go-links.reference.js?raw'
import referencePython from './persona-go-links.reference.py?raw'
import starterJavaScript from './persona-go-links.starter.js?raw'
import starterPython from './persona-go-links.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>Build the logic of an internal go-link tool, the kind where typing
<code>go/ifd</code> in a browser lands you on a Notion page. It serves one
company of about 100 people, so everything lives in memory and nothing has to
scale. The namespace is global: there is one <code>ifd</code> for everyone.</p>
<p>The real round asks for a small web service. Here the routes are methods on
one class, <code>GoLinks</code>, so the rules can be judged. Each level adds
methods to the same class, and every earlier method keeps working.</p>
<p>Two rules hold at every level:</p>
<ul>
  <li><strong>Aliases ignore letter case.</strong> <code>IFD</code>, <code>Ifd</code> and <code>ifd</code> are the same link. Wherever an alias comes back from a method, it comes back in lowercase.</li>
  <li><strong>A URL must start with <code>http://</code> or <code>https://</code></strong>, exactly as written, lowercase. Anything else is refused.</li>
</ul>
`

const source = `
<p>A Software Engineer candidate wrote up a September 2026 Persona technical
screen on
<a href="https://prachub.com/interview-experiences/persona-software-engineer-interview-experience-ai-enabled-codesignal-screen-url-shortener-ran-out-of-time" target="_blank" rel="noreferrer">PracHub</a>
(published 10 October 2026). It was 60 minutes on CodeSignal with the built in
Claude terminal, and the candidate says the grading looked at how they scoped
the work, steered the assistant and checked its output, not at typing speed.
The task was an internal go-link tool, for example go.internal/ifd pointing at
a Notion page, scoped to about 100 users with a global namespace. Part 1 was
the create and visit API with in-memory storage. Part 2 added sign in with
sessions (only signed-in users may create links), ownership (everyone sees
every link, only the creator may delete one) and analytics: the most visited
links, the links of each user and the creator of each link. The candidate ran
out of time and was rejected. A
<a href="https://www.1point3acres.com/interview/thread/1192124" target="_blank" rel="noreferrer">1point3acres post</a>
from 6 October 2026 describes the same AI-enabled phone screen, with the same
URL shortener, authentication, ownership and analytics parts.</p>
<p>Both reports are for full time Software Engineer roles. No intern report
names this question yet, but it is the newest Persona screen on record. The
report's part 2 is split here into levels 2 and 3. Case-insensitive aliases,
the URL check, the session numbering, the admin path for level 1 links and
the tie rule in the ranking are not from the report; they are the details a
real implementation has to decide, so decide them out loud in the round.</p>
`

export const personaGoLinks: Problem = {
  slug: 'persona-go-links',
  title: 'Go Links',
  difficulty: 'Medium',
  budgetMinutes: 40,
  companies: ['persona'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Design', 'Hash map', 'Sorting'],
  oopFocus: [
    'Normalise the key once, at the door, so no method can forget to',
    'Keep one record per link and let every level read and write the same record',
    'Check permission before touching state, so a refused call changes nothing',
  ],
  summary:
    "Persona's AI-enabled screen: an internal go-link shortener with create, visit and remove, then sessions and ownership, then most-visited and links-per-user analytics.",
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 10,
      title: 'Create and visit',
      goal: 'A map from alias to URL, with the two rules applied every time',
      description: 'Store a link, follow it, delete it.',
      statement: `
<p>Implement the <code>GoLinks</code> class:</p>
<ul>
  <li><code>GoLinks()</code> starts with no links.</li>
  <li><code>create(alias, url)</code> stores a link from <code>alias</code> to <code>url</code> and returns <code>true</code>. It returns <code>false</code> and changes nothing when the alias is already taken (in any letter case) or when the URL does not start with <code>http://</code> or <code>https://</code>.</li>
  <li><code>visit(alias)</code> returns the URL of the link, or <code>""</code> when there is no such link. Every visit to an existing link counts as one visit; later levels report those counts.</li>
  <li><code>remove(alias)</code> deletes the link and returns <code>true</code>, or returns <code>false</code> when there is no such link.</li>
</ul>
<p>An alias that was removed is free again. Creating it again makes a new
link, which starts from zero visits.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>An alias is 1 to 30 characters: letters, digits and hyphens.</li>
  <li>A URL is 1 to 200 characters with no spaces.</li>
  <li>At most 5 * 10<sup>4</sup> calls in total.</li>
</ul>
<p><strong>Follow-up:</strong> a hidden case creates 3,000 links and then
makes 5,000 calls with a time limit. A list of links searched one by one on
every call does not finish. What gives O(1) average time per call?</p>
`,
    },
    {
      level: 2,
      minutes: 15,
      title: 'Sessions and ownership',
      goal: 'Resolve the session to a user first, then check the owner',
      description: 'Only signed-in users create links, and only the owner deletes one.',
      statement: `
<p>Unauthenticated users can no longer create links. Add sessions, and record
who owns each link:</p>
<ul>
  <li><code>signIn(user)</code> starts a session for <code>user</code> and returns its token. Tokens are <code>"s1"</code>, <code>"s2"</code>, <code>"s3"</code> and so on, numbered across every sign in of every user, starting at 1. A user may hold several sessions at once.</li>
  <li><code>signOut(session)</code> ends the session and returns <code>true</code>. It returns <code>false</code> for a token that was never issued or has already ended.</li>
  <li><code>createAs(session, alias, url)</code> works like <code>create</code>, and the new link is owned by the session's user. It returns <code>false</code> and changes nothing when the session is not active.</li>
  <li><code>removeAs(session, alias)</code> deletes the link and returns <code>true</code> only when the session is active, the link exists and the session's user owns it. Otherwise it returns <code>false</code> and changes nothing.</li>
  <li><code>ownerOf(alias)</code> returns the user who owns the link, <code>""</code> when the link has no owner, and <code>""</code> when there is no such link.</li>
</ul>
<p>Ownership belongs to the user, not to the session: any active session of
the owner may remove the link. Tokens are compared exactly, letter case
included.</p>
<p>Visiting needs no session; anyone can visit any link. The level 1
<code>create</code> and <code>remove</code> stay as the admin path, used by an
import script: <code>create</code> makes a link with no owner, and
<code>remove</code> deletes any link. <code>removeAs</code> never deletes a
link that has no owner.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>A user name is 1 to 20 lowercase letters.</li>
  <li>A session argument is any string of up to 10 characters, issued or not.</li>
  <li>At most 5 * 10<sup>4</sup> calls in total.</li>
</ul>
`,
    },
    {
      level: 3,
      minutes: 15,
      title: 'Analytics',
      goal: 'Rank the records you already keep, with a full tie rule',
      description: 'Most visited links, and the links each user owns.',
      statement: `
<p>Add the two reports the team asked for:</p>
<ul>
  <li><code>topLinks(k)</code> returns up to <code>k</code> aliases of links that exist now, most visits first. Links with the same number of visits come in ascending alias order. A link with zero visits still counts, so the answer is shorter than <code>k</code> only when fewer than <code>k</code> links exist.</li>
  <li><code>linksBy(user)</code> returns the aliases of the links <code>user</code> owns now, in ascending order, or an empty list.</li>
</ul>
<p>Aliases come back in lowercase. Only <code>visit</code> counts visits, and a
link removed and created again starts from zero.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>0 &lt;= k &lt;= 10<sup>4</sup></code></li>
  <li>At most 5 * 10<sup>4</sup> calls in total, of which at most 1,000 are reports.</li>
</ul>
<p><strong>Follow-up:</strong> the report scopes this to 100 users, so a
sort per call is fine. If <code>topLinks</code> were called on every page
load, what would you keep instead?</p>
`,
    },
  ],
  hints: [
    'Lowercase the alias at the top of every method and use the lowercased string as the key. Then case-insensitivity is one line, not a rule each method has to remember.',
    'Keep one record per link: its URL, its owner and its visit count. A dict (a Map in JavaScript) from alias to record answers create, visit and remove in O(1).',
    'A refused call changes nothing. Do every check first (taken alias, bad URL, no session, wrong owner) and only then write.',
    'Level 2: keep a second map from token to user. A counter for the numbering, bumped on every sign in, gives "s1", "s2" and so on. Signing out deletes the token.',
    'Level 2: removeAs compares the owner stored on the link with the user behind the session. A link made by create has owner "", which never equals a real user, so the admin case falls out for free.',
    'Level 3: sort the records by (minus visits, alias) and take the first k. In JavaScript, compare aliases with < and >, and remember sort() without a comparator compares numbers as strings.',
  ],
  editorial: `
<h3>Decide before you type</h3>
<ul>
  <li><strong>What is the key?</strong> The lowercased alias. Lowercase once, at the door of every method, and store it that way; then "aliases come back in lowercase" is already true.</li>
  <li><strong>What is a link?</strong> A small record: URL, owner, visit count. Level 1 does not need the owner yet, but every later level reads that same record. Picking a record now is what keeps level 3 from being a rewrite.</li>
  <li><strong>What does a refused call do?</strong> Nothing. Validate fully, then write.</li>
</ul>
<p>In the real AI-enabled round, this list is what you tell the assistant
before it writes anything. The report's candidate let the assistant scaffold a
full Java project with layers and tests, then ran out of time on part 2. A
single class like this one, plus a thin HTTP layer, is enough for 100 users.</p>

<h3>Level 1</h3>
<pre><code>def create(self, alias, url):
    return self._add(alias, url, "")

def _add(self, alias, url, owner):
    key = alias.lower()
    if key in self._links or not url.startswith(("http://", "https://")):
        return False
    self._links[key] = _Link(url, owner)
    return True

def visit(self, alias):
    link = self._links.get(alias.lower())
    if link is None:
        return ""
    link.visits += 1
    return link.url

def remove(self, alias):
    return self._links.pop(alias.lower(), None) is not None</code></pre>
<p>Each call is one hash lookup, O(1) on average. The perf case is there to
catch a list of pairs scanned on every call, which is O(n) per call and
O(n * calls) overall.</p>

<h3>Level 2</h3>
<pre><code>def signIn(self, user):
    self._issued += 1
    token = "s" + str(self._issued)
    self._sessions[token] = user
    return token

def createAs(self, session, alias, url):
    user = self._sessions.get(session)
    if user is None:
        return False
    return self._add(alias, url, user)

def removeAs(self, session, alias):
    user = self._sessions.get(session)
    link = self._links.get(alias.lower())
    if user is None or link is None or link.owner != user:
        return False
    del self._links[alias.lower()]
    return True</code></pre>
<p>Resolve the session to a user first, and from then on reason about users
only. That is why a second session of the same user can remove the link: the
check is on the user, and the token was just the way in. The shared
<code>_add</code> means the alias and URL rules cannot drift apart between the
admin path and the signed-in path.</p>
<p>A real service would issue random, unguessable tokens and keep them in a
cookie. The counter is here only so the tests can predict them. Say so.</p>

<h3>Level 3</h3>
<pre><code>def topLinks(self, k):
    ranked = sorted(self._links.items(), key=lambda item: (-item[1].visits, item[0]))
    return [alias for alias, _ in ranked[:k]]

def linksBy(self, user):
    return sorted(a for a, link in self._links.items() if link.owner == user)</code></pre>
<p>Both are O(n log n) per call for n links, which is nothing at 100 users.
The work is in the tie rule: visits descending, then alias ascending. Forget
the second key and two equal counts come back in insertion order, which a
test will catch.</p>

<h3>Complexity</h3>
<ul>
  <li><code>create</code>, <code>visit</code>, <code>remove</code>, <code>signIn</code>, <code>signOut</code>, <code>createAs</code>, <code>removeAs</code>, <code>ownerOf</code>: O(1) average time each.</li>
  <li><code>topLinks</code>: O(n log n) time. <code>linksBy</code>: O(n + m log m) for m owned links.</li>
  <li>O(n + s) space for n links and s active sessions.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Lowercasing in <code>create</code> but not in <code>visit</code> or <code>remove</code>, so <code>visit("IFD")</code> misses.</li>
  <li>Storing the alias as typed and returning <code>"IFD"</code> from <code>topLinks</code>.</li>
  <li>Checking the session but not the owner, or the owner but not whether the session is still active.</li>
  <li>Comparing the owner with the token instead of the user behind it.</li>
  <li>Keeping the old visit count when an alias is removed and created again.</li>
  <li>Writing first and validating after, so a refused <code>createAs</code> still overwrites a link.</li>
</ul>

<h3>Follow-ups</h3>
<ul>
  <li><strong>Make it a web service.</strong> <code>POST /links</code> for create, <code>GET /:alias</code> answering 302 with a <code>Location</code> header, <code>DELETE /links/:alias</code>, and 401 versus 403 for "not signed in" versus "not yours".</li>
  <li><strong>Reports on every page load.</strong> Keep a sorted structure keyed by (minus visits, alias) and move a link one place each time it is visited, or keep per-user sets of aliases so <code>linksBy</code> does not scan everything.</li>
  <li><strong>Edit a link.</strong> Same owner check as removal, and decide whether the visit count survives.</li>
  <li><strong>Persistence.</strong> One table of links with a unique index on the lowercased alias, and one of sessions with an expiry.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./persona-go-links.tests.json').then((module) => module.default as TestCase[]),
}
