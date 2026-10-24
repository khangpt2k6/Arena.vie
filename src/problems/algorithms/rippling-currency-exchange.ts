import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './rippling-currency-exchange.leetcode.json'
import referenceJavaScript from './rippling-currency-exchange.reference.js?raw'
import referencePython from './rippling-currency-exchange.reference.py?raw'
import starterJavaScript from './rippling-currency-exchange.starter.js?raw'
import starterPython from './rippling-currency-exchange.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>An exchange desk publishes one-way quotes. You are given
<code>pairs</code> and <code>values</code>, where
<code>pairs[i] = [from, to]</code> and <code>values[i]</code> mean that one
unit of <code>from</code> buys <code>values[i]</code> units of
<code>to</code>. For example, <code>["USD","CNY"]</code> with value
<code>7.2</code> means 1 USD buys 7.2 CNY.</p>
<ul>
  <li>A quote works in one direction only. <code>["USD","CNY"]</code> says nothing about converting CNY back into USD, not even at <code>1 / 7.2</code>.</li>
  <li>A <strong>route</strong> from <code>source</code> to <code>target</code> is a sequence of quotes where each one starts at the currency the one before it ended at. Its rate is the product of their values.</li>
  <li>Following quotes from any currency never comes back to that currency: the quotes form no cycle.</li>
  <li>Currencies are codes of 1 to 5 uppercase letters or digits.</li>
</ul>
<p>Each level adds one method to <code>class Solution</code> in Python, or one
function in JavaScript.</p>
`

const source = `
<p>InterviewDB lists a Rippling question titled "Currency Exchange", tagged
Coding, Phone Screen and Onsite, last reported on 30 June 2026. The title is
only in the page metadata and the text is locked to members. The
<a href="https://www.1point3acres.com/interview/problems/company/Rippling" target="_blank" rel="noreferrer">1point3acres Rippling hot list</a>
has "Currency Exchange Query Conversion", also locked.</p>
<p>The one report with content is item Q07 of fastprep's compilation
<a href="https://www.fastprep.io/experience/2020-2026-rippling-senior-swe-phone-screens-onsites-19-experiences-htrceni4sy" target="_blank" rel="noreferrer">2020-2026 Rippling Senior SWE Phone Screens / Onsites: 19 Experiences</a>,
dated 11 June 2024. In short, currencies are nodes and each quote is a
directed edge, so a chain such as USD to CNY to EUR is a path. The first task
is one rate from a source to a target, with quotes that run one way and never
loop. The follow-up lets several routes compete and wants the best rate along
with the route that earns it. The write-up suggests DFS with memoization, or a
DP in topological order, for the loop-free case, and does not mention
arbitrage.</p>
<p>That report comes from a Senior loop. InterviewDB does not tag a level, so
whether intern or new grad loops get this question is not known. The levels
here follow the report: one route, then the best rate over several, then the
route behind it. The constraints, the answers for an unknown or identical
currency, and the guarantee that the best route is unique are this version's
choices.</p>
<p>Exchange Rates on this site is LeetCode 399: quotes there work both ways
and every chain gives the same rate, so any route is the answer. Here quotes
are one way and routes can disagree, so which route you take matters.</p>
<p>Google asked a close relative in an intern loop. A 1point3acres thread of
16 October 2025,
<a href="https://www.1point3acres.com/interview/thread/1150337" target="_blank" rel="noreferrer">a Google SWE intern phone screen</a>
(body locked), is summarized by the site as a currency conversion question
solved on a graph, looking for the route with the best exchange rate. The
replies discuss a Dijkstra that multiplies rates. The summary does not say
whether the quotes can form cycles, so ask.</p>
`

export const ripplingCurrencyExchange: Problem = {
  slug: 'rippling-currency-exchange',
  title: 'Currency Exchange',
  difficulty: 'Medium',
  budgetMinutes: 35,
  companies: ['rippling', 'google'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Graphs', 'DFS', 'Topological sort', 'Dynamic programming'],
  oopFocus: [
    'Index the quotes the way every walk uses them: from a currency to what it buys, one way only',
    'Settle each currency once, after every quote into it, however many routes lead there',
    'Keep where each best rate came from, so the route falls out of the same pass',
  ],
  summary:
    'One-way currency quotes with no cycles: convert along the only route, then find the best rate over many routes that disagree, then return the route that gives it.',
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 10,
      title: 'One route',
      goal: 'Walk the quotes forwards and multiply',
      description: 'Convert one currency into another along the only route.',
      statement: `
