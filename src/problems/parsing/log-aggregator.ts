import type { Problem, TestCase } from '../types'
import referencePython from './log-aggregator.reference.py?raw'
import runnerPython from './log-aggregator.runner.py?raw'
import starterPython from './log-aggregator.starter.py?raw'

const description = `
<h3>Objective</h3>
<p>Implement an aggregator that reads access log lines one at a time and reports error rates per service, the slowest paths, request counts per status class, and how many lines it had to reject.</p>
<p>A clean line looks like this:</p>
<pre><code>2026-09-01T10:00:03Z service=auth method=GET path=/login status=500 latency_ms=120</code></pre>
<p>Real logs are not clean. Fields come in any order, extra fields show up, some lines are blank, and some are broken.</p>

<p>Implement the following class:</p>

<pre><code>class LogAggregator:
    def __init__(self)
    def ingest(self, line) -&gt; bool
    def error_rate(self, service) -&gt; float | None
    def slowest_paths(self, k) -&gt; list[str]
    def status_counts(self) -&gt; dict[str, int]
    def rejected(self) -&gt; int</code></pre>

<h3>Reading a line</h3>
<ul>
  <li>A line is split into tokens on spaces and tabs. Any number of them can sit between two tokens, or at either end of the line.</li>
  <li>A token that contains <code>=</code> is a field. Its key is everything before the first <code>=</code> and its value is everything after it, so <code>path=/search?q=a</code> has the key <code>path</code> and the value <code>/search?q=a</code>.</li>
  <li>A token with no <code>=</code> is skipped. The timestamp at the start of a line is one of these.</li>
  <li>Four keys matter: <code>service</code>, <code>path</code>, <code>status</code> and <code>latency_ms</code>. Keys are case sensitive. A field with any other key (<code>method</code>, <code>region</code>, <code>Status</code>) is skipped, whatever its value.</li>
</ul>

<h3>Good, bad and blank lines</h3>
<ul>
  <li>A line is <strong>blank</strong> when it is empty or holds only spaces and tabs.</li>
  <li>A line is <strong>accepted</strong> when every one of these holds:
    <ul>
      <li>each of the four keys appears exactly once,</li>
      <li><code>service</code> and <code>path</code> are not empty,</li>
      <li><code>status</code> is exactly three digits with a value from 100 to 599,</li>
      <li><code>latency_ms</code> is one or more digits and nothing else. Leading zeros are fine: <code>007</code> is 7.</li>
    </ul>
  </li>
  <li>Every other line is <strong>rejected</strong>. A missing key, a key given twice, <code>status=5xx</code>, <code>status=600</code>, <code>latency_ms=-1</code> and <code>latency_ms=12.5</code> all reject the line.</li>
  <li>"Digits" means the characters <code>0</code> to <code>9</code>. A sign, a decimal point, a space or an underscore is not a digit.</li>
  <li>The status class of a line is the first digit of its status followed by <code>xx</code>. Status 404 is in class <code>"4xx"</code>.</li>
  <li>A line is an error when its status is 500 or more.</li>
</ul>

<h3>LogAggregator()</h3>
<p>Create an aggregator that has read no lines.</p>

<h3>LogAggregator.ingest(line)</h3>
<p>Read one line. Return <code>True</code> if it was accepted and <code>False</code> otherwise.</p>
<p>Requirements:</p>
<ul>
  <li>An accepted line counts toward every query below.</li>
  <li>A rejected line adds one to <code>rejected()</code> and changes nothing else.</li>
  <li>A blank line returns <code>False</code> and changes nothing. It is not a rejection.</li>
</ul>

<h3>LogAggregator.error_rate(service)</h3>
<p>Return the share of the accepted lines for <code>service</code> that are errors.</p>
<p>Requirements:</p>
<ul>
  <li>The result is the number of error lines for the service divided by the number of accepted lines for it, as a float. Do not round it.</li>
  <li>Return <code>None</code> when no accepted line has that service. A service that only appeared in rejected lines also returns <code>None</code>.</li>
  <li>Service names are compared exactly. <code>auth</code> and <code>Auth</code> are two services.</li>
</ul>

<h3>LogAggregator.slowest_paths(k)</h3>
<p>Return up to <code>k</code> paths, slowest first.</p>
<p>Requirements:</p>
<ul>
  <li>A path's speed is its average latency: the sum of <code>latency_ms</code> over its accepted lines divided by how many there are. Lines from every service count.</li>
  <li>A higher average comes first.</li>
  <li>Paths with equal averages come in ascending order of the path string, using Python's normal string comparison (so <code>"/Zebra"</code> comes before <code>"/apple"</code>).</li>
  <li>Return every path when there are fewer than <code>k</code>. Return <code>[]</code> when <code>k</code> is 0 or no line has been accepted.</li>
</ul>

<h3>LogAggregator.status_counts()</h3>
<p>Return a dict from status class to the number of accepted lines in that class.</p>
<p>Requirements:</p>
<ul>
  <li>A class appears only when at least one accepted line is in it. A class with no lines is left out, not given a 0.</li>
  <li>Return <code>{}</code> when no line has been accepted.</li>
</ul>

<h3>LogAggregator.rejected()</h3>
<p>Return how many lines have been rejected so far. Blank lines are not counted.</p>

<h3>Constraints</h3>
<ul>
  <li><code>line</code> is a string with no newline in it.</li>
  <li><code>k</code> is an integer, 0 or more.</li>
  <li>At most 10,000 lines are ingested.</li>
</ul>

<h3>Important</h3>
<p>The tests check the return value of every call. The runner prints <code>error_rate</code> with exactly 4 decimals, so <code>1 / 3</code> prints as <code>0.3333</code>, and <code>None</code> prints as <code>none</code>. It prints the dict from <code>status_counts</code> sorted by class.</p>
<p>Validate the whole line before you record any of it. A line that fails on its last field must leave every total exactly as it was.</p>
<p><code>int()</code> is more forgiving than this format: it accepts <code>"+5"</code>, <code>" 5"</code> and <code>"1_000"</code>. Check the characters yourself before you convert.</p>

<h3>Example</h3>
<pre><code>logs = LogAggregator()
logs.ingest('2026-09-01T10:00:00Z service=auth method=GET path=/login status=200 latency_ms=120')
# True
logs.ingest('2026-09-01T10:00:01Z status=500 latency_ms=300 path=/login service=auth method=POST')
# True (fields in another order)
logs.ingest('2026-09-01T10:00:02Z service=search path=/query status=404 latency_ms=80 region=us-east')
# True (region is skipped)
logs.ingest('')
# False (blank, not a rejection)
logs.ingest('2026-09-01T10:00:03Z service=auth path=/logout status=abc latency_ms=10')
# False (rejected: status is not three digits)

logs.error_rate('auth')     # 0.5
logs.error_rate('search')   # 0.0
logs.error_rate('billing')  # None
logs.slowest_paths(2)       # ['/login', '/query'] (averages 210 and 80)
logs.status_counts()        # {'2xx': 1, '4xx': 1, '5xx': 1}
logs.rejected()             # 1</code></pre>
`

