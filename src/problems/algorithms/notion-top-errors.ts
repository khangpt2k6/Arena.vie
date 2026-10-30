import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './notion-top-errors.leetcode.json'
import referenceJavaScript from './notion-top-errors.reference.js?raw'
import referencePython from './notion-top-errors.reference.py?raw'
import starterJavaScript from './notion-top-errors.starter.js?raw'
import starterPython from './notion-top-errors.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>You are given the logs of a service that writes one record per request.
Each record is a JSON object with these fields:</p>
<ul>
  <li><code>"timestamp"</code>: an integer, in seconds.</li>
  <li><code>"status"</code>: an integer, the HTTP status of the response.</li>
  <li><code>"error"</code>: a string naming what went wrong. It may be missing or <code>null</code>.</li>
  <li>Other fields, such as <code>"path"</code>, which you ignore.</li>
</ul>
<ul>
  <li>A record is an <strong>error record</strong> if its status is <code>400</code> or more and its <code>"error"</code> is a non-empty string.</li>
  <li>A <strong>window</strong> <code>[startTime, endTime)</code> holds the records with <code>startTime &lt;= timestamp &lt; endTime</code>. The start is included and the end is not.</li>
  <li>The <strong>top <code>k</code> errors</strong> in a window is a list of <code>[error, count]</code> pairs, one per distinct error name among the error records in the window. Sort by count, highest first. Break ties by name in ascending character order. Keep only the first <code>k</code>. If there are fewer than <code>k</code> names, list them all.</li>
</ul>
<p>Implement the following methods in the provided <code>Solution</code>
class (top-level functions in JavaScript). Each level adds one method.</p>
`

const source = `
<p>PracHub lists
<a href="https://prachub.com/coding-questions/find-top-errors-in-time-window" target="_blank" rel="noreferrer">Find Top Errors in Time Window</a>
as a Notion Software Engineer onsite question, medium, published 1 June
2026. The statement there is locked. Its overview says the task is to parse
JSON logs, filter them to a time window with one end included and the other
excluded, count how often each error occurs, and sort with ties broken by
name. A community answer on the same page (18 June 2026) fills in the
shape: records carry a timestamp, a status and an error; a record counts
when the start is at or before its timestamp, the end is after it, the
status is at least 400 and the error is present; the result is the first
k by count, then by name.</p>
<p>Level 1 follows that outline, so its exact field names and rules are a
reconstruction. Levels 2 and 3 are not from a report: they are the
follow-ups a log question tends to get, a real log file with broken lines
and many windows over the same logs. This is a full time onsite question;
no intern report names it.</p>
`

export const notionTopErrors: Problem = {
  slug: 'notion-top-errors',
  title: 'Top Errors in a Time Window',
  difficulty: 'Medium',
  budgetMinutes: 30,
  companies: ['notion'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Parsing', 'Hash map', 'Sorting', 'Binary search'],
  oopFocus: [
    'Decide once what makes a record count, in one small function',
    'Sort by a key of (minus count, name) instead of writing a comparator by hand',
    'Treat every line of a real log as untrusted: parse, check types, skip',
  ],
  summary:
    'Parse JSON request logs and rank the most frequent errors in a time window, then survive a log file with broken lines, then answer many windows without rescanning.',
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 15,
      title: 'One window',
      goal: 'Parse, filter, count, rank',
      description: 'The top k errors in one time window of well formed logs.',
      statement: `
<p><code>logs</code> is a string holding a JSON array of records. Every
record has an integer <code>"timestamp"</code> and an integer
<code>"status"</code>.</p>
<p>Implement <code>topErrors(logs, startTime, endTime, k)</code>. Return the
top <code>k</code> errors in the window <code>[startTime, endTime)</code>.
In Python, <code>json.loads</code> parses the string. In JavaScript, use
<code>JSON.parse</code>.</p>
<ul>
  <li>Records are in no particular order.</li>
  <li>A record with a status below 400 never counts, even if it has an error string. A record with a status of 400 or more counts only if its error is a non-empty string.</li>
  <li>If there are no error records in the window, return an empty list.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>The array holds 0 to <code>10<sup>4</sup></code> records.</li>
  <li>Timestamps and window ends are integers with absolute value at most <code>10<sup>9</sup></code>, and <code>startTime &lt;= endTime</code>.</li>
  <li><code>1 &lt;= k &lt;= 100</code>. Error names are 1 to 30 characters.</li>
