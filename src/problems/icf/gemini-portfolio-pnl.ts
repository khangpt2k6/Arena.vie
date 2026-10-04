import type { Problem, TestCase } from '../types'
import referencePython from './gemini-portfolio-pnl.reference.py?raw'
import runnerPython from './gemini-portfolio-pnl.runner.py?raw'
import starterPython from './gemini-portfolio-pnl.starter.py?raw'

const description = `
<h3>Objective</h3>
<p>Track crypto trades for many users on one class, <code>Portfolio</code>,
and report prices and profit from them. The requirements come in three
levels. Each level adds methods and rules to the same class.</p>

<p>Implement the following class:</p>

<pre><code>class Portfolio:
    def __init__(self)</code></pre>

<p>Each level lists the methods it adds. Every method returns a string.</p>

<p class="note">Levels 1 and 2 are the core of a live round. Level 3 is
stretch: interviewers usually only talk it through. Code it afterwards for
extra practice.</p>

<h3>Commands</h3>
<p>The runner creates one <code>Portfolio</code>, reads one command per line,
calls the matching method and prints the string it returns. Each level's
table names its commands.</p>

<h3>Numbers</h3>
<ul>
  <li>Quantities and prices reach your methods as the raw strings from the input, such as <code>"0.00012345"</code> or <code>"65000.5"</code>. Choosing the number type is your job.</li>
  <li>They are positive decimals with at most 8 decimal places, and can carry trailing zeros (<code>"1.50000000"</code>).</li>
  <li>Use <code>Decimal</code>, built from the string. A <code>float</code> fails the tests.</li>
  <li>Keep every value exact and round only when you return it.</li>
</ul>

<h3>Assets</h3>
<ul>
  <li>The supported assets are <code>BTC</code>, <code>ETH</code>, <code>LTC</code> and <code>XLM</code>, matched exactly.</li>
  <li>Anything else, such as <code>DOGE</code>, <code>btc</code> or <code>USDT</code>, returns <code>"ERROR unsupported asset ASSET"</code> with the asset as given, and records nothing.</li>
  <li>This check comes first in every method that takes an asset.</li>
</ul>

<h3>Dollar amounts</h3>
<ul>
  <li>Dollar amounts are returned with exactly 2 decimals, rounded half up (half away from zero). <code>10.005</code> returns <code>"10.01"</code> and <code>-0.005</code> returns <code>"-0.01"</code>.</li>
  <li>A value that rounds to zero returns <code>"0.00"</code>, never <code>"-0.00"</code>.</li>
</ul>

<h3>Constraints</h3>
<ul>
  <li>User names are short tokens without spaces, such as <code>alice</code> or <code>desk3</code>.</li>
  <li>The largest test has 20,000 commands.</li>
</ul>
`

const source = `
<p>Two reported Gemini questions sit behind this. In October 2024 a candidate
got a Java skeleton with a <code>Transaction</code> class and had to write
<code>getAverageBuyPrice(userId, currency, transactions)</code>. A 2022 phone
screen asked for the cumulative profit or loss after a list of buy and sell
trades.</p>
`

