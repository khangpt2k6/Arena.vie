import type { Problem, TestCase } from '../types'
import referencePython from './money-value-object.reference.py?raw'
import runnerPython from './money-value-object.runner.py?raw'
import starterPython from './money-value-object.starter.py?raw'

const description = `
<p>Design an immutable <code>Money</code> value object. It holds an amount and a currency, it never changes after it is built, and every operation returns a new one.</p>

<p>Implement the <code>Money</code> class:</p>
<pre><code>Money(amount: int, currency: str)
amount: int                                # read only property
currency: str                              # read only property
def plus(self, other: Money) -> Money
def minus(self, other: Money) -> Money
def times(self, factor: int) -> Money
def negate(self) -> Money
def split(self, ways: int) -> list[Money]
def is_zero(self) -> bool
def compare(self, other: Money) -> int
def format(self) -> str</code></pre>
<ul>
  <li><code>Money(amount, currency)</code> takes whole cents and a three letter code. The code is stored uppercase, so <code>'usd'</code> and <code>'USD'</code> are the same currency.</li>
  <li><code>amount</code> and <code>currency</code> are read only properties, read as <code>money.amount</code> with no brackets.</li>
  <li><code>plus(other)</code> and <code>minus(other)</code> return a new Money. Neither operand is changed.</li>
  <li><code>times(factor)</code> multiplies by a whole number, which may be <code>0</code> or negative.</li>
  <li><code>negate()</code> returns the same amount with the opposite sign.</li>
  <li><code>split(ways)</code> divides the amount into that many parts that add up to the original exactly. Leftover cents go one each to the parts at the front.</li>
  <li><code>is_zero()</code> returns whether the amount is <code>0</code>.</li>
  <li><code>compare(other)</code> returns <code>-1</code>, <code>0</code> or <code>1</code>.</li>
  <li><code>format()</code> returns the code, a space, then the amount in major units with exactly two decimals, such as <code>'USD 12.34'</code>.</li>
  <li><code>__eq__</code> and <code>__hash__</code> make two Money objects with the same amount and the same currency one value, so a Money can be a dictionary key.</li>
</ul>

<h3>Validation</h3>
<ul>
  <li>An amount that is not a whole number: <code>ValueError('amount must be whole cents')</code>.</li>
  <li>A code that is not three letters: <code>ValueError('bad currency: usdd')</code>.</li>
  <li><code>plus</code>, <code>minus</code> or <code>compare</code> across two currencies: <code>ValueError('currency mismatch: USD and EUR')</code>.</li>
  <li><code>split</code> into zero or fewer ways: <code>ValueError('ways must be positive')</code>.</li>
</ul>

<h3>Immutability</h3>
<p>Writing to an instance after construction must not quietly succeed. Either refuse the write or expose no way to make one. The amount a Money reports has to be the amount it was built with, for as long as it exists.</p>
<p>The equality contract depends on that. A value used as a dictionary key must hash the same every time it is asked.</p>

<h3>Output format</h3>
<pre><code>format -> f'{currency} {whole}.{cents:02d}'</code></pre>

<h3>Constraints</h3>
<ul>
  <li>All money is an <code>int</code> number of cents, so <code>1234</code> is twelve dollars thirty four. There are no floats anywhere in this problem.</li>
  <li>Comparing a Money to something that is not a Money returns <code>False</code> rather than raising.</li>
  <li>A negative amount is ordinary, and <code>format</code> puts the sign in front of the digits, as in <code>'USD -12.34'</code>.</li>
</ul>
`

export const moneyValueObject: Problem = {
  slug: 'money-value-object',
  title: 'Money Value Object',
  difficulty: 'Easy',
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
    if not isinstance(amount, int) or isinstance(amount, bool):
        raise ValueError('amount must be whole cents')
    code = str(currency).upper()
    if len(code) != 3 or not code.isalpha():
        raise ValueError('bad currency: ' + str(currency))</code></pre>
<ul>
  <li>Once this passes, every method can assume it holds a legal amount of a legal currency. No method re-checks, and there is no path that produces a broken Money.</li>
  <li>The <code>isinstance(amount, bool)</code> guard is there because <code>True</code> is an <code>int</code> in Python, and <code>Money(True, 'USD')</code> would otherwise be one cent.</li>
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

<h3>Follow ups the interviewer will reach for</h3>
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
