import type { Problem, TestCase } from '../types'
import referenceJavaScript from './hubspot-expression-api.reference.js?raw'
import referencePython from './hubspot-expression-api.reference.py?raw'
import runnerJavaScript from './hubspot-expression-api.runner.js?raw'
import runnerPython from './hubspot-expression-api.runner.py?raw'
import starterJavaScript from './hubspot-expression-api.starter.js?raw'
import starterPython from './hubspot-expression-api.starter.py?raw'

const description = `
<h3>Objective</h3>
<p>Fetch a set of expression trees as JSON from an endpoint, parse them into
node objects of your own design, and evaluate them in four parts that build on
each other. Each part is a method the judge calls. Solve it in Python or in
JavaScript; the client and the class have the same shape in both.</p>

<h3>The client</h3>
<p>You are given an API client by the test harness. You must use this client
as-is:</p>
<pre><code># Python
client.get(path)   # returns the parsed JSON body, a dict

// JavaScript
client.get(path)   // returns the parsed JSON body, an object (synchronous, no await)</code></pre>
<p>The dataset endpoint is:</p>
<pre><code>GET /candidateTest/v3/problem/dataset</code></pre>
<p>Any other path raises an error.</p>

<p>Implement the following class:</p>
<pre><code># Python
class ExpressionApi:
    def __init__(self, client)
    def part1(self) -&gt; dict
    def part2(self) -&gt; dict
    def part3(self) -&gt; dict
    def part4(self) -&gt; list

// JavaScript
class ExpressionApi {
  constructor(client)
  part1()   // returns an object, id to value
  part2()   // returns an object, id to value
  part3()   // returns an object, id to value
  part4()   // returns an array of ids
}</code></pre>
<p>Parse the JSON into node objects of your own design. The node classes are
yours to invent.</p>

<h3>Dataset</h3>
<pre><code>{"expressions": [{"id": "a1", "root": &lt;node&gt;}, ...],
 "variables": {"x": 3, "rate": -2, ...}}</code></pre>
<p>A node is one of:</p>
<table>
  <thead><tr><th>node</th><th>meaning</th></tr></thead>
  <tbody>
    <tr><td><code>{"type": "number", "value": 7}</code></td><td>an integer literal, can be negative</td></tr>
    <tr><td><code>{"type": "variable", "name": "x"}</code></td><td>the value of <code>x</code> in <code>variables</code> (part 2)</td></tr>
    <tr><td><code>{"type": "op", "op": "+", "args": [n1, n2]}</code></td><td><code>+ - * /</code>, always exactly 2 args</td></tr>
    <tr><td><code>{"type": "op", "op": "max", "args": [n1, ...]}</code></td><td><code>max min sum</code>, 1 or more args (part 3)</td></tr>
    <tr><td><code>{"type": "ref", "id": "e7"}</code></td><td>the value of the expression with id <code>e7</code> (part 3)</td></tr>
  </tbody>
</table>
<p>The expressions come in no particular order. An id starts with
<code>a</code>, <code>b</code> or <code>c</code>.</p>

<h3>Rules for every part</h3>
<ul>
  <li>Integer arithmetic only. <code>/</code> truncates toward zero: <code>-7 / 2 = -3</code> and <code>7 / -2 = -3</code>. Python's <code>//</code> floors and gives <code>-4</code>. JavaScript's <code>/</code> gives <code>-3.5</code>.</li>
  <li>Division by zero makes the value <code>None</code> (<code>null</code> in JavaScript).</li>
  <li>An unknown variable is <code>None</code>. A ref to an id that does not exist is <code>None</code>.</li>
  <li>Anything that depends on a <code>None</code> value is <code>None</code>. There is no short circuit: <code>max(None, 5)</code> is <code>None</code>.</li>
  <li>Every value, including intermediate ones, stays within plus or minus 10<sup>15</sup>.</li>
</ul>

<h3>Part 1</h3>
<p>Ids starting with <code>a</code> use only numbers and <code>+ - * /</code>.
<code>part1()</code> returns a dict mapping each <code>a</code> id to its value.</p>

<h3>Part 2</h3>
<p>Ids starting with <code>b</code> can also use variables.
<code>part2()</code> returns the same kind of dict for every <code>b</code> id.</p>

<h3>Core and stretch</h3>
<p class="note">Parts 1 and 2 are the core of the 60 minute round: about 30
minutes for the fetch, the node classes and part 1, then about 15 for part 2.
Parts 3 and 4 are stretch. Interviewers usually only talk them through, so code
them afterwards for extra practice, about 20 and 10 minutes more.</p>

<h3>Part 3 (stretch)</h3>
<p>Ids starting with <code>c</code> can also use <code>max</code>,
<code>min</code>, <code>sum</code> and refs. A ref can point to an expression in
any group. Refs can form cycles, including an expression that refers to itself.
Every expression on a cycle is <code>None</code>, and so is anything that
depends on one. <code>part3()</code> returns the dict for every <code>c</code>
id.</p>

<h3>Part 4 (stretch)</h3>
<p>The depth of an expression is the number of nodes on the longest path from
its root to a leaf. A number, a variable and a ref are leaves of depth 1. Do not
follow refs. <code>part4()</code> returns the ids of the 3 deepest expressions
over all groups (fewer if there are fewer than 3), sorted by depth descending,
then by id ascending as plain strings, so <code>b25</code> comes before
<code>b3</code>.</p>

<h3>Important</h3>
<p>The judge calls the parts in any order, possibly only some of them, on one
<code>ExpressionApi</code>. It prints every id with its value
(<code>None</code> shows as <code>null</code>), and after each part the number
of GET requests made so far. Fetch the dataset exactly once, however many parts
are called.</p>
<p>A test that only calls <code>part1()</code> only has <code>a</code>
expressions in its dataset, and one that calls <code>part2()</code> at most has
<code>a</code> and <code>b</code>, so you can solve and submit one part at a
time.</p>
<p>In JavaScript the parts return plain objects and arrays, and a missing value
is <code>null</code>. Values stay within 10<sup>15</sup>, so plain numbers hold
them exactly.</p>

<h3>Example</h3>
<pre><code>a1 = (2 + 3) * 4               = 20     depth 3
a2 = -7 / 2                    = -3     depth 2
a3 = 5 / (2 - 2)               = None   depth 3  (division by zero)
b1 = x * rate                  = -6     depth 2
b2 = (x - 10) / 2              = -3     depth 3  (-7 / 2 truncates to -3)
b3 = y + 1                     = None   depth 2  (no variable y)
c1 = max(@a1, @b1, 7)          = 20     depth 2
c2 = sum(@c1, x, 1)            = 24     depth 2
c3 = @c4 + 1                   = None   depth 2  (cycle c3 -&gt; c4 -&gt; c3)
c4 = @c3 * 2                   = None   depth 2
c5 = min(@b2, @c2 - x * 2)     = -3     depth 4

variables: {"x": 3, "rate": -2}</code></pre>
<p>Here <code>@a1</code> is a ref to <code>a1</code>.</p>
<pre><code>api = ExpressionApi(client)

api.part1()   # {"a1": 20, "a2": -3, "a3": None}
api.part2()   # {"b1": -6, "b2": -3, "b3": None}
api.part3()   # {"c1": 20, "c2": 24, "c3": None, "c4": None, "c5": -3}
api.part4()   # ["c5", "a1", "a3"]</code></pre>
<p><code>b2</code> also has depth 3 but loses the tie to <code>a1</code> and
<code>a3</code> on id.</p>
`

