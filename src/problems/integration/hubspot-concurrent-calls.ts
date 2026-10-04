import type { Problem, TestCase } from '../types'
import referenceJavaScript from './hubspot-concurrent-calls.reference.js?raw'
import referencePython from './hubspot-concurrent-calls.reference.py?raw'
import runnerJavaScript from './hubspot-concurrent-calls.runner.js?raw'
import runnerPython from './hubspot-concurrent-calls.runner.py?raw'
import starterJavaScript from './hubspot-concurrent-calls.starter.js?raw'
import starterPython from './hubspot-concurrent-calls.starter.py?raw'

const description = `
<h3>Objective</h3>
<p>Many companies use HubSpot to make phone calls to prospects. HubSpot wants
to bill each customer on their peak calling load: the maximum number of calls
that customer had running at the same moment, for each day.</p>
<p>Fetch the call records, compute the peak for every customer and every UTC
date, and post the result. Solve it in Python or in JavaScript; the client and
the class have the same shape in both.</p>

<h3>The client</h3>
<p>You are given an API client by the test harness. You must use this client
as-is:</p>
<pre><code># Python
client.get(path)         # returns the parsed JSON body, a dict
client.post(path, body)  # sends body as JSON, returns (status, message)

// JavaScript
client.get(path)         // returns the parsed JSON body, an object
client.post(path, body)  // sends body as JSON, returns [status, message]</code></pre>
<p>The two endpoints are:</p>
<pre><code>GET  /candidateTest/v3/problem/dataset
POST /candidateTest/v3/problem/result</code></pre>
<p><code>post</code> returns <code>(200, "Correct")</code> when the answer is
right and <code>(400, "Incorrect answer")</code> otherwise. Any other path
raises an error. <code>body</code> must be made of dicts (plain objects in
JavaScript), lists, strings and integers, as it is serialised to JSON.</p>

<p>Implement the following class:</p>
<pre><code># Python
class ConcurrencyReport:
    def __init__(self, client)
    def submit(self) -&gt; int

// JavaScript
class ConcurrencyReport {
  constructor(client)
  submit()   // returns a number
}</code></pre>
<p><code>submit()</code> fetches the dataset, computes the answer, posts it,
and returns the status code of the POST.</p>

<h3>Dataset</h3>
<pre><code>{"callRecords": [
    {"customerId": 123,
     "callId": "2c269d25-deb9-42cf-927c-543112f7a76b",
     "startTimestamp": 1707314726000,
     "endTimestamp": 1707317769000},
    ...
]}</code></pre>
<ul>
  <li><code>customerId</code>: an integer. One customer has many sales reps, who can be on calls at the same time.</li>
  <li><code>callId</code>: a string, unique across the dataset.</li>
  <li><code>startTimestamp</code>, <code>endTimestamp</code>: UNIX time in milliseconds, with <code>endTimestamp &gt; startTimestamp</code>.</li>
</ul>
<p>The records come in no particular order.</p>

<h3>Result</h3>
<pre><code>{"results": [
    {"customerId": 123,
     "date": "2024-02-07",
     "maxConcurrentCalls": 3,
     "timestamp": 1707317100000,
     "callIds": ["ABC", "DEF", "GHI"]},
    ...
]}</code></pre>
<ul>
  <li><code>date</code>: the UTC date, as <code>YYYY-MM-DD</code>.</li>
  <li><code>maxConcurrentCalls</code>: the most calls this customer had running at the same moment at any time during that date.</li>
  <li><code>timestamp</code>: a UNIX millisecond timestamp at which <code>maxConcurrentCalls</code> is reached. If the peak is reached at several times, any of them is accepted.</li>
  <li><code>callIds</code>: the calls of this customer running at <code>timestamp</code>. Its length equals <code>maxConcurrentCalls</code>. Order does not matter.</li>
</ul>

<h3>Rules</h3>
<ul>
  <li>A call's start is inclusive and its end is exclusive. A call that ends at 123 and a call that starts at 123 never overlap.</li>
  <li><code>timestamp</code> must be at or after each listed call's <code>startTimestamp</code> and strictly before its <code>endTimestamp</code>.</li>
  <li><code>timestamp</code> must fall inside that UTC date: at or after 00:00:00.000 and before the next midnight.</li>
  <li>A call can span several UTC dates and can be arbitrarily long. It counts for every date it is running during, including the middle days of a long call. The peak of such a day can be exactly 00:00:00.000.</li>
  <li>There is no entry for a customer and date with no calls running during that date.</li>
  <li>There is one entry per (<code>customerId</code>, <code>date</code>). The order of <code>results</code> does not matter.</li>
</ul>

<h3>Important</h3>
<p>Since any valid <code>timestamp</code> is accepted, the judge does not compare
your body to a fixed answer. It checks every entry against the call records and
prints one line per customer and date: the maximum you posted, and whether your
<code>timestamp</code> and <code>callIds</code> hold up. It also prints:</p>
<ol>
  <li>The number of GET requests. Fetch the dataset exactly once.</li>
  <li>The number of POST requests. Post exactly once.</li>
  <li>The status the POST returned.</li>
</ol>
<p>A solution that fetches the dataset again for each customer can post the
right answer and still fail on the GET count.</p>

<h3>Example</h3>
<p>All times are UTC.</p>
<table>
  <thead><tr><th>call</th><th>customer</th><th>start</th><th>end</th></tr></thead>
  <tbody>
    <tr><td>ABC</td><td>123</td><td>2024-02-07 14:00</td><td>2024-02-07 15:00</td></tr>
    <tr><td>DEF</td><td>123</td><td>2024-02-07 14:30</td><td>2024-02-07 15:30</td></tr>
    <tr><td>GHI</td><td>123</td><td>2024-02-07 14:45</td><td>2024-02-07 15:15</td></tr>
    <tr><td>JKL</td><td>123</td><td>2024-02-07 15:00</td><td>2024-02-07 16:00</td></tr>
    <tr><td>MNO</td><td>456</td><td>2024-02-10 22:00</td><td>2024-02-11 01:00</td></tr>
    <tr><td>STU</td><td>456</td><td>2024-02-11 23:00</td><td>2024-02-12 00:00</td></tr>
    <tr><td>PQR</td><td>456</td><td>2024-02-13 09:00</td><td>2024-02-13 10:00</td></tr>
    <tr><td>VWX</td><td>789</td><td>2024-02-07 20:00</td><td>2024-02-09 02:00</td></tr>
    <tr><td>YZA</td><td>789</td><td>2024-02-08 00:00</td><td>2024-02-08 00:30</td></tr>
  </tbody>
</table>
<p>One valid answer:</p>
<pre><code>{"results": [
  {"customerId": 123, "date": "2024-02-07", "maxConcurrentCalls": 3, "timestamp": 1707317100000, "callIds": ["ABC", "DEF", "GHI"]},
  {"customerId": 456, "date": "2024-02-10", "maxConcurrentCalls": 1, "timestamp": 1707602400000, "callIds": ["MNO"]},
  {"customerId": 456, "date": "2024-02-11", "maxConcurrentCalls": 1, "timestamp": 1707609600000, "callIds": ["MNO"]},
  {"customerId": 456, "date": "2024-02-13", "maxConcurrentCalls": 1, "timestamp": 1707814800000, "callIds": ["PQR"]},
  {"customerId": 789, "date": "2024-02-07", "maxConcurrentCalls": 1, "timestamp": 1707336000000, "callIds": ["VWX"]},
  {"customerId": 789, "date": "2024-02-08", "maxConcurrentCalls": 2, "timestamp": 1707350400000, "callIds": ["VWX", "YZA"]},
  {"customerId": 789, "date": "2024-02-09", "maxConcurrentCalls": 1, "timestamp": 1707436800000, "callIds": ["VWX"]}
]}</code></pre>
<ul>
  <li>Customer 123 peaks at 3 from 14:45 until 15:15. At 15:00 ABC ends and JKL starts, so the count stays 3 and never reaches 4.</li>
  <li>Customer 456: MNO counts for the 10th and the 11th. STU ends exactly at midnight, so there is no entry for the 12th.</li>
  <li>Customer 789: VWX lasts 30 hours and runs all of the 8th. YZA starts at 00:00 that day, so the peak of 2 is at exactly 2024-02-08 00:00:00.000.</li>
</ul>
`

