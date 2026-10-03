import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './gemini-exchange-rates.leetcode.json'
import referenceJavaScript from './gemini-exchange-rates.reference.js?raw'
import referencePython from './gemini-exchange-rates.reference.py?raw'
import starterJavaScript from './gemini-exchange-rates.starter.js?raw'
import starterPython from './gemini-exchange-rates.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>Part of the Gemini online assessment set. Convert between currencies when
you only know some of the rates, in LeetCode's format. It is LeetCode 399,
Evaluate Division, told in an exchange's terms: currencies are the nodes, a
quoted rate is an edge, and a conversion is a product along a path.</p>
`

export const geminiExchangeRates: Problem = {
  slug: 'gemini-exchange-rates',
  title: 'Exchange Rates',
  difficulty: 'Medium',
  budgetMinutes: 40,
  companies: ['gemini'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Graphs', 'Union-find', 'BFS', 'Hashing'],
  oopFocus: [
    'Model rates as a weighted graph where an edge read backwards is the reciprocal',
    'Answer many queries without walking the whole graph for each one',
    'Separate "unknown currency" from "known but not connected" and answer both the same way',
  ],
  summary:
    'Given quoted rates between currency pairs, convert between any two currencies through chains of pairs, or return -1.0 when no chain exists.',
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      title: 'Convert through known pairs',
      goal: 'Multiply rates along a chain of pairs, in either direction',
      description: 'Answer conversion queries from a list of quoted pairs.',
      statement: `
<p>An exchange quotes some of its pairs. <code>pairs[i] = [base, quote]</code>
and <code>rates[i]</code> together say that one unit of <code>base</code> buys
<code>rates[i]</code> units of <code>quote</code>. For example
<code>["BTC","USD"]</code> with rate <code>65000.5</code> means
1 BTC = 65000.5 USD, and therefore 1 USD = 1 / 65000.5 BTC.</p>
<p>Each <code>queries[j] = [from, to]</code> asks how many units of
<code>to</code> one unit of <code>from</code> buys. You may convert through
any chain of quoted pairs, using each pair in either direction. Answer:</p>
<ul>
  <li>the rate, when a chain of pairs joins the two currencies</li>
  <li><code>1.0</code>, when <code>from</code> and <code>to</code> are the same currency and it appears in some pair</li>
  <li><code>-1.0</code>, when either currency never appears in any pair, or no chain joins them</li>
</ul>
<p>Write <code>convert(pairs, rates, queries)</code> and return one answer per
query, in query order. Answers within <code>10<sup>-5</sup></code> of the
expected value are accepted.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= pairs.length == rates.length &lt;= 3000</code></li>
  <li><code>1 &lt;= queries.length &lt;= 3000</code></li>
  <li><code>0 &lt; rates[i] &lt;= 10<sup>6</sup></code></li>
  <li>Currency codes are 1 to 5 uppercase letters or digits, and no pair quotes a currency against itself.</li>
  <li>The quotes never contradict each other: every chain between two currencies gives the same rate, up to floating point rounding.</li>
  <li>Every answer that is not <code>-1.0</code> lies between <code>10<sup>-6</sup></code> and <code>10<sup>6</sup></code>.</li>
