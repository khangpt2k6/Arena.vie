import type { Problem, TestCase } from '../types'
import referencePython from './paginated-directory.reference.py?raw'
import runnerPython from './paginated-directory.runner.py?raw'
import starterPython from './paginated-directory.starter.py?raw'

const description = `
<h3>Objective</h3>
<p>Implement a directory reader for a paginated HTTP API.</p>

<p>You are given an API client by the test harness. You must use this client as-is:</p>

<pre><code>client.get(path)      # returns (status, body)
client.sleep(seconds) # advances simulated time</code></pre>

<p>HTTP failures are returned through <code>status</code>; <code>client.get()</code> does
not raise exceptions for HTTP errors.</p>

<p>Implement the following classes:</p>

<pre><code>class RetryPolicy:
    def should_retry(self, status, attempt) -&gt; bool
    def wait_for(self, status, body, attempt) -&gt; int


class Directory:
    def __init__(self, client, policy=None)
    def all_user_ids(self) -&gt; list[str]
    def fetch_user(self, user_id) -&gt; dict</code></pre>

<h3>API</h3>
<p>List users:</p>
<pre><code>GET /users?cursor=&lt;cursor&gt;</code></pre>
<p>Response:</p>
<pre><code>{
    "users": [
        {"id": str, "name": str},
        ...
    ],
    "next": str | None
}</code></pre>
<p>Pagination starts with <code>cursor=0</code>.</p>
<p><code>next</code> contains the cursor for the following page. A value of
<code>None</code> means there are no more pages.</p>

<p>Fetch one user:</p>
<pre><code>GET /users/&lt;id&gt;</code></pre>
<p>Response:</p>
<pre><code>{
    "id": str,
    "name": str,
    "team": str
}</code></pre>

<h3>Retry behavior</h3>
<p>Each request may be attempted at most <strong>3 times total</strong>, including
the initial request.</p>
<p>For a <code>429</code> response with body <code>{"retry_after": n}</code>, call
<code>client.sleep(n)</code> and retry the same path.</p>
<p>For any <code>5xx</code> response, retry immediately without sleeping.</p>
<p>Other status codes are not retryable.</p>
<p>If all 3 attempts fail, stop retrying that path and continue with whatever
data has already been collected.</p>
<p><code>RetryPolicy</code> should contain the retry and wait logic so that
<code>Directory</code> can focus on pagination and data retrieval.</p>

<h3>Directory.all_user_ids()</h3>
<p>Return all user IDs in <strong>first-seen order</strong>.</p>
<p>Requirements:</p>
<ul>
  <li>Start from <code>cursor=0</code>.</li>
  <li>Follow each valid <code>next</code> cursor until pagination ends.</li>
  <li>Remove duplicate user IDs while preserving their first occurrence.</li>
  <li>Do not request the same page more than once after it has been successfully processed.</li>
  <li>Stop if <code>next</code> points to a cursor that has already been visited.</li>
  <li>If a page response body is not a dictionary/object, stop processing that page safely.</li>
  <li>If a page cannot be fetched after 3 attempts, stop following that path and return the IDs collected so far.</li>
</ul>
<p>Example result: <code>["u1", "u2", "u3"]</code></p>

<h3>Directory.fetch_user(user_id)</h3>
<p>Fetch <code>GET /users/&lt;user_id&gt;</code> and return the user object.</p>
<p>Successful results must be cached by <code>user_id</code>. Calling
<code>directory.fetch_user("u2")</code> more than once must return the cached
result without making another API request.</p>
<p>The same retry rules apply to this request.</p>

<h3>Important</h3>
<p>The tests verify three things:</p>
<ol>
  <li>The returned data</li>
  <li>The number of API calls</li>
  <li>The total simulated sleep time</li>
</ol>
<p>Avoid unnecessary requests. For example, requesting a page again after it
has already been processed may return the correct IDs but still fail the test
because the API call count is wrong.</p>
<p>The test client provides only a fixed number of scripted responses. Making an
unexpected extra request may therefore raise an error.</p>

<h3>Example</h3>
<p>Given two pages, where one request is rate-limited once:</p>
<pre><code>directory = Directory(client)

directory.all_user_ids()
# ["u1", "u2"]

directory.fetch_user("u2")
# {"id": "u2", "name": "Bo", "team": "ops"}

directory.fetch_user("u2")
# {"id": "u2", "name": "Bo", "team": "ops"}</code></pre>
<p>The second <code>fetch_user("u2")</code> must use the cache and make no API call.</p>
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