const source = `
<p>This is a faithful practice version of the HubSpot API assessment that
candidates were sent from about April 2024 to mid 2025. The prompt text and the
data shapes follow a copy a candidate saved
(github.com/tumuhairwe/max-concurrent-calls) and several LeetCode Discuss
reports. In the real assessment you sent the GET and the POST over HTTP. Here
the test harness hands you a client that plays both endpoints.</p>
`

export const hubspotConcurrentCalls: Problem = {
  slug: 'hubspot-concurrent-calls',
  title: 'Max Concurrent Calls per Day',
  difficulty: 'Medium',
  companies: ['hubspot'],
  budgetMinutes: 50,
  category: 'integration',
  group: 'integration',
  topics: ['HTTP API', 'Sweep line', 'Intervals', 'Time zones'],
  oopFocus: [
    'Turning a JSON payload into records before computing on it',
    'Giving each customer and day its own object that owns its sweep',
    'Talking to an API through the client you were handed, once per endpoint',
  ],
  summary:
    "HubSpot's API assessment: fetch call records, find each customer's peak concurrent calls per UTC day, and post the answer.",
  description,
  source,
  levels: [],
  hints: [
    'Get the plumbing right first: one GET, an empty results list, one POST. Then fill in the computation.',
    'Think of the answer one customer and one date at a time. Which calls count for that date, and what part of each?',
    'Cut every call at UTC midnight. A call from 22:00 to 01:00 is one piece on each date, and a call over two days has a piece on a middle date that covers all of it.',
    'Sweep: +1 at each start, -1 at each end, sorted by time. At the same instant, which has to come first so that touching calls do not overlap?',
    'Report the moment the live count first reaches its maximum. That moment is a piece start, so it is inside the date and before every live call ends.',
  ],
  editorial: `
<p>Group first, then sweep. The answer is keyed by customer and UTC date, so
the reference builds one <code>DayPeak</code> per key and lets each one own its
own pieces and its own sweep. <code>ConcurrencyReport</code> only fetches,
groups and posts.</p>

<h3>Clip every call to the date</h3>
<p>A call counts for every date it is running during. Cutting it at each
midnight it crosses turns the multi-day case into the single-day case: a piece
is the call clipped to <code>[midnight, next midnight)</code>. The dates a call
touches run from <code>start // DAY</code> to <code>(end - 1) // DAY</code>.
The <code>- 1</code> is the exclusive end: a call ending exactly at midnight is
not running on the next date, so it must not create an entry there.</p>
<p>Clipping also fixes the timestamp. On the middle day of a long call, the
piece starts at that day's midnight, so the peak can be exactly 00:00:00.000
and is still inside the date.</p>

<h3>The sweep</h3>
<p>Make a start event and an end event for every piece and sort them by time.
At the same instant, ends go first. With starts first, two calls that only
touch are counted as overlapping, and the maximum comes out one too high. This
is the bug that passes a small sample and fails a dataset with thousands of
calls, where exact touches are common.</p>
<p>Remember the first time the live count beats the best so far. That time is
a piece start, so the calls live then are exactly the pieces with
<code>start &lt;= t &lt; end</code>. Reporting the time of the last event, or of
an end event, breaks the rule that every listed call is still running.</p>

<h3>Cost</h3>
<p>With <code>n</code> calls each spanning at most <code>D</code> dates, there
are <code>n D</code> pieces, and the sorts cost <code>O(n D log(n D))</code>.
Checking every piece against every other piece is quadratic per customer and
day, and times out on the large case.</p>

<h3>Why the GET count is judged</h3>
<p>The dataset is fixed for the whole run. Fetching it again for each customer
gets the right answer and costs one request per customer against a real
service. The count is printed so that shows up as a failure.</p>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: { python: runnerPython, javascript: runnerJavaScript },
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./hubspot-concurrent-calls.tests.json').then((module) => module.default as TestCase[]),
}