</ul>
`,
    },
    {
      level: 2,
      minutes: 15,
      title: 'A real log file',
      goal: 'Skip what does not parse or does not fit',
      description: 'The logs arrive as lines from a file, and some lines are broken.',
      statement: `
<p>The logs now come from a file. <code>lines</code> is a list of strings,
and each one should be a single JSON object. Some are not.</p>
<p>Implement <code>topErrorsFromLines(lines, startTime, endTime, k)</code>.
Return the top <code>k</code> errors in <code>[startTime, endTime)</code>
over the usable lines, the same way as level 1.</p>
<p>Skip a line, without failing, if:</p>
<ul>
  <li>It is not valid JSON: cut off, blank, text after the object, or single quotes.</li>
  <li>It is valid JSON but not an object, such as an array, a number or <code>null</code>.</li>
  <li>Its <code>"timestamp"</code> or <code>"status"</code> is missing or is not an integer. A string such as <code>"103"</code>, a decimal such as <code>500.5</code>, <code>null</code> and <code>true</code> are not integers.</li>
</ul>
<ul>
  <li>Spaces around an object are allowed.</li>
  <li>A usable line whose <code>"error"</code> is missing, <code>null</code>, empty or not a string is a record without an error. It is not skipped, but it does not count.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>0 to <code>10<sup>4</sup></code> lines, each at most 500 characters.</li>
  <li>The other level 1 constraints hold.</li>
</ul>
`,
    },
    {
      level: 3,
      minutes: 15,
      stretch: true,
      title: 'Many windows',
      goal: 'Prepare once, answer each window fast',
      description: 'A dashboard asks for the top errors in many windows over the same logs.',
      statement: `
<p>You now answer many windows over the same logs. <code>logs</code> is a
JSON array string as in level 1, and each entry of <code>queries</code> is
<code>[startTime, endTime, k]</code>.</p>
<p>Implement <code>topErrorsMany(logs, queries)</code>. Return one answer per
query, in order. Each answer is the same as level 1 would return for that
window.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>0 to <code>10<sup>4</sup></code> records and 0 to <code>10<sup>4</sup></code> queries.</li>
  <li>At most 50 distinct error names.</li>
  <li>Each query follows the level 1 constraints.</li>
