import type { Problem, TestCase } from '../types'
import referencePython from './token-session.reference.py?raw'
import runnerPython from './token-session.runner.py?raw'
import starterPython from './token-session.starter.py?raw'

const description = `
<h3>Objective</h3>
<p>Implement an HTTP session that sends every request with an access token and
gets a new token when the current one expires or is rejected.</p>

<p>You are given an API client by the test harness. You must use this client as-is:</p>

<pre><code>client.post(path)        # returns (status, body)
client.get(path, token)  # returns (status, body)
client.now()             # returns the current simulated time in seconds</code></pre>

<p>HTTP failures are returned through <code>status</code>; the client does not
raise exceptions for HTTP errors.</p>

<p>Implement the following classes:</p>

<pre><code>class TokenStore:
    def current(self, now) -&gt; str | None
    def save(self, token, expires_in, now) -&gt; None
    def clear(self) -&gt; None


class Session:
    def __init__(self, client)
    def get(self, path) -&gt; dict | None</code></pre>

<h3>API</h3>
<p>Get a new token:</p>
<pre><code>POST /token</code></pre>
<p>Response:</p>
<pre><code>{"token": str, "expires_in": int}</code></pre>
<p>Any status other than <code>200</code> means no token was issued.</p>

<p>Call the API:</p>
<pre><code>client.get(path, token)</code></pre>
<p>Returns the response body as a dict. Status <code>401</code> means the server
rejected the token.</p>

<h3>Token lifetime</h3>
<p>A token received at time <code>t</code> with <code>expires_in = n</code> is
valid while <code>now &lt; t + n</code>. When <code>now &gt;= t + n</code> it has
expired.</p>
<p>Simulated time only moves between calls to <code>Session.get</code>.</p>

<h3>TokenStore</h3>
<ul>
  <li><code>current(now)</code> returns the saved token if it is still valid at <code>now</code>, otherwise <code>None</code>.</li>
  <li><code>save(token, expires_in, now)</code> replaces the saved token.</li>
  <li><code>clear()</code> forgets the saved token.</li>
</ul>
<p><code>Session</code> keeps its token in a <code>TokenStore</code>.</p>

<h3>Session.get(path)</h3>
<p>Send <code>GET path</code> with a valid token and return the body.</p>
<p>Requirements:</p>
<ul>
  <li>If the saved token is still valid, use it. Do not request a new one.</li>
  <li>Otherwise call <code>POST /token</code> first and save the new token.</li>
  <li>If <code>POST /token</code> fails, return <code>None</code> without sending the GET request.</li>
  <li><code>200</code>: return the body.</li>
  <li><code>401</code>: clear the saved token, get a new token, and send the same GET request once more.</li>
  <li>If that second request also returns <code>401</code>, clear the token and return <code>None</code>.</li>
  <li>One call to <code>get</code> sends at most 2 GET requests.</li>
  <li>Any other status: return <code>None</code>. Do not retry, and keep the saved token.</li>
</ul>

<h3>Important</h3>
<p>The tests verify:</p>
<ol>
  <li>The returned data</li>
  <li>Every request sent, in order, with the token it carried</li>
</ol>
<p>Requesting a token while the saved one is still valid returns the right data
but fails the test, because the list of requests is wrong.</p>
<p>The test client provides only a fixed number of scripted responses. Making an
unexpected extra request raises an error.</p>

<h3>Example</h3>
<p>Every token below has <code>expires_in = 60</code>.</p>
<pre><code>session = Session(client)

session.get("/me")   # time 0: POST /token returns t1, then GET /me with t1
# {"id": "u1"}

session.get("/me")   # time 30: t1 is still valid, GET /me with t1
# {"id": "u1"}

session.get("/me")   # time 60: t1 has expired, POST /token returns t2, GET /me with t2
# {"id": "u1"}</code></pre>
`

export const tokenSession: Problem = {
  slug: 'token-session',
  title: 'Expiring Token Session',
  difficulty: 'Easy',
  budgetMinutes: 25,
  category: 'integration',
  group: 'integration',
  topics: ['Authentication', 'Retry', 'Caching'],
  oopFocus: [
    'Keeping the expiry rule in one small class',
    'One code path for "get me a usable token"',
    'Bounding a retry so a broken server cannot loop you',
  ],
  summary: 'Attach a token to every request, renew it on expiry or on a 401, and never renew it early.',
  description,
  levels: [],
  hints: [
    'Write TokenStore first. It needs two fields: the token and the time it expires.',
    'Put "return a valid token, fetching one if needed" in one private helper. Both the first request and the 401 retry use it.',
    'A loop that runs at most twice is easier to get right than a nested if for the 401 retry.',
    'Check the boundary: at exactly t + expires_in the token has expired.',
  ],
  editorial: `
<p>Two jobs, two classes. <code>TokenStore</code> answers one question, is
there a usable token at this time. <code>Session</code> sends requests and
decides what a status means.</p>

<h3>One helper for the token</h3>
<p>Both the first request and the retry after a 401 need the same thing: the
saved token if it is valid, otherwise a new one. The reference puts that in
<code>_token()</code>, which returns a token or <code>None</code>. Clearing the
store before calling it again is all the 401 path has to do.</p>

<h3>Bounding the retry</h3>
<p>The retry is a loop of at most two passes. A server that rejects every
token would otherwise send the session into an endless loop, and the judge
catches that as an unscripted request.</p>

<h3>Why other statuses keep the token</h3>
<p>A <code>404</code> or <code>500</code> says nothing about the token. Clearing
it would cost an extra <code>POST /token</code> on the next call, which shows
up in the request list.</p>
`,
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  loadTests: () =>
    import('./token-session.tests.json').then((module) => module.default as TestCase[]),
}
