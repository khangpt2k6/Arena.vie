import type { Problem, TestCase } from '../types'
import referencePython from './money-value-object.reference.py?raw'
import runnerPython from './money-value-object.runner.py?raw'
import starterPython from './money-value-object.starter.py?raw'

const description = `
<h3>Objective</h3>
<p>Implement an immutable <code>Money</code> value object. A Money holds an
amount in whole cents and a currency code. It never changes after it is built,
and every operation returns a new Money.</p>

<p>Implement the following class:</p>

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
    def split(self, ways) -&gt; list[Money]
    def is_zero(self) -&gt; bool
    def compare(self, other) -&gt; int
    def format(self) -&gt; str
    def __eq__(self, other) -&gt; bool
    def __hash__(self) -&gt; int</code></pre>

<h3>Amounts and currencies</h3>
<p>An amount is an <code>int</code> number of cents. <code>1234</code> means
12.34 in major units. Negative amounts and zero are allowed.</p>
<p>A currency is a three letter code. It is stored uppercase, so
<code>"usd"</code>, <code>"UsD"</code> and <code>"USD"</code> are the same
currency.</p>

<h3>Immutability</h3>
<ul>
  <li>Assigning to <code>amount</code> or <code>currency</code> on an existing Money raises <code>AttributeError</code>.</li>
  <li>No method changes <code>self</code> or <code>other</code>. Every operation builds and returns a new Money.</li>
  <li>A Money reports the same amount and currency for as long as it exists.</li>
</ul>

<h3>Money(amount, currency)</h3>
<p>Build a Money.</p>
<p>Requirements:</p>
<ul>
  <li>Store <code>amount</code> as given.</li>
  <li>Store <code>currency</code> converted to uppercase.</li>
  <li>If the uppercased code is not exactly three letters, raise <code>ValueError("bad currency: &lt;currency&gt;")</code>, where <code>&lt;currency&gt;</code> is the argument as it was passed. For example <code>Money(100, "usdd")</code> raises <code>ValueError("bad currency: usdd")</code>, and <code>Money(100, "U5D")</code> raises <code>ValueError("bad currency: U5D")</code>.</li>
</ul>

<h3>Money.amount and Money.currency</h3>
<ul>
  <li><code>amount</code> returns the amount in cents.</li>
  <li><code>currency</code> returns the uppercase code.</li>
  <li>Both are read only properties, read as <code>money.amount</code> with no parentheses.</li>
</ul>

<h3>Money.plus(other) and Money.minus(other)</h3>
<p>Return a new Money in the same currency.</p>
<p>Requirements:</p>
<ul>
  <li><code>plus</code> returns the amount <code>self.amount + other.amount</code>.</li>
  <li><code>minus</code> returns the amount <code>self.amount - other.amount</code>. The result can be negative.</li>
  <li>If the two currencies differ, raise <code>ValueError("currency mismatch: &lt;self currency&gt; and &lt;other currency&gt;")</code>. The receiver's currency comes first: <code>Money(100, "EUR").plus(Money(100, "USD"))</code> raises <code>ValueError("currency mismatch: EUR and USD")</code>.</li>
</ul>

<h3>Money.times(factor)</h3>
<p>Return a new Money with the amount <code>self.amount * factor</code> in the
same currency.</p>
<p>Requirements:</p>
<ul>
  <li><code>factor</code> can be <code>0</code> or negative.</li>
</ul>

<h3>Money.negate()</h3>
<p>Return a new Money with the amount <code>-self.amount</code> in the same
currency. Negating zero gives zero.</p>

<h3>Money.split(ways)</h3>
<p>Return a list of <code>ways</code> Money objects in the same currency whose
amounts add up to exactly <code>self.amount</code>.</p>
<p>Requirements:</p>
<ul>
  <li>Every part starts with <code>base = self.amount // ways</code> (floor division).</li>
  <li>The leftover is <code>self.amount - base * ways</code>. It is always between <code>0</code> and <code>ways - 1</code>.</li>
  <li>The first <code>leftover</code> parts in the list get one extra cent each.</li>
  <li><code>1234</code> split 3 ways gives <code>412, 411, 411</code>.</li>
  <li><code>-100</code> split 3 ways gives <code>-33, -33, -34</code>.</li>
  <li><code>3</code> split 7 ways gives <code>1, 1, 1, 0, 0, 0, 0</code>.</li>
</ul>

<h3>Money.is_zero()</h3>
<p>Return <code>True</code> if the amount is <code>0</code>, otherwise
<code>False</code>.</p>

<h3>Money.compare(other)</h3>
<p>Compare the two amounts.</p>
<p>Requirements:</p>
<ul>
  <li>Return <code>-1</code> if <code>self.amount</code> is smaller, <code>0</code> if the amounts are equal, <code>1</code> if <code>self.amount</code> is larger.</li>
  <li>If the two currencies differ, raise the same <code>ValueError</code> as <code>plus</code>, with the receiver's currency first.</li>
</ul>

<h3>Money.format()</h3>
<p>Return the currency, a space, then the amount in major units with exactly
two decimals.</p>
<p>Requirements:</p>
<ul>
  <li>The format is <code>&lt;currency&gt; &lt;sign&gt;&lt;whole&gt;.&lt;cents&gt;</code>, where <code>whole</code> is <code>abs(amount) // 100</code> and <code>cents</code> is <code>abs(amount) % 100</code> padded to two digits.</li>
  <li>The sign is <code>-</code> for a negative amount and empty otherwise.</li>
  <li>There are no thousands separators.</li>
  <li>Examples: <code>1234</code> gives <code>"USD 12.34"</code>, <code>0</code> gives <code>"USD 0.00"</code>, <code>-5</code> gives <code>"USD -0.05"</code>, <code>123456789</code> gives <code>"USD 1234567.89"</code>.</li>
</ul>

<h3>Equality and hashing</h3>
<ul>
  <li><code>a == b</code> is <code>True</code> when both are Money with the same amount and the same currency, otherwise <code>False</code>. <code>Money(0, "USD")</code> and <code>Money(0, "EUR")</code> are not equal.</li>
  <li><code>a != b</code> is the opposite of <code>a == b</code>.</li>
  <li>Comparing a Money with a value that is not a Money, for example <code>money == "text"</code>, gives <code>False</code> and does not raise.</li>
  <li>Equal Money objects have equal hashes, so equal values are the same dictionary key.</li>
</ul>

<h3>Constraints</h3>
<ul>
  <li><code>amount</code> and <code>factor</code> are <code>int</code>. There are no floats.</li>
  <li><code>ways</code> is at least 1.</li>
  <li><code>currency</code> is a string.</li>
  <li><code>other</code> is always a Money for <code>plus</code>, <code>minus</code> and <code>compare</code>.</li>
</ul>

<h3>Important</h3>
<p>The tests verify:</p>
<ol>
  <li>The formatted result of every operation, and the <code>amount</code> and <code>currency</code> read back</li>
  <li>The exact <code>ValueError</code> messages</li>
  <li>That <code>==</code>, <code>!=</code> and <code>is_zero</code> give the bools <code>True</code> and <code>False</code>, not <code>1</code>, <code>0</code> or another truthy value</li>
  <li>That assigning to <code>amount</code> raises <code>AttributeError</code></li>
  <li>That equal Money objects count as one dictionary key</li>
</ol>
<p>Defining <code>__eq__</code> without <code>__hash__</code> makes the class
unhashable in Python, so using a Money as a dictionary key raises
<code>TypeError</code>.</p>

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
a.split(3)             # amounts 412, 411, 411: "USD 4.12", "USD 4.11", "USD 4.11"
a.is_zero()            # False
a.compare(b)           # 1</code></pre>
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
    'Build an immutable Money value object in integer cents, with arithmetic that returns new values and equality that makes it usable as a key.',
  description,
  levels: [],
  hints: [
    'Validate in the constructor and nowhere else. If an object cannot be built wrong, no method has to check again.',
    'Every operation ends in `return Money(...)`. The moment one of them writes to `self`, the equality and the hashing stop being trustworthy.',
    'For `split`, floor division leaves a leftover that is never negative, so one formula handles negative amounts as well as positive ones.',
    '`__eq__` should return `NotImplemented` for a type it does not know, which is what makes `money == "text"` come back False rather than raising.',
    'Whenever you define `__eq__` you have to define `__hash__` too. Python drops the inherited one, and the object silently stops working as a key.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Is money a float?</strong> No, and this is the first thing to say out loud. <code>0.1 + 0.2</code> is not <code>0.3</code>, and a ledger that drifts by a cent is a bug you cannot find later. Integer cents, always.</li>
  <li><strong>What happens when currencies differ?</strong> It raises. Ask, because the alternative, converting, needs a rate and a time, and that is a different object entirely.</li>
  <li><strong>Should this be mutable?</strong> No. Say why: a value used as a key has to hash the same every time.</li>
  <li><strong>Does splitting have to be exact?</strong> Yes. Losing a cent to rounding is the classic money bug, so the parts must add back up to the whole.</li>
  <li><strong>Is a negative amount legal?</strong> Yes, it is a refund or a debt. Only the currency code and the whole-cents rule are validated.</li>
</ul>

<h3>What kind of problem is this</h3>
<ul>
  <li>A <strong>value object</strong>: something identified by what it holds, not by which instance it is. Two thousand-cent USD objects are interchangeable, in the way two <code>5</code>s are.</li>
  <li>The opposite is an <strong>entity</strong>, which has identity that survives its fields changing. A bank account is an entity; the balance in it is a value.</li>
  <li>Getting that distinction right is most of the marks. Everything else here follows from it: no setters, operations return new objects, equality is by field, and validation is at construction.</li>
</ul>

<h3>Why validation belongs in the constructor</h3>
<pre><code>def __init__(self, amount, currency):
    code = str(currency).upper()
    if len(code) != 3 or not code.isalpha():
        raise ValueError('bad currency: ' + str(currency))</code></pre>
<ul>
  <li>Once this passes, every method can assume it holds a legal amount of a legal currency. No method re-checks, and there is no path that produces a broken Money.</li>
  <li>Normalising the code to uppercase here, rather than in a comparison later, means <code>'usd'</code> and <code>'USD'</code> can never end up as two different currencies in the same ledger.</li>
</ul>

<h3>The split that cannot lose a cent</h3>
<pre><code>base = self._amount // ways
leftover = self._amount - base * ways
return [Money(base + (1 if i < leftover else 0), self._currency)
        for i in range(ways)]</code></pre>
<ul>
  <li>The parts are reconstructed from the whole rather than rounded independently, so they add back up by construction, not by luck.</li>
  <li>Python floors on division, so for <code>-100</code> split three ways the base is <code>-34</code> and the leftover is <code>2</code>, giving <code>-33, -33, -34</code>. One formula, both signs, no special case.</li>
  <li>Compare with <code>round(amount / ways)</code> per part, which for <code>100</code> into three gives <code>33.33</code> each and quietly loses a cent.</li>
</ul>

<h3>Equality and hashing move together</h3>
<pre><code>def __eq__(self, other):
    if not isinstance(other, Money):
        return NotImplemented
    return self._amount == other.amount and self._currency == other.currency

def __hash__(self):
    return hash((self._amount, self._currency))</code></pre>
<ul>
  <li><code>NotImplemented</code> is not <code>False</code>. Returning it hands the question to the other operand, and Python falls back to identity, so <code>money == 'text'</code> is <code>False</code> instead of an error.</li>
  <li>Defining <code>__eq__</code> sets <code>__hash__</code> to <code>None</code> unless you define it too. Miss that and the object is unhashable, which shows up as a <code>TypeError</code> the first time someone uses it as a key.</li>
  <li>The two have to agree: equal objects must hash the same. Hashing the same tuple the equality reads is the cheapest way to keep that true.</li>
</ul>

<h3>Complexity</h3>
<ul>
  <li>Every operation except <code>split</code> is O(1): a comparison and one construction.</li>
  <li><code>split(n)</code> is O(n), because it returns n objects.</li>
  <li>Memory is O(1) per value. <code>__slots__</code> drops the per-instance dictionary, which matters only when you hold millions of them, and is worth mentioning for exactly that reason rather than doing by reflex.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Storing a float, or accepting one. It reads fine in tests with small numbers and drifts in production.</li>
  <li>Defining <code>__eq__</code> and forgetting <code>__hash__</code>, so the value cannot be a key.</li>
  <li>Returning <code>False</code> instead of <code>NotImplemented</code> for an unknown type, which breaks the reflected comparison.</li>
  <li>Mutating <code>self</code> in <code>plus</code> to save an allocation. Now every reference to that value has silently changed.</li>
  <li>Rounding each part of a split independently, so the parts no longer add up.</li>
  <li>Comparing currencies without normalising case, so <code>'usd'</code> and <code>'USD'</code> refuse to add.</li>
</ul>

<h3>Follow-ups the interviewer will reach for</h3>
<ul>
  <li><strong>Currencies with other exponents.</strong> JPY has no minor unit and KWD has three. The scale belongs to the currency, not to Money, which is a second value object.</li>
  <li><strong>Allocation by ratio.</strong> Splitting 100 by weights 1:1:1 has the same never-lose-a-cent requirement as <code>split</code>, and is what a real invoice needs.</li>
  <li><strong>Conversion.</strong> An exchange rate is a value object too, and it needs a timestamp. Putting conversion on Money is what couples a ledger to a rate feed.</li>
  <li><strong>Operator overloading.</strong> <code>__add__</code> and <code>__lt__</code> would let this read like arithmetic. Worth saying you chose named methods so the currency guard is obvious at the call site.</li>
  <li><strong>Database storage.</strong> Cents in a <code>bigint</code> plus the code in a <code>char(3)</code>. Storing a <code>float</code> or a <code>numeric</code> without the code is how the drift gets in.</li>
</ul>
`,
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  loadTests: () =>
    import('./money-value-object.tests.json').then((module) => module.default as TestCase[]),
}