<p>Given <code>pairs</code>, <code>values</code> and two currencies
<code>source</code> and <code>target</code>, return how many units of
<code>target</code> one unit of <code>source</code> buys.</p>
<ul>
  <li>In this level there is at most one route between any two currencies, so the answer is that route's rate.</li>
  <li>If <code>source</code> and <code>target</code> are the same currency, return <code>1.0</code>, even when no quote names it.</li>
  <li>Otherwise, if no route leads from <code>source</code> to <code>target</code>, return <code>-1.0</code>. That includes a currency that appears in no quote, and quotes that only lead the other way.</li>
</ul>
<p>Answers within <code>10<sup>-5</sup></code> of the expected value are
accepted.</p>
<p>Write <code>convert(pairs, values, source, target)</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>0 &lt;= pairs.length == values.length &lt;= 5 * 10<sup>4</sup></code></li>
  <li>At most <code>10<sup>4</sup></code> distinct currencies appear in <code>pairs</code></li>
  <li><code>pairs[i] = [from, to]</code> with <code>from != to</code>, and no pair appears twice</li>
  <li><code>10<sup>-3</sup> &lt;= values[i] &lt;= 10<sup>3</sup></code></li>
  <li>The rate of every route, between any two currencies, lies between <code>10<sup>-4</sup></code> and <code>10<sup>6</sup></code></li>
  <li><code>source</code> and <code>target</code> are currency codes, and need not appear in <code>pairs</code></li>
</ul>
<p><strong>Follow-up:</strong> a hidden case has 1,200 currencies and a
route 799 quotes long. Can you answer with one walk over the quotes?</p>
`,
    },
    {
      level: 2,
      minutes: 15,
      title: 'The best rate',
      goal: 'The largest product over every route, without trying every route',
      description: 'Several routes may lead to the target at different rates. Find the best one.',
      statement: `
<p>Now several routes can lead from <code>source</code> to
<code>target</code>, and nothing keeps their rates consistent with each other.
Return the <strong>best rate</strong>: the largest rate over all routes from
<code>source</code> to <code>target</code>.</p>
<ul>
  <li>The same currency still gives <code>1.0</code>, and no route still gives <code>-1.0</code>.</li>
  <li>Values can be above 1, so a worse first quote can lead to a better route (example 2).</li>
</ul>
<p>Answers within <code>10<sup>-5</sup></code> of the expected value are
accepted.</p>
<p>Write <code>bestRate(pairs, values, source, target)</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>As in level 1, except that two currencies can have any number of routes between them</li>
</ul>
<p><strong>Follow-up:</strong> hidden cases include forty layers of two
currencies each, where both currencies in a layer quote both in the next, which
is 2<sup>40</sup> routes, and a chain of 5,000 currencies, deeper than Python's
recursion limit here. Can you find the best rate in time linear in the number
of quotes, without recursion?</p>
`,
    },
    {
      level: 3,
      minutes: 10,
      title: 'The best route',
      goal: 'Remember where each best rate came from',
      description: 'Return the currencies along the route with the best rate.',
      statement: `
<p>Return the route with the best rate, as the list of currencies it passes
through, from <code>source</code> to <code>target</code> inclusive.</p>
<ul>
  <li>Return <code>[source]</code> when <code>source</code> and <code>target</code> are the same currency, even when no quote names it.</li>
  <li>Return <code>[]</code> when no route leads from <code>source</code> to <code>target</code>.</li>
  <li>The best route is unique: every other route from <code>source</code> to <code>target</code> has a rate below <code>0.999999</code> times the best one, so floating point rounding cannot change which route wins.</li>