const source = `
<p>This is a practice version of the "HTTP GET" coding interview in HubSpot's
final round, which candidates have reported since August 2025: GET JSON from an
endpoint, parse it into objects, and compute results in three or four parts
that build on each other. An October 2025 candidate described the data as an
expression evaluator over a tree (r/leetcode), and Hack2Hire lists "evaluate a
JSON expression tree" for HubSpot. The four parts here are built from those
reports. They are not the actual question.</p>
<p>In the interview you write the HTTP code yourself. Here the test harness hands
you a client, and the four parts are methods the judge calls. Frontend
candidates often take this round in JavaScript, so it runs in Python and in
JavaScript with the same shape.</p>
`

export const hubspotExpressionApi: Problem = {
  slug: 'hubspot-expression-api',
  title: 'HTTP GET Round: Expression Trees',
  difficulty: 'Hard',
  companies: ['hubspot'],
  budgetMinutes: 45,
  category: 'integration',
  group: 'integration',
  topics: ['HTTP API', 'Expression tree', 'Recursion', 'Cycle detection', 'Memoization'],
  oopFocus: [
    'Parsing JSON into one class per node type, so evaluation is a method and not a switch',
    'Keeping memo and cycle state in an evaluator object, apart from the tree it walks',
    'Fetching once and serving several questions from the same parsed data',
  ],
  summary:
    "HubSpot's HTTP GET round: fetch a JSON expression forest and evaluate it in four parts, from arithmetic to refs with cycles.",
  description,
  source,
  levels: [],
  hints: [
    'Start with one GET in a private method that caches the parsed result. Every part goes through it.',
    'One class per node type, each with its own evaluate and depth. Number, Variable, Ref and Operation each know how to answer for themselves.',
    'Truncating division: divide the absolute values with //, then negate when the signs differ. int(a / b) goes through a float.',
    'Refs need a memo of finished ids and a second set of ids still being evaluated. Reaching an id in the second set means a cycle.',
    'A plain visited set cannot tell a cycle from two refs to the same finished expression. Try c2 = sum(@c1, @c1).',
    'Depth treats a ref as a leaf. Sort by (-depth, id) and keep the first 3.',
  ],
  editorial: `
<p>The parts grow the same tree, so the design that survives all four is the
one that keeps each node type in its own class. <code>Number</code>,
<code>Variable</code>, <code>Ref</code> and <code>Operation</code> each answer
<code>evaluate(scope)</code> and <code>depth()</code>. Adding a node type in
part 3 is a new class, not a new branch in every function that walks the
tree.</p>

<h3>Parse once, fetch once</h3>
<p><code>ExpressionApi</code> fetches and parses on first use and keeps the
result. The judge may call the parts in any order, so caching in
<code>part1</code> alone is not enough. The GET count is printed after every
part to catch a solution that refetches.</p>

<h3>Truncating division</h3>
<p>Python's <code>//</code> floors, so <code>-7 // 2</code> is
<code>-4</code>. The spec truncates toward zero. Divide absolute values and fix
the sign. <code>int(a / b)</code> gives the same answer for small numbers but
goes through a float, which is the wrong habit for integers.</p>
<p>In JavaScript every number is a float, and <code>Math.trunc(a / b)</code> is
exact for the values here. The JavaScript reference still divides the
remainder-free part, <code>(|a| - |a| % |b|) / |b|</code>, so the integer
result never depends on rounding.</p>

<h3>Refs, memo and cycles</h3>
<p><code>Scope</code> holds two things per id: the finished value, and whether
the id is still on the stack. A ref to a finished id is a memo hit. A ref to an
id still on the stack closes a cycle, and returns <code>None</code>. Every
caller above it then gets <code>None</code> too, which is exactly "depends on a
cycle".</p>
<p>A single visited set merges those two states. It marks the second ref in
<code>sum(@c1, @c1)</code> as a cycle and returns <code>None</code> for a
correct expression. Dropping the memo instead makes shared refs exponential:
forty expressions that each read the previous one twice is 2<sup>40</sup>
evaluations, and the large case times out.</p>

<h3>Depth</h3>
<p>Depth is <code>1 + max(child depths)</code> for an operation and 1 for
anything else. A ref is a leaf here, so a cycle cannot make it recurse forever.
Ids compare as strings in the tie break, so <code>b25</code> sorts before
<code>b3</code>.</p>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: { python: runnerPython, javascript: runnerJavaScript },
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./hubspot-expression-api.tests.json').then((module) => module.default as TestCase[]),
}