</ul>
<p><strong>Follow-up:</strong> a hidden case chains 3,000 currencies end to end
and asks 3,000 questions across the whole chain. A search per query walks the
chain every time, and a recursive search goes 3,000 calls deep. Can you answer
each query in close to constant time after one pass over the pairs?</p>
<p><strong>Where this comes from</strong></p>
<p>Reported: an April 2024 Gemini onsite, posted on LeetCode Discuss, had a
pair programming round that converted amounts through given exchange rates.
The multi-level version of that round, with exact decimal output, is Currency
Converter on this site. This problem is its graph core in the shape of
LeetCode 399, with crypto pairs.</p>
`,
    },
  ],
  hints: [
    'Build a graph: an edge base to quote with weight rate, and an edge quote to base with weight 1 / rate.',
    'A conversion is the product of the weights along any path. BFS from the source, carrying the product so far, answers one query.',
    'Check first whether both currencies appear at all. An unknown currency is -1.0 even when it is converted to itself.',
    'For many queries, use a weighted union-find: each currency stores its rate to its parent, find multiplies the rates on the way to the root, and a query is weight[from] / weight[to] when both share a root.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Which way does a rate read?</strong> <code>["BTC","USD"]</code> at 65000.5 is 1 BTC = 65000.5 USD. Reading it backwards gives 1 / 65000.5. Say this out loud, since half the bugs are a flipped division.</li>
  <li><strong>What is an unknown currency converted to itself?</strong> <code>-1.0</code>. Only a currency that appears in some pair converts to itself at <code>1.0</code>.</li>
  <li><strong>Can quotes disagree?</strong> Not here. If they could, the question becomes arbitrage detection (see follow-ups).</li>
</ul>

<h3>Approach 1: search per query</h3>
<p>Build an adjacency map with both directions of every pair. For a query,
BFS from <code>from</code>, carrying the product of rates so far, and stop
when you reach <code>to</code>. This is the answer most people give first, and
it is fine for a handful of queries. It costs O(P) per query, so O(Q x P)
overall, which is 9 million edge visits on the largest hidden case.</p>

<h3>Approach 2: weighted union-find</h3>
<pre><code>parent[c] = c, weight[c] = 1.0   # weight[c]: units of parent[c] per unit of c

def find(c):
    path = []
    while parent[c] != c:
        path.append(c)
        c = parent[c]
    root = c
    for node in reversed(path):          # closest to the root first
        if parent[node] != root:
            weight[node] *= weight[parent[node]]
        parent[node] = root
    return root

# union for 1 base = rate quote
rb, rq = find(base), find(quote)
if rb != rq:
    parent[rb] = rq
    weight[rb] = rate * weight[quote] / weight[base]

# query
weight[src] / weight[dst] if find(src) == find(dst) else -1.0</code></pre>
<p>After <code>find</code>, <code>weight[c]</code> is the number of root units
one <code>c</code> buys. Two currencies in the same set convert through the
root, which is the division in the query. The union line restates
"1 base = rate quote" as a rate between the two roots.</p>

<h3>Complexity</h3>
<ul>
  <li>Search per query: O(Q x (C + P)) time for C currencies, O(C + P) space.</li>
  <li>Union-find: O((P + Q) x alpha(C)) time with path compression, O(C) space.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Returning <code>1.0</code> for an unknown currency converted to itself.</li>
  <li>Dividing where you should multiply when walking an edge backwards.</li>
  <li>A recursive DFS on a 3,000 long chain. Python stops at about 1,000 frames, and the error looks like a crash, not a slow answer. Use an explicit stack or BFS.</li>
  <li>Forgetting the visited set in a search, which loops forever on the first cycle of pairs.</li>
  <li>Path compression that multiplies weights in the wrong order. Compress from the node nearest the root outward.</li>
</ul>

<h3>Follow-ups</h3>
<ul>
  <li><strong>Pairs arrive live.</strong> Union-find already handles that: a new pair is one more union, and queries in between see it.</li>
  <li><strong>Quotes that disagree.</strong> Then a cycle whose product is above 1 is an arbitrage. Take <code>-log(rate)</code> as the edge weight and look for a negative cycle with Bellman-Ford.</li>
  <li><strong>The best rate, not any rate.</strong> With several venues per pair, the best conversion maximises the product, which is a shortest path on <code>-log(rate)</code>.</li>
  <li><strong>Fees.</strong> A fixed fee per hop breaks the pure product, so the search has to carry amounts instead of rates.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./gemini-exchange-rates.tests.json').then((module) => module.default as TestCase[]),
}
