import type { Problem, TestCase } from '../types'
import referencePython from './money-value-object.reference.py?raw'
import runnerPython from './money-value-object.runner.py?raw'
import starterPython from './money-value-object.starter.py?raw'

const description = `
<h3>The idea</h3>
<p>Code that handles money should never keep it in a float. In floating point,
<code>0.1 + 0.2</code> is not <code>0.3</code>, and a bank cannot lose a cent
that way. So you build a small <code>Money</code> class instead. A Money holds a
whole number of cents and a currency code, like <code>1234</code> and
<code>"USD"</code> for 12.34 dollars. Once it is built it never changes. Every
operation hands back a new Money.</p>

<p>This problem has two parts, like the real interview. Part 1 is the basic
Money class. Part 2 is the follow-up the interviewer asks next, and it opens
once Part 1 passes.</p>

<pre><code>class Money:
    def __init__(self, amount, currency)
    @property
    def amount(self) -&gt; int
    @property
    def currency(self) -&gt; str
    def plus(self, other) -&gt; Money
    def minus(self, other) -&gt; Money
    def times(self, factor) -&gt; Money
    def negate(self) -&gt; Money
    def is_zero(self) -&gt; bool
    def compare(self, other) -&gt; int
    def format(self) -&gt; str
    def __eq__(self, other) -&gt; bool
    def __hash__(self) -&gt; int</code></pre>

<h3>Amounts and currencies</h3>
<ul>
  <li>An amount is an <code>int</code> number of cents. <code>1234</code> means 12.34. Zero and negative amounts are allowed.</li>
  <li>A currency is a three letter code, stored uppercase. <code>"usd"</code>, <code>"UsD"</code> and <code>"USD"</code> are the same currency.</li>
</ul>

<h3>Rules for every part</h3>
<ul>
  <li>A Money never changes. Assigning to <code>amount</code> or <code>currency</code> on an existing Money raises <code>AttributeError</code>.</li>
  <li>No method changes <code>self</code> or <code>other</code>. Every operation builds and returns a new Money.</li>
  <li>Every amount and <code>factor</code> is an <code>int</code>. There are no floats anywhere.</li>
  <li><code>other</code> is always a Money for <code>plus</code>, <code>minus</code> and <code>compare</code>.</li>
  <li>The tests check the formatted result of every operation and the exact message of every <code>ValueError</code>.</li>
</ul>
`

