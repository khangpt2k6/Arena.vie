import type { Problem, TestCase } from '../types'
import referencePython from './gemini-currency-converter.reference.py?raw'
import runnerPython from './gemini-currency-converter.runner.py?raw'
import starterPython from './gemini-currency-converter.starter.py?raw'

const description = `
<h3>Objective</h3>
<p>Implement one class, <code>CurrencyConverter</code>, that stores exchange
rates and converts amounts into other currencies. Each level adds methods and
rules to the same class.</p>

<p>Implement the following class:</p>

<pre><code>class CurrencyConverter:
    def __init__(self)</code></pre>

<p>Each level lists the methods it adds. The starter defines
<code>PRECISION</code>, the decimal places of every valid currency.</p>

<p class="note">Levels 1 and 2 are the core. Level 3 is a stretch level.</p>

<h3>Currencies</h3>
<table>
  <tr><th>code</th><th>USD</th><th>EUR</th><th>GBP</th><th>JPY</th><th>BTC</th><th>ETH</th><th>SOL</th><th>USDC</th></tr>
  <tr><td>decimal places</td><td>2</td><td>2</td><td>2</td><td>0</td><td>8</td><td>8</td><td>6</td><td>6</td></tr>
</table>
<ul>
  <li>Only these eight codes are valid. Codes are case sensitive, so <code>usd</code> is not valid.</li>
  <li>A method that is given any other code returns <code>"ERROR unknown currency XYZ"</code>, naming the first unknown code in its arguments, and changes nothing.</li>
</ul>

<h3>The output rule</h3>
<p>Every amount a method returns is a string built with the
<strong>output rule</strong>:</p>
<ol>
  <li>Compute the exact result. No floats, and no rounding along the way.</li>
  <li>Round once, at the end, to the decimal places of the target currency, rounding half up (<code>ROUND_HALF_UP</code> in Python's <code>decimal</code> module).</li>
  <li>Remove trailing zeros, and the dot if nothing is left after it. Never use an exponent.</li>
</ol>

<table>
  <tr><th>exact result</th><th>target</th><th>returns</th></tr>
  <tr><td><code>10000.00</code></td><td>USD</td><td><code>"10000"</code>, not <code>"10000.0"</code> and not <code>"1E+4"</code></td></tr>
  <tr><td><code>12.4521</code></td><td>USD</td><td><code>"12.45"</code></td></tr>
  <tr><td><code>52.676560</code></td><td>SOL</td><td><code>"52.67656"</code></td></tr>
  <tr><td><code>0.10</code></td><td>USD</td><td><code>"0.1"</code></td></tr>
  <tr><td><code>1.265</code></td><td>USD</td><td><code>"1.27"</code>. Half even would give <code>"1.26"</code>.</td></tr>
  <tr><td><code>0.004</code></td><td>USD</td><td><code>"0"</code></td></tr>
</table>

<h3>Return values</h3>
<p>Every method returns a string. No method raises an exception. A method
that cannot do what was asked returns the error string named in its own
section.</p>

<h3>Constraints</h3>
<ul>
  <li>Amounts and rates arrive as strings, never as numbers.</li>
  <li>Amounts are non-negative plain decimals such as <code>"100"</code>, <code>"0.5"</code>, <code>"12.4521"</code> or <code>"0"</code>. They can have more decimal places than the currency shows.</li>
  <li>Rates are positive plain decimals.</li>
  <li>A rate never goes from a currency to itself, and no test gives a rate for both <code>A B</code> and <code>B A</code>.</li>
</ul>
`

const source = `
<p>An April 2024 Gemini onsite, reported on LeetCode Discuss, had a pair
programming round on skeleton code: given exchange rates, express an amount in
USD. The interviewer checked the answers by hand, and the candidate failed on
output format, not on logic. One answer was the integer <code>10000</code> and
the code printed <code>10000.0</code>. Another was <code>12.45</code> and the
code printed <code>12.4521000</code>. A third was <code>52.67656</code>.</p>
<p>Gemini's own API sends every price and amount as a string and tells clients
never to parse them as floats. In the real round you have to ask how many
decimals to print and how to round. This statement answers both.</p>
<p>The graph core of level 2 is LeetCode 399, Evaluate Division, with
currencies in place of variables. Amazon asks that graph too. An SDE intern
candidate in Haifa, interviewed in February 2026, wrote on
<a href="https://www.glassdoor.com/Interview/Amazon-Interview-E6036-RVW105921578.htm" target="_blank" rel="noreferrer">Glassdoor</a>
that one of two coding questions was converting units using a graph, the
same ratio search with units in place of currencies.</p>
`