</ul>
<p>Write <code>bestRoute(pairs, values, source, target)</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>As in level 2</li>
</ul>
<p><strong>Follow-up:</strong> a hidden case is a chain of 3,200 currencies
with shortcuts, whose best route passes through 2,040 of them. Can you build
the route from the same pass that finds the best rate, without searching
again?</p>
`,
    },
  ],
  hints: [
    'Every walk follows quotes forwards, so build a map from each currency to the list of (to, value) it buys. Do not add the reverse edge: a quote only works one way.',
    'For level 1, check source == target first. Then walk from source with a stack, carrying the rate so far: crossing a quote multiplies by its value. The rate stored for target when the walk ends is the answer, or -1.0 if it was never reached.',
    'For level 2, the first route that reaches a currency is not always the best one, and trying every route is 2^40 steps on a hidden case. The best rate into a currency is the largest of best[from] * value over the quotes into it.',
    'So settle a currency only after every quote into it from the part source can reach: count those quotes per currency, and release a currency when its count reaches zero (Kahn\'s algorithm, started at source). Count only quotes whose from currency source reaches, or the counts never hit zero.',
    'A memoised search from source works too, with the best rate from each currency to target cached. In Python it has to be iterative, since a chain of 5,000 quotes is past the recursion limit.',
    'For level 3, store which currency each best rate came from whenever you improve it. Then follow those links back from target to source and reverse the list.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>One way or two way?</strong> One way. <code>["USD","CNY"]</code> converts USD into CNY and nothing else. Adding the reverse edge at <code>1 / value</code> is the LeetCode 399 habit, and here it invents routes that do not exist.</li>
  <li><strong>Can routes disagree?</strong> Yes. Quotes from different desks are not consistent, which is why level 2 asks for the best one.</li>
  <li><strong>Can the quotes loop?</strong> No. With a cycle whose product is above 1 there is no best rate at all, since going round again always pays more. That is arbitrage, and the report says it was not asked.</li>
  <li><strong>What about an unknown currency, or the same currency twice?</strong> Here an unknown currency gives <code>-1.0</code>, and the same currency gives <code>1.0</code> even when no quote names it. LeetCode 399 answers <code>-1.0</code> for an unknown currency to itself, so ask.</li>
  <li><strong>How big, and how long can a route get?</strong> Up to 10<sup>4</sup> currencies and 5 * 10<sup>4</sup> quotes, and a route can be thousands of quotes long, so recursion depth matters.</li>
</ul>

<h3>Level 1: walk and multiply</h3>
<pre><code>def quotes_from(pairs, values):
    out = defaultdict(list)
    for (base, quote), value in zip(pairs, values):
        out[base].append((quote, value))
    return out

def convert(self, pairs, values, source, target):
    if source == target:
        return 1.0
    out = quotes_from(pairs, values)
    rate = {source: 1.0}
    stack = [source]
    while stack:
        here = stack.pop()
        for there, value in out.get(here, []):
            if there not in rate:
                rate[there] = rate[here] * value
                stack.append(there)
    return rate.get(target, -1.0)</code></pre>
<p>With at most one route to anywhere, the first rate found for a currency
is its only rate, so a plain walk is enough. The <code>rate</code> map doubles
as the seen set. The direction is the whole question: crossing
<code>[from, to]</code> multiplies by its value, and nothing ever divides.</p>

<h3>Level 2: best rate in topological order</h3>
<p>The best rate into a currency is the largest of
<code>best[from] * value</code> over the quotes into it. That is final only
once every such <code>from</code> is final, which is a topological order.
Kahn's algorithm gives one, started at <code>source</code> and limited to
what <code>source</code> can reach:</p>
<pre><code>def best_rates(out, source):
    reached = {source}
    stack = [source]
    while stack:
        here = stack.pop()
        for there, _ in out.get(here, []):
            if there not in reached:
                reached.add(there)
                stack.append(there)
    waiting = Counter()                  # quotes still to settle, per currency
    for here in reached:
        for there, _ in out.get(here, []):
            waiting[there] += 1
    best = {source: 1.0}
    came_from = {}
    queue = [source]
    for here in queue:                   # the list grows as we walk it
        for there, value in out.get(here, []):
            rate = best[here] * value
            if rate &gt; best.get(there, 0.0):
                best[there] = rate
                came_from[there] = here
            waiting[there] -= 1
            if waiting[there] == 0:
                queue.append(there)
    return best, came_from

def bestRate(self, pairs, values, source, target):
    if source == target:
        return 1.0
    best, _ = best_rates(quotes_from(pairs, values), source)
    return best.get(target, -1.0)</code></pre>
<p>Counting quotes only from the reached part matters. In the hidden case
where CHF quotes into EUR but USD cannot reach CHF, a count over every quote
leaves EUR waiting forever.</p>
<p>The other standard answer is the report's "DFS with memoization": the best
rate from a currency to <code>target</code> is the largest
<code>value * best_from(to)</code>, cached per currency. It is the same
recurrence run backwards. In Python it has to use an explicit stack, since the
5,000 currency chain is past the recursion limit.</p>
<p>Taking logs turns the product into a sum: the best rate is the longest
path on <code>log(value)</code>, or the shortest on <code>-log(value)</code>.
The weights can be negative, because values above 1 have a positive log, so
Dijkstra is wrong here. Example 2 shows it: a max-heap settles EUR at 0.9
before GBP at 0.8 and answers 144, while the route through GBP gives 152. On a
DAG the topological order needs no heap at all.</p>

<h3>Level 3: keep the links back</h3>
<pre><code>def bestRoute(self, pairs, values, source, target):
    if source == target:
        return [source]
    best, came_from = best_rates(quotes_from(pairs, values), source)
    if target not in best:
        return []
    route = [target]
    while route[-1] != source:
        route.append(came_from[route[-1]])
    return route[::-1]</code></pre>
<p><code>came_from</code> changes whenever a currency's best rate improves,
so after the pass it points along a best route. The uniqueness guarantee is
what lets the judge compare lists: with two routes at the same rate, which one
a solution keeps would depend on the order it saw the quotes. In an interview,
state a tie rule (fewest quotes, say) if you are asked to handle ties.</p>

<h3>Complexity</h3>
<ul>
  <li>Every level: <code>O(V + E)</code> time and space for <code>V</code> currencies and <code>E</code> quotes. Each quote is followed once per pass.</li>
  <li>Trying every route is <code>O(2<sup>40</sup>)</code> on the ladder case, where 80 currencies carry 160 quotes.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Adding the reverse edge. It turns example 2 of level 1 into a rate instead of <code>-1.0</code>.</li>
  <li>Dividing instead of multiplying, or multiplying by the reverse quote's value.</li>
  <li>A search that keeps the first rate it finds per currency. Fine in level 1, wrong as soon as two routes meet.</li>
  <li>Trying every route without memoisation. Correct on small cases, exponential on the ladder.</li>
  <li>Dijkstra with a max-heap on the product. It assumes a route only gets worse as it grows, which values above 1 break.</li>
  <li>Indegrees counted over the whole graph instead of the part <code>source</code> reaches.</li>
  <li>Recursion in Python on a 5,000 currency chain.</li>
  <li>Returning <code>-1.0</code> or <code>[]</code> for a currency converted to itself.</li>
</ul>

<h3>Follow-ups interviewers push</h3>
<ul>
  <li><strong>Two-way quotes with consistent rates.</strong> LeetCode 399, Exchange Rates on this site. Any route gives the same answer, so a weighted union-find answers each query in close to constant time.</li>
  <li><strong>Cycles, and arbitrage.</strong> A cycle whose product is above 1 is a negative cycle on <code>-log(value)</code>. Bellman-Ford finds one in <code>O(V * E)</code>: if one more round after <code>V - 1</code> rounds of relaxation still improves something, there is arbitrage. Without such a cycle, Bellman-Ford also gives the best rate.</li>
  <li><strong>Many queries on one set of quotes.</strong> Build the index and a topological order once. For a fixed target, one backward pass gives the best rate from every source. For all pairs on a small graph, run the pass from each source.</li>
  <li><strong>Fees per hop.</strong> A fixed fee per conversion makes the result depend on the amount, not just the rate, so the pass has to carry amounts. A percentage fee is just a smaller value.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./rippling-currency-exchange.tests.json').then((module) => module.default as TestCase[]),
}