export const moneyValueObject: Problem = {
  slug: 'money-value-object',
  title: 'Money Value Object',
  difficulty: 'Easy',
  budgetMinutes: 25,
  category: 'classic',
  group: 'invariants',
  topics: ['Value object', 'Immutability', 'Integer money', 'Equality'],
  oopFocus: [
    'Make an object that is defined by its value, not its identity',
    'Refuse a state that should never exist, at construction',
    'Return new values instead of editing in place',
  ],
  summary:
    'Build an immutable Money in whole cents with arithmetic, comparison and equality, then split a bill so not a single cent goes missing.',
  description,
  levels: [
    {
      level: 1,
      minutes: 15,
      title: 'The Money class',
      goal: 'Build, add, compare, format',
      description: 'An immutable Money with arithmetic, comparison, formatting and equality.',
      statement: `
<h3>Part 1: the Money class</h3>
<p>Build the class. Every method here has an exact answer in whole cents.</p>

<h3>Money(amount, currency)</h3>
<ul>
  <li>Store <code>amount</code> as given, and <code>currency</code> in uppercase.</li>
  <li>If the uppercased code is not exactly three letters, raise
  <code>ValueError("bad currency: &lt;currency&gt;")</code> with the argument
  as it was passed. <code>Money(100, "usdd")</code> raises
  <code>ValueError("bad currency: usdd")</code>, and <code>Money(100, "U5D")</code>
  raises <code>ValueError("bad currency: U5D")</code>.</li>
</ul>

<h3>amount and currency</h3>
<p>Read only properties, read as <code>money.amount</code> with no parentheses.
<code>amount</code> gives the cents and <code>currency</code> gives the
uppercase code.</p>

<h3>plus(other) and minus(other)</h3>
<ul>
  <li>Return a new Money in the same currency with
  <code>self.amount + other.amount</code> or
  <code>self.amount - other.amount</code>. The result can be negative.</li>
  <li>If the currencies differ, raise
  <code>ValueError("currency mismatch: &lt;self currency&gt; and &lt;other currency&gt;")</code>,
  your own currency first. <code>Money(100, "EUR").plus(Money(100, "USD"))</code>
  raises <code>ValueError("currency mismatch: EUR and USD")</code>.</li>
</ul>

<h3>times(factor) and negate()</h3>
<ul>
  <li><code>times</code> returns <code>self.amount * factor</code> in the same currency. The factor can be 0 or negative.</li>
  <li><code>negate</code> returns <code>-self.amount</code> in the same currency. Negating zero gives zero.</li>
</ul>

<h3>is_zero() and compare(other)</h3>
<ul>
  <li><code>is_zero</code> returns <code>True</code> when the amount is 0, otherwise <code>False</code>.</li>
  <li><code>compare</code> returns <code>-1</code>, <code>0</code> or
  <code>1</code> when <code>self.amount</code> is smaller, equal or larger.
  Different currencies raise the same error as <code>plus</code>.</li>
</ul>

<h3>format()</h3>
<p>Return <code>"&lt;currency&gt; &lt;sign&gt;&lt;whole&gt;.&lt;cents&gt;"</code>.</p>
<ul>
  <li><code>whole</code> is <code>abs(amount) // 100</code>. <code>cents</code> is <code>abs(amount) % 100</code>, always two digits.</li>
  <li>The sign is <code>-</code> for a negative amount and nothing otherwise. There are no thousands separators.</li>
  <li><code>1234</code> gives <code>"USD 12.34"</code>, <code>0</code> gives
  <code>"USD 0.00"</code>, <code>-5</code> gives <code>"USD -0.05"</code>,
  <code>123456789</code> gives <code>"USD 1234567.89"</code>.</li>
</ul>

<h3>Equality and hashing</h3>
<ul>
  <li><code>a == b</code> is <code>True</code> when both are Money with the same amount and currency. <code>Money(0, "USD")</code> and <code>Money(0, "EUR")</code> are not equal.</li>
  <li><code>a != b</code> is the opposite.</li>
  <li>Comparing a Money with something that is not a Money, like <code>money == "text"</code>, gives <code>False</code> and does not raise.</li>
  <li>Equal Money objects have equal hashes, so they count as one dictionary key.</li>
  <li><code>==</code>, <code>!=</code> and <code>is_zero</code> must return the real bools <code>True</code> and <code>False</code>, not <code>1</code> or <code>0</code>.</li>
</ul>

<h3>Example</h3>
<pre><code>a = Money(1234, "USD")
b = Money(266, "USD")

a.amount               # 1234
a.currency             # "USD"
a.format()             # "USD 12.34"
a.plus(b).format()     # "USD 15.00"
a.minus(b).format()    # "USD 9.68"
a.times(3).format()    # "USD 37.02"
a.negate().format()    # "USD -12.34"
a.is_zero()            # False
a.compare(b)           # 1</code></pre>
`,
    },
    {
      level: 2,
      minutes: 10,
      title: 'Split a bill',
      goal: 'Equal parts, no lost cents',
      description: 'The follow-up: one more method, the first one with no exact answer.',
      statement: `
<h3>Part 2: split a bill</h3>
<p>The interviewer's follow-up: "Three friends share a 10.00 bill. Add a way
to split a Money into equal parts, without losing or making up a single
cent."</p>

<pre><code>def split(self, ways) -&gt; list[Money]</code></pre>

<h3>What changes</h3>
<ul>
  <li><code>split(ways)</code> returns a list of <code>ways</code> Money objects in the same currency.</li>
  <li>The parts must add up to exactly <code>self.amount</code>.</li>
  <li>Every part starts at <code>base = self.amount // ways</code> (floor division).</li>
  <li>That leaves <code>leftover = self.amount - base * ways</code> cents. It is always between 0 and <code>ways - 1</code>.</li>
  <li>The first <code>leftover</code> parts in the list get one extra cent each.</li>
  <li><code>1000</code> split 3 ways is <code>334, 333, 333</code>. <code>-100</code> split 3 ways is <code>-33, -33, -34</code>. <code>3</code> split 7 ways is <code>1, 1, 1, 0, 0, 0, 0</code>.</li>
  <li><code>ways</code> is at least 1. Splitting does not change <code>self</code>.</li>
</ul>

<h3>Why this is harder</h3>
<p>Every Part 1 method had an exact answer in whole cents. Dividing does not:
10.00 split 3 ways is 3.333... each. Round each part on its own and you get
3.33 three times, and a cent goes missing. You have to build the parts so they
add back up to the whole. Negative amounts are the second trap: Python's
<code>//</code> rounds down, toward minus infinity, so <code>-100 // 3</code>
is <code>-34</code>, not <code>-33</code>.</p>

<h3>Example</h3>
<pre><code>bill = Money(1000, "USD")
[p.format() for p in bill.split(3)]    # ["USD 3.34", "USD 3.33", "USD 3.33"]

refund = Money(-100, "USD")
[p.format() for p in refund.split(3)]  # ["USD -0.33", "USD -0.33", "USD -0.34"]

bill.format()                          # "USD 10.00", unchanged</code></pre>
`,
    },
  ],
  hints: [
    'Validate in the constructor and nowhere else. If an object cannot be built wrong, no method has to check again.',
    'Every operation ends in `return Money(...)`. The moment one of them writes to `self`, the equality and the hashing stop being trustworthy.',
    '`__eq__` should return `NotImplemented` for a type it does not know. That is what makes `money == "text"` come back False instead of raising.',
    'Whenever you define `__eq__` you have to define `__hash__` too. Python drops the inherited one, and the object quietly stops working as a key.',
    'Part 2: build the parts from the whole. Floor division gives the base, and the leftover cents go out one at a time from the front. Floor division leaves a leftover that is never negative, so the same formula works for negative amounts.',
  ],
  editorial: `
<h3>Part 1: a value object</h3>
<p>Money is a <strong>value object</strong>: it is defined by what it holds,
not by which instance it is. Two Money objects holding 1000 USD are
interchangeable, the way two <code>5</code>s are. A bank account is the
opposite, an <strong>entity</strong>: it keeps its identity while its balance
changes. Getting that difference right is most of the marks. Everything else
follows from it: no setters, operations return new objects, equality compares
fields, and validation happens once, at construction.</p>

<pre><code>def __init__(self, amount, currency):
    code = str(currency).upper()
    if len(code) != 3 or not code.isalpha():
        raise ValueError('bad currency: ' + str(currency))
    object.__setattr__(self, '_amount', amount)
    object.__setattr__(self, '_currency', code)

def __setattr__(self, name, value):
    raise AttributeError('Money is immutable')</code></pre>

<ul>
  <li>Once the constructor passes, every method can trust it holds a legal currency. No method checks again.</li>
  <li>Uppercasing here, not later in a comparison, means <code>"usd"</code> and <code>"USD"</code> can never be two currencies.</li>
  <li>Blocking <code>__setattr__</code> makes the object truly read only. The constructor writes through <code>object.__setattr__</code> to get past its own guard.</li>
</ul>

<pre><code>def __eq__(self, other):
    if not isinstance(other, Money):
        return NotImplemented
    return self._amount == other.amount and self._currency == other.currency

def __hash__(self):
    return hash((self._amount, self._currency))</code></pre>

<ul>
  <li><code>NotImplemented</code> is not <code>False</code>. It lets Python ask the other side, then fall back to identity, so <code>money == "text"</code> is <code>False</code> and does not raise.</li>
  <li>Defining <code>__eq__</code> sets <code>__hash__</code> to <code>None</code> unless you define it too. Then the first use as a dictionary key raises <code>TypeError</code>.</li>
  <li>Equal objects must hash the same. Hashing the same tuple that equality compares keeps that true for free.</li>
</ul>

<p>Common traps: storing a float, mutating <code>self</code> in <code>plus</code>
to save an object, forgetting <code>__hash__</code>, and comparing currencies
without normalising case.</p>

<h3>Part 2: split without losing a cent</h3>
<p>Division is the first operation without an exact answer in cents, which is
why it is the follow-up. The fix is to build the parts from the whole rather
than round each one.</p>

<pre><code>def split(self, ways):
    base = self._amount // ways
    leftover = self._amount - base * ways
    return [Money(base + (1 if i &lt; leftover else 0), self._currency)
            for i in range(ways)]</code></pre>

<ul>
  <li>The parts add back up by construction, not by luck.</li>
  <li>Python's <code>//</code> rounds down, so for <code>-100</code> split 3 ways the base is <code>-34</code> and the leftover is <code>2</code>, giving <code>-33, -33, -34</code>. One formula, both signs.</li>
  <li>Compare with <code>round(amount / ways)</code> per part. For <code>1000</code> split 3 ways that gives 333 three times and loses a cent.</li>
  <li>It returns new Money objects and leaves <code>self</code> alone, like every other operation.</li>
</ul>

<p>Cost: every Part 1 method is O(1). <code>split(n)</code> is O(n), because it
returns n objects.</p>

<h3>What else they might ask</h3>
<ul>
  <li><strong>Allocation by ratio.</strong> Split 0.05 as 70% and 30%. The same never-lose-a-cent idea, with a weighted base per part.</li>
  <li><strong>Currencies with other decimals.</strong> JPY has no cents and KWD has three decimals. The scale belongs to the currency, which becomes a second value object.</li>
  <li><strong>Conversion.</strong> An exchange rate is a value object too, and it needs a timestamp. Keep it off Money.</li>
  <li><strong>Operator overloading.</strong> <code>__add__</code> and <code>__lt__</code> would read like arithmetic. Named methods keep the currency check obvious at the call site.</li>
  <li><strong>Database storage.</strong> Cents in a <code>bigint</code> and the code in a <code>char(3)</code>, never a float.</li>
</ul>
`,
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  loadTests: () =>
    import('./money-value-object.tests.json').then((module) => module.default as TestCase[]),
}