export const geminiCurrencyConverter: Problem = {
  slug: 'gemini-currency-converter',
  title: 'Currency Converter to USD',
  difficulty: 'Medium',
  budgetMinutes: 40,
  companies: ['gemini', 'amazon'],
  category: 'icf',
  group: 'simulation',
  topics: ['Decimal arithmetic', 'Rounding', 'Graphs', 'Backtracking'],
  oopFocus: [
    'Keep money in Decimal from the moment it is parsed to the moment it is shown',
    'Put the output rule in one function that every method goes through',
    'Give the rates their own object so the lookup can grow without touching the API',
  ],
  summary:
    'A Gemini onsite pair programming question in three levels: direct rates to USD with strict decimal formatting, then inverse rates and chains, then the most profitable path through a rate graph with cycles.',
  source,
  description,
  levels: [
    {
      level: 1,
      minutes: 15,
      title: 'Direct rates to USD',
      goal: 'Store rates and price an amount in USD',
      description: 'Store rates and convert an amount to USD with exact formatting.',
      statement: `
<h3>Objective</h3>
<p>Store exchange rates and express an amount in USD using a direct rate.</p>

<p>This level adds:</p>

<pre><code>class CurrencyConverter:
    def rate(self, frm: str, to: str, rate: str) -&gt; str
    def to_usd(self, amount: str, frm: str) -&gt; str</code></pre>

<h3>CurrencyConverter.rate(frm, to, rate)</h3>
<p>Record that 1 <code>frm</code> is worth <code>rate</code> <code>to</code>,
and return <code>"OK"</code>.</p>
<p>Requirements:</p>
<ul>
  <li>A later rate for the same <code>frm</code> and <code>to</code> replaces the earlier one.</li>
  <li>Return <code>"ERROR unknown currency XYZ"</code> if either code is not valid. Check <code>frm</code> first. Store nothing.</li>
</ul>

<h3>CurrencyConverter.to_usd(amount, frm)</h3>
<p>Return <code>amount</code> of <code>frm</code> in USD, using the output
rule with USD's 2 decimal places.</p>
<p>Requirements:</p>
<ul>
  <li>Multiply <code>amount</code> by the stored <code>frm</code> to <code>USD</code> rate.</li>
  <li>If <code>frm</code> is <code>"USD"</code>, return <code>amount</code> under the output rule. No rate is needed.</li>
  <li>Return <code>"ERROR no rate FRM USD"</code> if there is no <code>frm</code> to <code>USD</code> rate, for example <code>"ERROR no rate SOL USD"</code>.</li>
  <li>Return <code>"ERROR unknown currency XYZ"</code> if <code>frm</code> is not valid.</li>
</ul>

<h3>Constraints</h3>
<ul>
  <li>Every valid rate in the level 1 tests has the form <code>rate("X", "USD", r)</code>.</li>
</ul>

<h3>Important</h3>
<p>The tests check every return value, character for character.</p>
<ul>
  <li>Floats are not exact: <code>round(2.675, 2)</code> is <code>2.67</code> because the float is really <code>2.67499999...</code>.</li>
  <li>Python's <code>round</code> and the <code>decimal</code> default both round half to even. The rule here is half up, so <code>"0.125"</code> USD returns <code>"0.13"</code>.</li>
  <li>The output never uses an exponent: <code>"100"</code>, not <code>"1E+2"</code>.</li>
</ul>

<h3>Example</h3>
<pre><code>c = CurrencyConverter()

c.rate("EUR", "USD", "1.0821")       # "OK"
c.rate("GBP", "USD", "1.25")         # "OK"
c.rate("BTC", "USD", "61234.5")      # "OK"
c.to_usd("100", "EUR")               # "108.21"
c.to_usd("8000", "GBP")              # "10000"
c.to_usd("0.5", "BTC")               # "30617.25"
c.to_usd("12.4521", "USD")           # "12.45"
c.to_usd("0.08", "GBP")              # "0.1"
c.to_usd("10", "SOL")                # "ERROR no rate SOL USD"
c.to_usd("5", "DOGE")                # "ERROR unknown currency DOGE"</code></pre>
`,
    },
    {
      level: 2,
      minutes: 25,
      title: 'Inverse rates and chains',
      goal: 'Go between any two currencies through the rates you have',
      description: 'The rates become a graph, and a rounding rule decides the last digit.',
      statement: `
<h3>Objective</h3>
<p>Use every rate in both directions, and chain rates to reach currencies
with no direct rate. All level 1 rules still apply.</p>

<p>This level adds:</p>

<pre><code>class CurrencyConverter:
    def convert(self, amount: str, frm: str, to: str) -&gt; str</code></pre>

<h3>Inverse rates</h3>
<ul>
  <li>A rate <code>A B r</code> also gives the rate <code>B A</code>, which is <code>1 / r</code>.</li>
  <li>Compute that inverse with 20 significant digits, rounding half even: <code>Context(prec=20, rounding=ROUND_HALF_EVEN).divide(Decimal(1), r)</code>.</li>
  <li>Going through an inverse multiplies by that 20 digit inverse. It is <code>amount * (1 / r)</code>, not <code>amount / r</code>. The two differ in the last digit for very large amounts, and the tests follow this rule.</li>
</ul>

<h3>Chains</h3>
<ul>
  <li>Rates chain. With <code>SOL BTC</code> and <code>BTC USD</code>, an amount can go <code>SOL &gt; BTC &gt; USD</code> by multiplying along the path.</li>
  <li>Every multiplication is exact. Round only once, at the end, with the output rule.</li>
  <li>In the level 2 tests the rates never form a cycle, so there is at most one path between two currencies and the answer is unique.</li>
</ul>

<h3>CurrencyConverter.convert(amount, frm, to)</h3>
<p>Return <code>amount</code> of <code>frm</code> in <code>to</code>, using
the output rule with the decimal places of <code>to</code>.</p>
<p>Requirements:</p>
<ul>
  <li>Use direct rates, inverse rates and chains of both.</li>
  <li>If <code>frm</code> and <code>to</code> are the same, return <code>amount</code> under the output rule for that currency.</li>
  <li>Return <code>"ERROR no rate FRM TO"</code> if there is no path, for example <code>"ERROR no rate USD JPY"</code>.</li>
  <li>Return <code>"ERROR unknown currency XYZ"</code> if either code is not valid. Check <code>frm</code> first.</li>
</ul>

<h3>CurrencyConverter.to_usd(amount, frm), updated</h3>
<p><code>to_usd</code> now uses inverse rates and chains too. It returns the
same as <code>convert(amount, frm, "USD")</code>.</p>

<h3>Important</h3>
<p>The tests check every return value.</p>
<p>Every multiplication along a chain must be exact. Python's default decimal
context keeps only 28 significant digits and rounds every multiplication to
that, which is not enough for a chain of 20 digit inverses.</p>
<p>Format with the target currency's decimal places, not the source's.</p>

<h3>Example</h3>
<pre><code>c = CurrencyConverter()

c.rate("USD", "EUR", "0.9")          # "OK"
c.rate("BTC", "USD", "60000")        # "OK"
c.rate("SOL", "BTC", "0.0025")       # "OK"
c.convert("100", "USD", "EUR")       # "90"
c.convert("90", "EUR", "USD")        # "100"
c.to_usd("45", "EUR")                # "50"
c.convert("2", "SOL", "USD")         # "300"
c.convert("1000", "USD", "SOL")      # "6.666667"
c.convert("1", "USD", "JPY")         # "ERROR no rate USD JPY"</code></pre>
<p><code>90</code> EUR is <code>90 * 1.1111111111111111111</code>, which is
<code>99.999999999999999999</code> exactly and rounds to <code>"100"</code>.
SOL shows 6 places, so <code>6.6666666...</code> becomes
<code>"6.666667"</code>.</p>
`,
    },
    {
      level: 3,
      minutes: 20,
      stretch: true,
      title: 'Best rate',
      goal: 'Find the path that pays the most',
      description: 'Cycles appear, and the direct rate is not always the one to take.',
      statement: `
<h3>Objective</h3>
<p>The rates can now form cycles, so two currencies can be joined by several
paths that give different results. Find the path that pays the most. All
level 2 rules still apply.</p>

<p>This level adds:</p>

<pre><code>class CurrencyConverter:
    def best(self, amount: str, frm: str, to: str) -&gt; str</code></pre>

<h3>CurrencyConverter.best(amount, frm, to)</h3>
<p>Return the largest amount of <code>to</code> that <code>amount</code> of
<code>frm</code> can become, and the path that gives it, as
<code>"RESULT via A&gt;B&gt;C"</code>.</p>
<p>Requirements:</p>
<ul>
  <li>Consider every simple path from <code>frm</code> to <code>to</code>. A simple path never visits a currency twice.</li>
  <li>Every rate works in both directions, with the inverse computed as in level 2.</li>
  <li>Compare the exact products before rounding. The tests have no ties.</li>
  <li><code>RESULT</code> follows the output rule with the decimal places of <code>to</code>. The path lists every currency on it, joined by <code>&gt;</code> with no spaces.</li>
  <li>If <code>frm</code> and <code>to</code> are the same, the path is just that currency: <code>best("5", "EUR", "EUR")</code> returns <code>"5 via EUR"</code>.</li>
  <li>Return <code>"ERROR no rate FRM TO"</code> if there is no path.</li>
  <li>Return <code>"ERROR unknown currency XYZ"</code> if either code is not valid. Check <code>frm</code> first.</li>
</ul>

<h3>Constraints</h3>
<ul>
  <li>The level 3 tests only call <code>rate</code> and <code>best</code>.</li>
  <li>A level 3 test uses at most 8 currencies, and in the largest test every pair of them has a rate.</li>
</ul>

<h3>Important</h3>
<p>The tests check every return value, including the path.</p>
<p>The best path is the one that pays the most, not the one with the fewest
hops. With an amount of <code>0</code>, every path gives <code>0</code>, but
the products of the rates still pick one path.</p>

<h3>Example</h3>
<pre><code>c = CurrencyConverter()

c.rate("EUR", "USD", "1.08")         # "OK"
c.rate("SOL", "USD", "143.517344")   # "OK"
c.rate("EUR", "SOL", "0.0074")       # "OK"
c.rate("SOL", "BTC", "0.00236")      # "OK"
c.rate("BTC", "USD", "61000")        # "OK"
c.best("7000", "EUR", "SOL")         # "52.67656 via EUR&gt;USD&gt;SOL"
c.best("10", "SOL", "EUR")           # "1351.35 via SOL&gt;EUR"
c.best("1", "EUR", "JPY")            # "ERROR no rate EUR JPY"</code></pre>
<p>The direct <code>EUR SOL</code> rate turns 7000 EUR into 51.8 SOL, and the
path through BTC gives about 52.51 SOL, so the winner goes through USD. In the
other direction the direct rate wins.</p>
`,
    },
  ],
  hints: [
    'Write the formatter first and test it alone: quantize to the target places with ROUND_HALF_UP, format with "f", then strip zeros only if there is a dot.',
    'Never let a float in. Decimal(amount) on the string the method was given is exact; Decimal(float(amount)) is not.',
    'Python multiplies Decimals in a 28 digit context by default. Use Context(prec=1000).multiply, or an amount with many decimals rounds before you ever format it.',
    'For level 2, store each rate twice: the given one forward and the 20 digit inverse backward. Then a search from frm that carries the running product finds any chain.',
    'For level 3, a depth-first search over simple paths with an on-path set, keeping the largest product and a copy of its path. With 8 currencies that is at most a few thousand paths.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>How many decimals, and which rounding mode?</strong> Per currency, half up. The 2024 candidate never asked and lost the round on <code>10000.0</code>.</li>
  <li><strong>Is <code>10000</code> printed with a decimal point?</strong> No. Trailing zeros go, and so does a bare dot.</li>
  <li><strong>Are amounts numbers or strings?</strong> Strings, the way Gemini's API sends them. Keep them exact.</li>
  <li><strong>What does an unknown code do?</strong> It returns an error naming the first unknown code. Ask whether <code>usd</code> counts. Here it does not.</li>
  <li><strong>Can rates go both ways?</strong> From level 2 on, yes, through a 20 digit inverse.</li>
</ul>
<p>The prompt in the report was short: "Given exchange rates, convert given
currency to USD." Everything above is what you are expected to ask.</p>

<h3>The formatter carries the problem</h3>
<pre><code>def format_amount(value, currency):
    step = Decimal((0, (1,), -PRECISION[currency]))     # 0.01, 1, 0.00000001
    text = format(value.quantize(step, rounding=ROUND_HALF_UP, context=EXACT), "f")
    if "." in text:
        text = text.rstrip("0").rstrip(".")
    return text</code></pre>
<ul>
  <li><code>quantize</code> rounds once, to the target's places, half up.</li>
  <li><code>format(q, "f")</code> never produces an exponent. <code>str(q)</code> and <code>normalize()</code> both can.</li>
  <li>Stripping zeros only when there is a dot keeps <code>"10000"</code> from becoming <code>"1"</code>.</li>
</ul>

<h3>Level 2: rates are a graph</h3>
<ul>
  <li>Store <code>edges[a][b] = r</code> and <code>edges[b][a] = 1 / r</code> with 20 digits, half even, when the rate arrives.</li>
  <li>Searching from <code>frm</code> while carrying the product along each edge finds the chain. The level 2 graph has no cycles, so any search finds the one path.</li>
  <li><code>to_usd</code> becomes a one line call into the same code, which is why it pays to give the rates their own object in level 1.</li>
  <li>Why <code>amount * inverse</code> and not <code>amount / rate</code>: <code>1 / 0.9</code> never terminates, so it has to be rounded somewhere. Fixing where (20 digits, half even) makes every answer reproducible.</li>
</ul>

<h3>Level 3: every simple path</h3>
<pre><code>def walk(current, product):
    if current == to:
        if best[0] is None or product &gt; best[0]:
            best[0], best[1] = product, list(path)
        return
    for nxt, mult in edges[current].items():
        if nxt not in on_path:
            on_path.add(nxt)
            path.append(nxt)
            walk(nxt, EXACT.multiply(product, mult))
            path.pop()
            on_path.discard(nxt)</code></pre>
<ul>
  <li>Compare products, not rounded amounts. Two paths can round to the same string and still differ.</li>
  <li>Copy the path when you record it. Keeping a reference to the list you keep popping leaves you with an empty path.</li>
  <li>Dijkstra on <code>-log(rate)</code> does not work here: with cycles the weights can be negative and a cycle can pay more than 1 (arbitrage). The best simple path is then a longest path problem, which is NP-hard in general. Brute force is the honest answer for 8 currencies.</li>
</ul>

<h3>Complexity</h3>
<ul>
  <li><code>rate</code>: O(1), plus one 20 digit division.</li>
  <li><code>to_usd</code> and <code>convert</code>: O(V + E) for V currencies and E rates.</li>
  <li><code>best</code>: O(P x V) for P simple paths. With 8 currencies and every pair connected there are 1,957 simple paths between two of them. In general P grows exponentially.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Floats anywhere, including <code>Decimal(float(s))</code>.</li>
  <li>Half even rounding, the Python default, which gives <code>0.12</code> for <code>0.125</code>.</li>
  <li>Rounding after every hop instead of once at the end.</li>
  <li>Printing <code>10000.0</code>, <code>12.4521000</code>, <code>1E+4</code> or <code>0.00</code>.</li>
  <li>Formatting with the source currency's places.</li>
  <li>Dividing by the rate instead of multiplying by the 20 digit inverse.</li>
  <li>The 28 digit default context rounding a long product, which a level 1 case with a 24 decimal ETH amount already catches.</li>
  <li>Validating only <code>frm</code>, so an unknown <code>to</code> reports a missing rate instead.</li>
  <li>Taking the first path found in level 3.</li>
</ul>

<h3>Follow-ups the interviewer will reach for</h3>
<ul>
  <li><strong>Arbitrage detection.</strong> Bellman-Ford on <code>-log(rate)</code> finds a negative cycle in O(V x E).</li>
  <li><strong>Stale rates.</strong> Store a timestamp per rate and refuse to use one past its age limit.</li>
  <li><strong>Bid and ask.</strong> A real pair has two prices, so the inverse is not exactly <code>1 / rate</code> and a round trip loses the spread.</li>
  <li><strong>Fees per hop.</strong> A fee factor on every edge makes long chains worse and changes which path wins.</li>
  <li><strong>Integer base units.</strong> Exchanges often store amounts as integers in the smallest unit, satoshis or cents, so storage needs no decimal type at all.</li>
  <li><strong>Many queries, few updates.</strong> Cache path products and invalidate them when a rate changes.</li>
</ul>
`,
  classMap: {
    nodes: [
      {
        name: 'CurrencyConverter',
        owns: ['the rate graph'],
        answers: ['is this code valid', 'what does this amount print as'],
      },
      {
        name: 'RateGraph',
        owns: ['every rate, forward and as a 20 digit inverse'],
        answers: ['what one unit of A buys in B along a path', 'which simple path pays the most'],
      },
    ],
    edges: [{ from: 'CurrencyConverter', to: 'RateGraph', label: 'owns 1' }],
    flows: {
      rate: ['CurrencyConverter', 'RateGraph'],
      to_usd: ['CurrencyConverter', 'RateGraph'],
      convert: ['CurrencyConverter', 'RateGraph'],
      best: ['CurrencyConverter', 'RateGraph'],
    },
  },
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  loadTests: () =>
    import('./gemini-currency-converter.tests.json').then(
      (module) => module.default as TestCase[],
    ),
}