</ul>
<p><strong>Follow-up:</strong> a hidden case has 1,500 records and 2,500
wide windows, with a 400 ms limit. With at most 50 names, can you answer each
query without looking at every record?</p>
`,
    },
  ],
  hints: [
    'Write one function that takes a record and returns its error name, or nothing if the record is not an error. Every level reuses it.',
    'Count with a dictionary from error name to count, then sort the pairs by the key (-count, name). In JavaScript, sort with b[1] - a[1] first and compare names with < and > second, not localeCompare.',
    'Take the first k of the sorted list. Slicing past the end is safe in both languages, so k larger than the number of names needs no special case.',
    'Level 2: wrap the parse in try/except ValueError in Python (json.JSONDecodeError is one) or try/catch in JavaScript, then check that the result is a dict or a plain object.',
    'In Python, True is an int: isinstance(True, int) is True. Check type(value) is int. In JavaScript, Number.isInteger(true) is already false.',
    'Level 3: group the error records by name and sort each name\'s timestamps. The count of a name in [start, end) is bisect_left(times, end) - bisect_left(times, start).',
    'With at most 50 names, each query is 50 pairs of binary searches and a sort of at most 50 pairs, no matter how many records fall in the window.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Which end of the window is included?</strong> The start. Say it back, then test a record exactly on each end.</li>
  <li><strong>What makes a record an error?</strong> Status 400 or more and an error string. Ask about the corners: a 302 that carries an error string, a 500 with no error field, an empty string.</li>
  <li><strong>How are ties broken?</strong> By name, ascending. Without a rule the output is not well defined, so an interviewer who leaves it out is waiting for you to ask.</li>
  <li><strong>What if k is larger than the number of names?</strong> Return them all.</li>
  <li><strong>Are the logs sorted by time?</strong> Not here. If they were, a binary search would find the window.</li>
</ul>

<h3>Level 1: parse, filter, count, rank</h3>
<pre><code>import json

def error_of(record):
    if record["status"] &lt; 400:
        return None
    error = record.get("error")
    return error if isinstance(error, str) and error else None

def topErrors(self, logs, startTime, endTime, k):
    counts = {}
    for record in json.loads(logs):
        error = error_of(record)
        if error and startTime &lt;= record["timestamp"] &lt; endTime:
            counts[error] = counts.get(error, 0) + 1
    ranked = sorted(counts.items(), key=lambda item: (-item[1], item[0]))
    return [[name, count] for name, count in ranked[:k]]</code></pre>
<p>O(n) to count and O(m log m) to sort m distinct names. A heap of size k
makes the ranking O(m log k), which only matters when there are many names
and k is small; say so, then sort.</p>

<h3>Level 2: trust nothing</h3>
<pre><code>def topErrorsFromLines(self, lines, startTime, endTime, k):
    records = []
    for line in lines:
        try:
            record = json.loads(line)
        except ValueError:
            continue
        if (isinstance(record, dict)
                and type(record.get("timestamp")) is int
                and type(record.get("status")) is int):
            records.append(record)
    ...  # then level 1 on records</code></pre>
<ul>
  <li><code>json.JSONDecodeError</code> is a subclass of <code>ValueError</code>, so catching either works. A bare <code>except:</code> also swallows bugs in your own code; catch the parse error only.</li>
  <li><code>type(x) is int</code> rather than <code>isinstance(x, int)</code>, because <code>True</code> is an <code>int</code> in Python and a status of <code>true</code> would slip through.</li>
  <li>In JavaScript, <code>JSON.parse("null")</code> returns <code>null</code> and <code>typeof null</code> is <code>"object"</code>, so check for <code>null</code> and for arrays before treating the value as a record.</li>
  <li>In production you would also count the skipped lines and log a sample of them, because a parser that silently drops half a file hides an outage.</li>
</ul>

<h3>Level 3: sorted timestamps per name</h3>
<pre><code>from bisect import bisect_left

def topErrorsMany(self, logs, queries):
    times = {}
    for record in json.loads(logs):
        error = error_of(record)
        if error:
            times.setdefault(error, []).append(record["timestamp"])
    for stamps in times.values():
        stamps.sort()
    answers = []
    for start, end, k in queries:
        counts = {}
        for name, stamps in times.items():
            c = bisect_left(stamps, end) - bisect_left(stamps, start)
            if c:
                counts[name] = c
        ranked = sorted(counts.items(), key=lambda item: (-item[1], item[0]))
        answers.append([[n, c] for n, c in ranked[:k]])
    return answers</code></pre>
<p>Preparing is O(n log n). Each query is O(m log n + m log m) for m names,
independent of how many records fall in the window. Both
<code>bisect_left</code> calls matter: the start is included and the end is
excluded, so both bounds count the timestamps strictly below them.</p>

<h3>Complexity</h3>
<ul>
  <li>Level 1 and 2: O(n + m log m) time, O(m) extra space.</li>
  <li>Level 3: O(n log n) to prepare, then O(m log n + m log m) per query.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li><code>timestamp &lt;= endTime</code>, which counts a record sitting on the end.</li>
  <li>Counting a record whose error is <code>null</code> under the name <code>None</code> or <code>"null"</code>.</li>
  <li>Sorting by count only, so equal counts come out in whatever order the dictionary had.</li>
  <li><code>localeCompare</code> in JavaScript, which puts <code>"a"</code> before <code>"C"</code>; the rule here is character codes.</li>
  <li>Level 2: letting one bad line raise and lose the whole answer.</li>
</ul>

<h3>Follow-ups the interviewer may reach for</h3>
<ul>
  <li><strong>A live stream.</strong> Top errors over the last five minutes as records arrive: a queue of records in the window and a count per name, popping from the front as time moves on.</li>
  <li><strong>Logs too big for one machine.</strong> Each machine counts its own records per name and window, and the counts are added up. Counts combine; a top k does not, since a name can be eleventh everywhere and first overall.</li>
  <li><strong>Group by path too.</strong> Count by the pair (path, error), and the rest stays the same.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./notion-top-errors.tests.json').then((module) => module.default as TestCase[]),
}
