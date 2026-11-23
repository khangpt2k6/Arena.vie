import type { Problem, TestCase } from '../types'
import referencePython from './vending-machine.reference.py?raw'
import runnerPython from './vending-machine.runner.py?raw'
import starterPython from './vending-machine.starter.py?raw'

const description = `
<h3>Your task</h3>
<p>Build <code>VendingMachine</code>: stock items, take coins, sell an item and
give change, or refund. Money is in cents.</p>
<pre><code>class VendingMachine:
    def __init__(self)
    def restock(self, item, count, price) -&gt; None
    def insert(self, coin) -&gt; int
    def buy(self, item) -&gt; int
    def refund(self) -&gt; int</code></pre>
<p>Part 1 is the main exercise. Part 2 is one follow-up. Say which data each
method touches as you code.</p>
`

export const vendingMachine: Problem = {
  slug: 'vending-machine',
  title: 'Vending Machine',
  difficulty: 'Easy',
  budgetMinutes: 30,
  companies: ['servicenow'],
  category: 'classic',
  group: 'modelling',
  topics: ['Modelling', 'Money', 'Greedy'],
  oopFocus: [
    'Check everything first, then change state, so a failed call changes nothing',
    'Keep one balance and one dict of slots, nothing more',
    'Pay change from what the machine really holds',
  ],
  summary:
    'Stock items, take coins, sell with change, refund. Then the follow-up: change has to come from the coins inside the machine.',
  description,
  source: `
<p>ServiceNow: <a href="https://prachub.com/resources/servicenow-swe-intern-interview-2027-coding-technical-screen-and-timeline" target="_blank" rel="noreferrer">PracHub's SWE intern 2027 article</a>
(August 2026) reports a vending machine design prompt from a recent intern
loop, with no test cases given, and lists the cases to trace by hand: exact
payment, not enough money, sold out, cancel, and no change.
<a href="https://www.glassdoor.co.in/Interview/ServiceNow-Software-Engineer-Internship-Interview-Questions-EI_IE403326.0,10_KO11,39.htm" target="_blank" rel="noreferrer">Glassdoor's ServiceNow internship questions</a>
include "How would you design a vending machine?". No report gives the
methods, so they are this site's own, sized for an intern round where you
code, think and talk at the same time.</p>
`,
  levels: [
    {
      level: 1,
      minutes: 15,
      title: 'Buy and refund',
      goal: 'Slots, a balance, and the checks',
      description: 'Stock, take coins, sell with change, refund.',
      statement: `
<h3>Methods</h3>
<ul>
<li><code>restock(item, count, price)</code>: add <code>count</code> units and set the item's price.</li>
<li><code>insert(coin)</code>: accept 5, 10, 25 or 100 and return the new balance. Any other value raises <code>ValueError('invalid coin')</code>.</li>
<li><code>buy(item)</code>: sell one unit and return the change, <code>balance - price</code>. The balance goes back to 0.</li>
<li><code>refund()</code>: return the whole balance and set it to 0.</li>
</ul>
<h3>When buy fails</h3>
<ul>
<li>No units left (or never stocked): <code>ValueError('sold out')</code>.</li>
<li>Balance below the price: <code>ValueError('need {missing} more')</code>.</li>
<li>Check in that order. A failed call changes nothing, so the customer can add coins or refund.</li>
</ul>
<h3>Example</h3>
<pre><code>m = VendingMachine()
m.restock('cola', 2, 125)
m.insert(100)    # 100
m.buy('cola')    # ValueError('need 25 more')
m.insert(25)     # 125
m.insert(10)     # 135
m.buy('cola')    # 10
m.refund()       # 0</code></pre>
`,
    },
    {
      level: 2,
      minutes: 15,
      title: 'Real change',
      goal: 'Pay change from the coin box',
      description: 'The follow-up: change has to come from coins the machine holds.',
      statement: `
<h3>Follow-up</h3>
<p>Change does not appear from nowhere. The constructor may now get the coins
the machine starts with, like <code>{100: 0, 25: 2, 10: 1, 5: 0}</code>.
Without it, change stays unlimited, as in Part 1.</p>
<ul>
<li>Inserted coins go into the box right away. <code>refund()</code> gives back the coins the customer inserted.</li>
<li>Pay change largest coin first: as many 100s as fit and the box has, then 25s, 10s, 5s.</li>
<li>If that cannot pay the exact change, raise <code>ValueError('exact change only')</code> and change nothing.</li>
</ul>
<p>Why this is harder: in Part 1, change was just a number. Now a sale can
fail after the money checks pass, so work out the coins before you take
anything.</p>
<h3>Example</h3>
<pre><code>m = VendingMachine({100: 0, 25: 0, 10: 1, 5: 1})
m.restock('tea', 3, 60)
m.insert(100)    # 100
m.buy('tea')     # ValueError('exact change only'): 40 needs 25s
m.refund()       # 100</code></pre>
`,
    },
  ],
  hints: [
    'Part 1: a dict from item to [count, price] and an int balance are all the state you need.',
    'In buy, run both checks before you touch anything. Then take one unit, work out the change and reset the balance.',
    'Part 2: write a helper that plans the change: for each coin from largest, take min(amount // coin, coins in the box). If something is left over, raise before you remove any coin.',
    'Part 2: keep the coins of the current customer in a list, so refund can take exactly those out of the box.',
  ],
  editorial: `
<h3>Part 1: check, then change</h3>
<pre><code>def buy(self, item):
    count, price = self._slots.get(item, (0, 0))
    if count == 0:
        raise ValueError('sold out')
    if self._balance &lt; price:
        raise ValueError('need %d more' % (price - self._balance))
    change = self._balance - price
    self._slots[item][0] -= 1
    self._balance = 0
    return change</code></pre>
<p>All the checks come before the first write, so a failed buy leaves the
machine as it was. That one rule answers most interviewer questions here.</p>

<h3>Part 2: plan the coins first</h3>
<pre><code>def _pay_out(self, amount):
    plan = {}
    for coin in (100, 25, 10, 5):
        plan[coin] = min(amount // coin, self._box.get(coin, 0))
        amount -= plan[coin] * coin
    if amount:
        raise ValueError('exact change only')
    for coin, used in plan.items():
        self._box[coin] -= used</code></pre>
<p>Call it in <code>buy</code> before the item count goes down. Largest
first can miss a way to pay (30 from one 25 and three 10s), and real
machines accept that. If the interviewer asks for the best possible answer,
that is a small knapsack over the coin counts. Say it, do not code it.</p>

<h3>Talk about, do not code</h3>
<ul>
  <li>States (idle, has money) as classes: the State pattern. Mention it if asked; it is not needed for this size.</li>
  <li>Two customers at once, a card reader, an admin restock screen.</li>
</ul>
`,
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  loadTests: () =>
    import('./vending-machine.tests.json').then((module) => module.default as TestCase[]),
}