export const geminiPortfolioPnl: Problem = {
  slug: 'gemini-portfolio-pnl',
  title: 'Crypto Portfolio: Average Cost and P&L',
  difficulty: 'Medium',
  companies: ['gemini'],
  budgetMinutes: 40,
  category: 'icf',
  group: 'simulation',
  topics: ['Simulation', 'Decimal arithmetic', 'FIFO', 'Finance'],
  oopFocus: [
    'Give a lot and a per-user, per-asset holding their own classes',
    'Keep running totals so no query walks the trade history',
    'Store what a fee did at trade time instead of recomputing it later',
  ],
  summary:
    'Two Gemini questions in one class: average buy price, then FIFO lots with realized P&L and oversell rejection, then average cost of open lots with a taker fee.',
  description,
  source,
  levels: [
    {
      level: 1,
      minutes: 15,
      title: 'Average buy price',
      goal: 'Record trades, average the buys',
      description: "The October 2024 getAverageBuyPrice question.",
      statement: `
<h3>Objective</h3>
<p>Record buys and sells, and report a user's average buy price in an
asset.</p>

<p>This level adds:</p>

<pre><code>class Portfolio:
    def buy(self, user: str, asset: str, qty: str, price: str) -&gt; str
    def sell(self, user: str, asset: str, qty: str, price: str) -&gt; str
    def avg_buy_price(self, user: str, asset: str) -&gt; str</code></pre>

<table>
  <tr><th>Command</th><th>Method</th></tr>
  <tr><td><code>BUY user asset qty price</code></td><td><code>buy</code></td></tr>
  <tr><td><code>SELL user asset qty price</code></td><td><code>sell</code></td></tr>
  <tr><td><code>AVGBUY user asset</code></td><td><code>avg_buy_price</code></td></tr>
</table>

<h3>Portfolio.buy(user, asset, qty, price)</h3>
<p>Record that <code>user</code> bought <code>qty</code> of <code>asset</code>
at <code>price</code> dollars each, and return <code>"OK"</code>.</p>

<h3>Portfolio.sell(user, asset, qty, price)</h3>
<p>Record the sale and return <code>"OK"</code>.</p>
<ul>
  <li>The tests at this level never sell more than the user holds, so the only check you need here is the asset.</li>
</ul>

<h3>Portfolio.avg_buy_price(user, asset)</h3>
<p>Return sum(price * qty) / sum(qty) over every buy that user ever made in
that asset, as a dollar amount.</p>
<ul>
  <li>Sells do not change it.</li>
  <li>Return <code>"NONE"</code> if the user has no buys in that asset.</li>
</ul>

<h3>Important</h3>
<p>Round the exact quotient once. <code>(10.00 + 10.01) / 2</code> is
<code>10.005</code> and returns <code>"10.01"</code>. Floats print
<code>"10.00"</code>.</p>

<h3>Example</h3>
<pre><code>BUY alice BTC 0.5 60000        OK
BUY alice BTC 1.5 64000        OK
SELL alice BTC 1 70000         OK
AVGBUY alice BTC               63000.00
BUY alice DOGE 100 0.1         ERROR unsupported asset DOGE
AVGBUY alice ETH               NONE
BUY bob ETH 1 3000.10          OK
BUY bob ETH 1 3000.11          OK
AVGBUY bob ETH                 3000.11</code></pre>
<p><code>3000.105</code> rounds half up to <code>3000.11</code>.</p>
`,
    },
    {
      level: 2,
      minutes: 25,
      title: 'FIFO lots and realized P&L',
      goal: 'Sell oldest first, track profit',
      description: 'The 2022 phone screen: cumulative profit or loss.',
      statement: `
<h3>Objective</h3>
<p>Turn every buy into a lot, consume lots oldest first on a sell, and report
holdings and realized profit.</p>

<p>This level adds:</p>

<pre><code>class Portfolio:
    def position(self, user: str, asset: str) -&gt; str
    def realized_pnl(self, user: str) -&gt; str</code></pre>

<table>
  <tr><th>Command</th><th>Method</th></tr>
  <tr><td><code>POSITION user asset</code></td><td><code>position</code></td></tr>
  <tr><td><code>PNL user</code></td><td><code>realized_pnl</code></td></tr>
</table>

<h3>Lots</h3>
<ul>
  <li>Every buy opens a lot: its price and its quantity.</li>
  <li>A sell consumes that user's open lots of that asset, oldest first. It can use up several lots and take part of the last one.</li>
  <li>If the sell quantity is larger than the user's open quantity in that asset, <code>sell</code> returns <code>"ERROR insufficient ASSET"</code> and changes nothing. This includes a user who never bought it.</li>
  <li>The asset check still comes first.</li>
  <li><code>avg_buy_price</code> does not change. It still averages every buy ever made.</li>
</ul>

<h3>Portfolio.position(user, asset)</h3>
<p>Return the open quantity: the sum of what is left in the user's open lots
of that asset.</p>
<ul>
  <li>Return it as a plain decimal with trailing zeros removed and no exponent: <code>1.50000000</code> returns <code>"1.5"</code> and <code>100</code> returns <code>"100"</code>.</li>
  <li>Return <code>"0"</code> when nothing is open.</li>
</ul>

<h3>Portfolio.realized_pnl(user)</h3>
<p>Return the user's realized profit or loss as a dollar amount: the sum, over
every lot portion a sell consumed, of (sell price - lot price) * quantity
consumed, across all assets.</p>
<ul>
  <li>A user with no sells returns <code>"0.00"</code>.</li>
</ul>

<h3>Important</h3>
<p>Check a sell against the open quantity before you consume any lot. A
rejected sell must leave every lot as it was.</p>
<p>In Python, <code>str(Decimal("100").normalize())</code> is
<code>"1E+2"</code>. Use <code>format(value, "f")</code>.</p>

<h3>Example</h3>
<pre><code>BUY trader ETH 10 20           OK
BUY trader ETH 20 40           OK
SELL trader ETH 7 42           OK         7 from the lot at 20: +154
PNL trader                     154.00
BUY trader ETH 5 40            OK
SELL trader ETH 20 3           OK         3 at 20: -51, then 17 at 40: -629
PNL trader                     -526.00
POSITION trader ETH            8
SELL trader ETH 9 50           ERROR insufficient ETH
POSITION trader ETH            8</code></pre>
`,
    },
    {
      level: 3,
      minutes: 20,
      stretch: true,
      title: 'Average cost and fees',
      goal: 'Cost basis of what is still open',
      description: 'Average cost accounting and a taker fee on every trade.',
      statement: `
<h3>Objective</h3>
<p>Report the average cost of the open lots, and charge a taker fee on every
trade.</p>

<p>This level adds:</p>

<pre><code>class Portfolio:
    def avg_cost(self, user: str, asset: str) -&gt; str
    def set_fee(self, bps: int) -&gt; str</code></pre>

<table>
  <tr><th>Command</th><th>Method</th></tr>
  <tr><td><code>AVGCOST user asset</code></td><td><code>avg_cost</code></td></tr>
  <tr><td><code>FEE bps</code></td><td><code>set_fee</code>, with <code>bps</code> passed as an <code>int</code></td></tr>
</table>

<h3>Portfolio.avg_cost(user, asset)</h3>
<p>Return sum(lot price * open quantity) / sum(open quantity) over the lots
still open, as a dollar amount.</p>
<ul>
  <li>Return <code>"NONE"</code> when nothing is open.</li>
</ul>

<h3>Portfolio.set_fee(bps)</h3>
<p>Set the taker fee in basis points and return <code>"OK"</code>.</p>
<ul>
  <li><code>bps</code> is an integer from 0 to 1000. The fee starts at 0.</li>
  <li>The fee is global. It applies to every later buy and sell, never to lots that are already open.</li>
  <li>A buy's fee goes into the lot's cost: the lot price becomes price * (1 + bps / 10000).</li>
  <li>A sell's fee reduces the proceeds: the sell price used for P&amp;L becomes price * (1 - bps / 10000).</li>
  <li><code>realized_pnl</code> and <code>avg_cost</code> use these effective prices. <code>avg_buy_price</code> keeps using the raw trade prices.</li>
</ul>

<h3>Important</h3>
<p>Store the effective cost on the lot when it is bought. Recomputing it from
the current fee gives old lots the wrong cost once the fee changes.</p>

<h3>Example</h3>
<pre><code>BUY carol BTC 1 100            OK
BUY carol BTC 1 200            OK
AVGCOST carol BTC              150.00
SELL carol BTC 1.5 300         OK         1 at 100: +200, 0.5 at 200: +50
AVGCOST carol BTC              200.00
FEE 10                         OK
BUY carol BTC 0.5 400          OK         lot price 400.40
AVGCOST carol BTC              300.20
AVGBUY carol BTC               200.00     raw prices, fee ignored
SELL carol BTC 1 500           OK         sells at 499.50: +149.75, +49.55
PNL carol                      449.30
AVGCOST carol BTC              NONE</code></pre>
`,
    },
  ],
  hints: [
    'Build every number with Decimal(the_string). Decimal(0.1) built from a float already carries the float error.',
    'Key the state by (user, asset). One holding object per key can own its lots, its open quantity and its running totals.',
    'For the average buy price, keep sum(price * qty) and sum(qty) as two running totals. A query is then one division, not a scan.',
    'A deque of lots fits FIFO: pop whole lots from the left, then shrink the front one by what is left of the sell.',
    'Round once, at the very end, with quantize(Decimal("0.01"), rounding=ROUND_HALF_UP). Then turn a -0.00 into 0.00.',
    'Keep a running open cost next to the open quantity, and lower it by lot price * quantity for every portion a sell takes. avg_cost is then one division.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>What number type?</strong> Decimal, from the string. Gemini's own API docs say prices and amounts are decimals and must never be treated as floats.</li>
  <li><strong>What rounding?</strong> Half up, at the cent, only when printing. Banker's rounding (Python's default) and float rounding both fail here.</li>
  <li><strong>What about an oversell?</strong> Rejected, with nothing changed. Ask, because partial fills and short positions are both reasonable guesses.</li>
  <li><strong>Which lots does a sell take?</strong> Oldest first, FIFO. The follow-up is always LIFO or average cost.</li>
  <li><strong>Does a fee change old lots?</strong> No. It changes the cost of the trades that happen after it.</li>
</ul>

<h3>Entities and who owns what</h3>
<table>
  <tr><th>Class</th><th>Owns</th><th>Answers</th></tr>
  <tr><td>Lot</td><td>unit cost with the fee in it, open quantity</td><td>nothing, it is a record</td></tr>
  <tr><td>Holding</td><td>open lots, open quantity, open cost, raw buy totals</td><td>can I sell this much, sell it and say what it realized, every average</td></tr>
  <tr><td>Portfolio</td><td>holdings by (user, asset), realized P&amp;L per user, the fee</td><td>the public API, asset checks, fee arithmetic</td></tr>
</table>
<p>The holding is the class doing the work. Every query is a question about
one user's position in one asset, except P&amp;L, which spans assets and so
lives on the portfolio.</p>

<h3>The code that carries the idea</h3>
<pre><code>def sell(self, quantity, net_price):          # on Holding
    realized = Decimal(0)
    left = quantity
    while left &gt; 0:
        lot = self._lots[0]
        taken = min(lot.quantity, left)
        realized += (net_price - lot.unit_cost) * taken
        self._open_cost -= lot.unit_cost * taken
        lot.quantity -= taken
        left -= taken
        if lot.quantity == 0:
            self._lots.popleft()
    self._quantity -= quantity
    return realized


def money(value):
    rounded = value.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
    if rounded == 0:
        rounded = abs(rounded)                  # Decimal keeps the sign of -0.00
    return format(rounded, "f")</code></pre>
<ul>
  <li>The portfolio checks <code>can_sell</code> before calling <code>sell</code>, so a rejected sell never touches a lot.</li>
  <li>The fee is applied once, when the lot is created or the sell price is computed. Dividing by 10000 only shifts digits, so it stays exact.</li>
  <li>Averages divide in a high-precision context with truncation, then round half up. Truncation never crosses an x.xx5 boundary, so there is no double rounding.</li>
  <li>Python's Decimal defaults to 28 significant digits and rounds silently past that. The reference raises the precision to 100.</li>
</ul>

<h3>Complexity</h3>
<ul>
  <li><code>buy</code>: O(1).</li>
  <li><code>sell</code>: O(1) amortized. Each lot is pushed once and popped at most once, plus one partial lot per sell.</li>
  <li><code>avg_buy_price</code>, <code>position</code>, <code>realized_pnl</code>, <code>avg_cost</code>: O(1) with running totals.</li>
  <li>Replaying the trade history on every sell or query is O(n) each and O(n^2) overall. On the 20,000 command tests that is tens of seconds.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Floats anywhere, including <code>Decimal(0.1)</code> built from a float.</li>
  <li>Python's <code>round()</code> or the default quantize, which round half to even.</li>
  <li>Returning <code>"-0.00"</code> for a tiny loss.</li>
  <li><code>str(Decimal("100").normalize())</code>, which is <code>"1E+2"</code>.</li>
  <li>Consuming lots before checking the sell is covered, so a rejected sell still changes state.</li>
  <li>Checking the quantity before the asset, which reports <code>insufficient DOGE</code> instead of <code>unsupported asset DOGE</code>.</li>
  <li>Recomputing a lot's cost from the current fee instead of the fee when it was bought.</li>
  <li>Letting the fee leak into <code>avg_buy_price</code>, which stays on raw prices.</li>
</ul>

<h3>Follow-ups the interviewer will reach for</h3>
<ul>
  <li><strong>LIFO or average cost accounting.</strong> Pop from the other end, or keep only a quantity and a total cost.</li>
  <li><strong>Unrealized P&amp;L.</strong> Given a mark price, it is mark * open quantity - open cost.</li>
  <li><strong>Pairs other than USD.</strong> An <code>ETHBTC</code> trade moves two balances, and P&amp;L needs a dollar price for both legs.</li>
  <li><strong>Maker and taker fees.</strong> Two rates, chosen by whether the order added or took liquidity.</li>
  <li><strong>Persistence.</strong> An append-only trade log that can be replayed to rebuild every holding.</li>
</ul>
`,
  classMap: {
    nodes: [
      {
        name: 'Portfolio',
        owns: ['holdings by user and asset', 'realized P&L per user', 'the current fee'],
        answers: ['is this asset supported', 'what has this user realized'],
      },
      {
        name: 'Holding',
        owns: ['open lots, oldest first', 'open quantity and open cost', 'raw buy totals'],
        answers: ['can I sell this much', 'what are my averages'],
      },
      {
        name: 'Lot',
        owns: ['unit cost with the fee in it', 'open quantity'],
        answers: ['nothing, it is a record'],
      },
    ],
    edges: [
      { from: 'Portfolio', to: 'Holding', label: 'owns n' },
      { from: 'Holding', to: 'Lot', label: 'owns n' },
    ],
    flows: {
      buy: ['Portfolio', 'Holding', 'Lot'],
      sell: ['Portfolio', 'Holding', 'Lot'],
      avg_buy_price: ['Portfolio', 'Holding'],
      position: ['Portfolio', 'Holding'],
      avg_cost: ['Portfolio', 'Holding'],
    },
  },
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  loadTests: () =>
    import('./gemini-portfolio-pnl.tests.json').then((module) => module.default as TestCase[]),
}