export const logAggregator: Problem = {
  slug: 'log-aggregator',
  title: 'Log Aggregator',
  difficulty: 'Easy',
  budgetMinutes: 25,
  category: 'classic',
  group: 'parsing',
  topics: ['Parsing', 'Validation', 'Aggregation', 'Sorting'],
  oopFocus: [
    'Validate a whole record before recording any of it',
    'Keep running totals instead of the raw lines',
    'Write a ranking rule with an explicit tie-break',
  ],
  summary:
    'Read messy access log lines, skip blank ones, count the broken ones, and report error rates, the slowest paths and status classes from running totals.',
  description,
  levels: [],
  hints: [
    'Split the work in two: a function that turns one line into (service, path, status, latency) or None, and a class that only ever sees good records.',
    "token.partition('=') splits at the first equals sign and tells you whether there was one. A path value can contain '=' itself.",
    'Collect the four fields into a dict as you scan. Seeing a key that is already in the dict means the line gives it twice, which rejects it.',
    "Check the characters before calling int(). int() accepts '+5' and '1_000', which this format does not.",
    'For error_rate keep two numbers per service, errors and lines. For slowest_paths keep a latency total and a count per path. Sort with a key of (-average, path).',
  ],
  editorial: `
<p>Treat this as two jobs that should not know much about each other. Parsing turns a string into a record or says it is bad. Aggregation takes good records and keeps running totals. Mixing them is where the bugs come from: a loop that records <code>service</code> as soon as it sees it, and only then finds out <code>status</code> is <code>5xx</code>, has already changed a total for a line it should have rejected.</p>

<pre><code>def parse_fields(line):
    found = {}
    for token in line.split():
        key, sep, value = token.partition('=')
        if not sep or key not in FIELDS:
            continue                  # timestamps, method=, region=
        if key in found:
            return None               # a needed key given twice
        found[key] = value
    if len(found) &lt; len(FIELDS):
        return None                   # a needed key missing
    ...                               # then check each value</code></pre>

<p><code>str.split()</code> with no argument already handles tabs, runs of spaces and spaces at the ends. <code>partition</code> splits at the first <code>=</code> only, so a value like <code>/search?q=a=b</code> survives whole, and its middle result says whether there was an <code>=</code> at all.</p>

<p>The value checks are where the format is stricter than Python. <code>int()</code> accepts <code>"+5"</code>, <code>" 5"</code> and <code>"1_000"</code>, and <code>str.isdigit()</code> accepts characters like <code>"²"</code>. Checking that every character is in <code>"0123456789"</code> and then converting is the honest version of "digits only". Status also needs exactly three characters, which rules out <code>0500</code>, and a range check, which rules out <code>099</code> and <code>600</code>.</p>

<p>Blank lines need their own branch, before parsing. A blank line has no fields, so a parser would call it bad, and the count would be wrong by one per blank line.</p>

<p>Aggregation keeps only numbers: <code>[errors, lines]</code> per service, <code>[latency total, count]</code> per path, and a count per class. Every query is then a lookup or a sort over the distinct paths, never a pass over the lines. The ranking key is <code>(-average, path)</code>. The reference builds the average as a <code>Fraction</code> so equal averages compare equal exactly. A plain float average works too at these sizes, but it is worth knowing why the exact version cannot be wrong.</p>

<p>The traps the tests probe: counting a blank line as rejected, recording part of a bad line, ranking by total or by maximum instead of average, forgetting the tie-break, putting <code>"5xx": 0</code> into the counts for a class that never appeared, and treating <code>status=499</code> as an error.</p>
`,
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  loadTests: () =>
    import('./log-aggregator.tests.json').then((module) => module.default as TestCase[]),
}
