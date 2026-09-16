import type { Problem, TestCase } from '../types'
import referencePython from './paginated-directory.reference.py?raw'
import runnerPython from './paginated-directory.runner.py?raw'
import starterPython from './paginated-directory.starter.py?raw'

const description = `
<p>Design a reader for a user directory that lives behind an HTTP API you do
not control, then implement the two classes below.</p>

<p>The judge hands your <code>Directory</code> a client it wrote. You never
construct it and you cannot change it.</p>

<pre><code>client.get(path)      -&gt; (status, body). A failure is a status, not an exception.
client.sleep(seconds) -&gt; advances a clock. Nothing actually waits.</code></pre>

<h3>The API</h3>
<pre><code>GET /users?cursor=&lt;c&gt;  -&gt; {"users": [{"id": str, "name": str}, ...], "next": str | None}
GET /users/&lt;id&gt;        -&gt; {"id": str, "name": str, "team": str}</code></pre>

<p>The first page is <code>cursor=0</code>. <code>next</code> is the cursor for
the page after this one, or <code>None</code> when there are no more.</p>

<h3>What it does wrong</h3>
<ul>
  <li><code>429</code> with <code>{"retry_after": n}</code>. Wait exactly that
  long, through <code>client.sleep</code>, then try the same path again.</li>
  <li><code>5xx</code>. Retryable, with no wait.</li>
  <li>Give up after three attempts at one path and carry on with what you have.</li>
  <li>The same id appears on more than one page.</li>
  <li>A page body that is not an object at all.</li>
  <li>A <code>next</code> cursor pointing back at a page you have read.</li>
</ul>

<h3>The classes</h3>
<pre><code>class RetryPolicy:
    def should_retry(self, status, attempt) -&gt; bool
    def wait_for(self, status, body, attempt) -&gt; int

class Directory:
    def __init__(self, client, policy=None)
    def all_user_ids(self) -&gt; list[str]   # unique, first seen order
    def fetch_user(self, user_id) -&gt; dict # a second call must not reach the API</code></pre>

<p class="note">Three numbers are judged, not one: the ids you collected, how
many calls you made, and how long you slept. A solution that refetches a page
it already has returns the right ids and the wrong call count. Asking for a
path the script has run out of responses for raises, so an extra call fails
loudly rather than quietly.</p>
`

export const paginatedDirectory: Problem = {
  slug: 'paginated-directory',
  title: 'Paginated Directory',
  difficulty: 'Medium',
  budgetMinutes: 40,
  category: 'integration',
  group: 'integration',
  topics: ['Pagination', 'Retry', 'Idempotence'],
  oopFocus: [
    'Programming to a collaborator you were handed rather than one you built',
    'Putting a retry rule in its own class so the walk stays a walk',
    'Giving every failure one shape, so callers have one thing to handle',
  ],
  summary:
    'Read every user out of a paginated API that rate limits, repeats itself and sometimes returns nonsense.',
  description,
  levels: [],
  hints: [
    'Write the loop first, against a script with one page and no failures. Get that green before you think about retries.',
    'Every call has the same three outcomes: usable body, worth retrying, give up. One private helper that returns the body or None keeps that in one place.',
    'The call count is judged. What happens on the second call to fetch_user for the same id?',
    'A cursor can point at a page you have already read. What do you have to remember to notice that?',
    'A page body might not be a dict. Stopping the walk is a better answer than raising, because the ids you already have are still correct.',
  ],
  editorial: `
<p>Two classes, because there are two jobs. Walking the pages is a loop.
Deciding what a failure means is a rule. Fusing them gives you a loop with a
status code table wired through the middle of it.</p>

<h3>One failure shape</h3>
<p>The private <code>_get</code> returns the body or <code>None</code>, and it
is the only place that reads a status code. Both callers then have exactly one
failure to handle. The alternative, letting every caller see statuses, spreads
the retry rule across the class and makes the call count impossible to reason
about.</p>

<h3>Why the call count is judged</h3>
<p>Correct ids are the easy half. A solution that re-reads a page it already
holds, or refetches a record it has cached, gets every id right and still
behaves badly against a real service. That is the part of an integration round
that a diff over the answer alone cannot see, so the client counts its calls and
the count is compared.</p>

<h3>The virtual clock</h3>
<p><code>client.sleep</code> advances a number instead of waiting. That is what
lets a timing requirement live inside a judge that only diffs text: honouring
<code>retry_after</code> shows up as <code>slept 2</code> rather than as two
seconds nobody can measure reliably. Anything that really slept would make the
suite slow and flaky and would still not prove the wait was the right length.</p>

<h3>Stopping rather than raising</h3>
<p>A malformed page and an exhausted retry budget both end the walk and return
the ids collected so far. Raising would throw away correct work over one bad
page, and inventing a placeholder record would put data in the directory that
the API never sent.</p>
`,
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  loadTests: () =>
    import('./paginated-directory.tests.json').then((module) => module.default as TestCase[]),
}
