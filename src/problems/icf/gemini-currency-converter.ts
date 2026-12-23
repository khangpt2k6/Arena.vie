import type { Problem } from '../types'
import { testsFrom } from '../tests'
import referencePython from './gemini-currency-converter.reference.py?raw'
import runnerPython from './gemini-currency-converter.runner.py?raw'
import starterPython from './gemini-currency-converter.starter.py?raw'

const description = `
<h3>Your task</h3>
<p>Build <code>CurrencyConverter</code>. Store exchange rates, use them to convert money, then find the best conversion route in the stretch level.</p>
<h3>Currencies and numbers</h3>
<ul>
<li>Supported codes and decimal places: USD 2, EUR 2, GBP 2, JPY 0, BTC 8, ETH 8, SOL 6, USDC 6. Codes are case sensitive; the starter provides <code>PRECISION</code>.</li>
<li>Amounts arrive as non-negative decimal strings and rates as positive decimal strings. A rate never goes from a currency to itself. Tests never provide both A-to-B and B-to-A rates.</li>
<li>Use exact decimal arithmetic. Round only the final amount to the target currency's precision, using half up. Remove trailing zeros and any leftover decimal point. Never use exponent notation: return <code>"10000"</code>, <code>"0.1"</code>, or <code>"0"</code>.</li>
<li>Every method returns a string. An unsupported code returns <code>"ERROR unknown currency XYZ"</code> and changes nothing. For two codes, check the source first. No method raises exceptions.</li>
</ul>
<pre><code>class CurrencyConverter:
    def __init__(self)</code></pre>
<p>Each level builds on the earlier levels. Implement the public methods shown in the starter; helper classes and internal structure are your choice.</p>
<p class="note">Levels 1 and 2 are the core. Level 3 is a stretch level.</p>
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
<h3>Your task</h3>
<p>Store direct exchange rates to USD and convert amounts with those rates.</p>
<pre><code>class CurrencyConverter:
    def rate(self, frm: str, to: str, rate: str) -&gt; str
    def to_usd(self, amount: str, frm: str) -&gt; str</code></pre>
<h3>Methods</h3>
<ul>
<li><code>rate(frm, to, rate)</code>: record that 1 unit of frm is worth rate units of to. Return <code>"OK"</code>. A new rate for the same pair replaces the old one. Valid rates in this level always have USD as the target.</li>
<li><code>to_usd(amount, frm)</code>: multiply by the direct frm-to-USD rate and format the result with USD precision. An amount already in USD needs no rate.</li>
<li>Return <code>"ERROR no rate FRM USD"</code> if the direct rate is missing. The unsupported-currency check takes priority.</li>
<li>For example, <code>"0.125"</code> USD returns <code>"0.13"</code>. Python's default half-even rounding would give a different answer; use half up.</li>
</ul>
<h3>Constraints</h3>
<ul>
  <li>Every valid rate in the level 1 tests has the form <code>rate("X", "USD", r)</code>.</li>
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
<h3>Your task</h3>
<p>Allow rates to work in reverse and connect through other currencies. Keep the earlier methods.</p>
<pre><code>class CurrencyConverter:
    def convert(self, amount: str, frm: str, to: str) -&gt; str</code></pre>
<h3>Conversion routes</h3>
<ul>
<li>A stored A-to-B rate r also gives a B-to-A rate. Compute that inverse with <code>Context(prec=20, rounding=ROUND_HALF_EVEN).divide(Decimal(1), r)</code>. Multiply by this stored inverse; do not divide the amount by r directly.</li>
<li>Multiply the rates along a route without rounding the products. Round once to the target precision at the end. Use enough decimal precision for exact products of the 20-digit inverses.</li>
<li>The connections contain no cycles in this level, so there is at most one route between two currencies.</li>
</ul>
<h3>Methods</h3>
<ul>
<li><code>convert(amount, frm, to)</code>: return the converted amount using direct, inverse, or chained rates. When the codes are equal, simply format the amount for that currency.</li>
<li>Return <code>"ERROR no rate FRM TO"</code> when there is no route. Unsupported codes still return the earlier error first.</li>
<li><code>to_usd(amount, frm)</code> now behaves exactly like <code>convert(amount, frm, "USD")</code>.</li>
</ul>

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
<h3>Your task</h3>
<p>Stretch: connections may contain cycles and offer several routes. Add a method that picks the route with the highest exchange-rate product.</p>
<pre><code>class CurrencyConverter:
    def best(self, amount: str, frm: str, to: str) -&gt; str</code></pre>
<h3>best(amount, frm, to)</h3>
<ul>
<li>Consider simple routes only: no currency may appear twice. Use the direct and inverse rates from level 2. Compare exact rate products before rounding; tests have no product ties.</li>
<li>Return <code>"RESULT via A&gt;B&gt;C"</code>, with the amount formatted for the target currency and every currency in the route listed without spaces around <code>&gt;</code>.</li>
<li>For equal source and target, use just that currency, such as <code>"5 via EUR"</code>. Use the earlier missing-route and unsupported-code errors.</li>
<li>Choose by rate product even when the input amount is 0. This level calls only rate and best, with at most 8 currencies, possibly connected in every pair.</li>
</ul>
<h3>Constraints</h3>
<ul>
  <li>The level 3 tests only call <code>rate</code> and <code>best</code>.</li>
  <li>A level 3 test uses at most 8 currencies, and in the largest test every pair of them has a rate.</li>
</ul>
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
  loadTests: testsFrom('gemini-currency-converter'),
}
