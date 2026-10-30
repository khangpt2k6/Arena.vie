import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './rippling-expense-rules.leetcode.json'
import referenceJavaScript from './rippling-expense-rules.reference.js?raw'
import referencePython from './rippling-expense-rules.reference.py?raw'
import starterJavaScript from './rippling-expense-rules.starter.js?raw'
import starterPython from './rippling-expense-rules.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>Employees pay with corporate cards, and managers set spending policies on
those cards. You are given a policy and a list of expenses.</p>
<p>Implement <code>evaluateRules(rules, expenses)</code>. Return the violations
of the policy. Each level adds new kinds of rules.</p>

<p>Each expense is a list of six strings:</p>
<pre><code>[expense_id, trip_id, amount_usd, expense_type, vendor_type, vendor_name]
["003", "002", "153.00", "meals", "restaurant", "Olive Yurt"]</code></pre>
<ul>
  <li><code>amount_usd</code> is a non-negative decimal with at most two decimal places: <code>"49.99"</code>, <code>"120"</code>, <code>"0.1"</code>. <code>"0.1"</code> and <code>"0.10"</code> are the same amount. Amounts must be compared exactly, with no floating point error.</li>
  <li>Every other field matches exactly and is case sensitive: <code>"Staples"</code> and <code>"staples"</code> are different vendors.</li>
  <li><code>expense_id</code> is unique within a call.</li>
</ul>

<p>A <strong>policy</strong> is a list of rules. Each rule is a list of
strings. The first item names the kind of rule, and the other items are its
arguments, for example <code>["max_expense", "250"]</code>.</p>
<ul>
  <li>A rule's <strong>index</strong> is its position in <code>rules</code>, starting at 0.</li>
  <li>A <strong>limit</strong> is an amount in the same format as <code>amount_usd</code>. Only an amount strictly greater than the limit is a violation.</li>
</ul>

<p>The output is a list of strings, but the design matters too. More kinds of
rules are planned, and rules will later be created through an API. Adding a
kind of rule should mean adding code, not editing a chain of branches.</p>
`

const source = `
<p>A Rippling phone screen posted several times on LeetCode Discuss. The
fullest prompt is from December 2025 (a phone screen, labelled LLD): a rules
engine for corporate cards, <code>evaluateRules(rules, expenses)</code> over
expenses given as string to string maps with the six fields used here, the
return type left to the candidate, and a note to plan for flexibility because
more rule types, and rules created through an API, would follow. Its starting
policy is the one in the first example: no restaurant expense over 75, no
airfare, no entertainment, nothing over 250.</p>
<p>An L7 senior backend candidate got the same prompt as a screening round in
September 2025, with a follow-up part. A June 2025 report says the interviewer
cared most about how the rules were defined and about a response a client
could read, and wanted production ready code. The expense rows in the examples
come from that report.</p>
<p>Reported for senior and SWE II level loops. It has not been confirmed for US
intern loops. Here the rules arrive as lists of strings and the answer is a
list of strings so that it can be judged. The editorial shows the shape
interviewers are looking for.</p>
`

export const ripplingExpenseRules: Problem = {
  slug: 'rippling-expense-rules',
  title: 'Expense Policy Rules',
  difficulty: 'Medium',
  budgetMinutes: 40,
  companies: ['rippling'],
  category: 'classic',
  group: 'pluggable',
  topics: ['Rules engine', 'Polymorphism', 'Registry', 'Exact money'],
  oopFocus: [
    'One small class per kind of rule behind a shared interface',
    'A registry from rule name to constructor instead of a chain of branches',
    'Money in integer cents, never in floats',
  ],
  summary:
    'Flag the expenses that break a manager\'s card policy: bans and caps per expense, then limits on whole trips, with exact money and a design that takes new rules without edits.',
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 20,
      title: 'Rules on one expense',
      goal: 'Bans and caps judged one expense at a time',
      description: 'Flag every expense that breaks a ban or a cap.',
      statement: `
<p>Implement <code>evaluateRules(rules, expenses)</code> for six kinds of
rule. Each rule is checked against one expense at a time. An expense violates a
rule when:</p>
<table>
  <thead><tr><th>Rule</th><th>Violated by an expense whose</th></tr></thead>
  <tbody>
    <tr><td><code>["max_expense", amount]</code></td><td>amount is greater than <code>amount</code></td></tr>
    <tr><td><code>["max_expense_type", expense_type, amount]</code></td><td><code>expense_type</code> matches and amount is greater than <code>amount</code></td></tr>
    <tr><td><code>["max_vendor_type", vendor_type, amount]</code></td><td><code>vendor_type</code> matches and amount is greater than <code>amount</code></td></tr>
    <tr><td><code>["ban_expense_type", expense_type]</code></td><td><code>expense_type</code> matches</td></tr>
    <tr><td><code>["ban_vendor_type", vendor_type]</code></td><td><code>vendor_type</code> matches</td></tr>
    <tr><td><code>["ban_vendor", vendor_name]</code></td><td><code>vendor_name</code> matches</td></tr>
  </tbody>
</table>
<p>Return one string <code>"&lt;expense_id&gt;:&lt;i&gt;"</code> for each
expense and each rule <code>i</code> it violates.</p>
<ul>
  <li>Order by expense, in input order. For one expense, order by rule index.</li>
  <li>One expense can violate several rules.</li>
  <li>Return an empty list if there are no violations.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>0 &lt;= rules.length &lt;= 50</code> and <code>0 &lt;= expenses.length &lt;= 10<sup>3</sup></code>.</li>
  <li>Every rule is one of the six above, with its arguments.</li>
  <li>Amounts and limits match <code>\\d+(\\.\\d{1,2})?</code> and are at most <code>1000000</code>.</li>
  <li>Every other string is non-empty printable ASCII without a <code>:</code>.</li>
</ul>
`,
    },
    {
      level: 2,
      minutes: 20,
      title: 'Rules on whole trips',
      goal: 'Limits on the sum of a trip, reported after the expenses',
      description: 'Add limits on what a whole trip spends.',
      statement: `
<p>Rules can now limit whole trips. A <strong>trip</strong> is every expense
with the same <code>trip_id</code>. Two new kinds of rule are checked against
all the expenses of one trip together:</p>
<table>
  <thead><tr><th>Rule</th><th>Violated by a trip whose</th></tr></thead>
  <tbody>
    <tr><td><code>["max_trip_total", amount]</code></td><td>expenses sum to more than <code>amount</code></td></tr>
    <tr><td><code>["max_trip_type_total", expense_type, amount]</code></td><td>expenses of that <code>expense_type</code> sum to more than <code>amount</code>. A trip with none of them sums to 0.</td></tr>
  </tbody>
</table>
<p>For each trip and each trip rule <code>i</code> it violates, add
<code>"trip:&lt;trip_id&gt;:&lt;i&gt;"</code>.</p>
<ul>
  <li>All level 1 rules still apply. One policy can mix both kinds of rule.</li>
  <li>Trip violations come after all expense violations.</li>
  <li>Order trip violations by trip, in the order each trip first appears in <code>expenses</code>, then by rule index.</li>
  <li>Sums are exact: <code>"0.1"</code> plus <code>"0.2"</code> is exactly <code>0.30</code>, so it does not go over a limit of <code>"0.3"</code>.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>The level 1 constraints still hold, with these two kinds of rule added.</li>
</ul>
<p><strong>Follow-up:</strong> how would your design support another
aggregate rule, such as a monthly limit per employee, without changing
<code>evaluateRules</code>? What should a client of the API get back instead of
a string?</p>
`,
    },
  ],
  hints: [
    'Turn every amount into integer cents once: split on the dot and pad the fraction to two digits. "0.1" is 10 cents, not 1. Then every comparison is on integers.',
    'Bans and caps differ only in which field they look at and the value they want, so two small classes with a shared flags_expense(expense) method cover all six kinds.',
    'Map each rule name to a function that builds its object from the rest of the strings. evaluateRules then builds the policy with one lookup per rule and never switches on names.',
    'Loop over the expenses on the outside and the rules on the inside, and the output comes out in the required order with no sort.',
    'For trips, group the expenses in a dict keyed by trip_id. A dict keeps insertion order, so the trips come out in order of first appearance.',
    'Give the base rule a second method, flags_trip(expenses), that returns false. Only the trip rules override it, so the evaluation loop needs no type checks.',
  ],
  editorial: `
<p>The function itself is a double loop. The round is graded on what sits
around it: whether money is exact, whether the return value is something a
client can use, and whether a new kind of rule can be added without editing
the loop. The prompt says outright that more rule types are coming, which is
the cue to design for it.</p>

<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>What comes back?</strong> The prompt leaves it to you, and interviewers want the question asked. A good answer is a list of violations, each with what was flagged (an expense or a trip), its id, the rule's id and a readable message. This judge uses <code>"expense_id:rule"</code> strings so it can compare them.</li>
  <li><strong>Is the limit inclusive?</strong> "Cannot exceed 250" allows 250. Only strictly over violates.</li>
  <li><strong>How is money represented?</strong> As strings, so parse to integer cents (or <code>Decimal</code>) and never to float.</li>
  <li><strong>Is matching case sensitive?</strong> Here yes. In production you would normalise vendor names when the data is stored.</li>
  <li><strong>What about an unknown rule name or a missing field?</strong> Not in these tests. In production fail loudly when the policy is built, not halfway through the evaluation.</li>
</ul>

<h3>The design</h3>
<pre><code>class Rule:
    def flags_expense(self, expense):
        return False

    def flags_trip(self, expenses):
        return False


class Ban(Rule):
    def __init__(self, field, value):
        self._field, self._value = field, value

    def flags_expense(self, expense):
        return expense.fields[self._field] == self._value


class MaxAmount(Rule):
    def __init__(self, limit, field=None, value=''):
        self._limit, self._field, self._value = _cents(limit), field, value

    def flags_expense(self, expense):
        applies = self._field is None or expense.fields[self._field] == self._value
        return applies and expense.cents &gt; self._limit


REGISTRY = {
    'max_expense': lambda limit: MaxAmount(limit),
    'max_vendor_type': lambda kind, limit: MaxAmount(limit, 'vendor_type', kind),
    'ban_vendor': lambda name: Ban('vendor_name', name),
    # ... one line per kind of rule
}</code></pre>
<p>The six kinds of level 1 collapse into two classes, because a ban and a cap
differ only in the field and value they look at. The registry maps a rule name
to how it is built, which is the seam the "rules created through an API"
follow-up needs: the API stores the name and the arguments, and the registry
turns them into objects. A long <code>if kind == 'max_expense' ... elif
...</code> inside the evaluation loop gives the same output and is exactly what
the prompt's warning about new rule types is there to catch.</p>

<h3>Evaluation</h3>
<pre><code>def evaluateRules(self, rules, expenses):
    policy = [REGISTRY[name](*args) for name, *args in rules]
    rows = [Expense(row) for row in expenses]
    flags = ['%s:%d' % (e.fields['expense_id'], i)
             for e in rows
             for i, rule in enumerate(policy) if rule.flags_expense(e)]
    flags += ['trip:%s:%d' % (trip, i)
              for trip, members in _by_trip(rows).items()
              for i, rule in enumerate(policy) if rule.flags_trip(members)]
    return flags</code></pre>
<p>Level 2 adds one class, <code>TripTotal</code>, two registry lines and the
second loop. The base class answers <code>False</code> for whichever scope a
rule does not judge, so neither loop checks types. A dict grouping expenses by
<code>trip_id</code> keeps first appearance order, which is the order the
statement asks for.</p>
<p>Money: <code>whole, _, fraction = amount.partition('.')</code>, then
<code>int(whole) * 100 + int((fraction + '00')[:2])</code>. Padding on the right
is the point: <code>"0.1"</code> is 10 cents.</p>
<p>Complexity is O(E &times; R) for E expenses and R rules: every expense rule
looks at every expense once, and every trip rule looks at every expense once
across all the trips. Memory is O(E + R).</p>

<h3>Common traps</h3>
<ul>
  <li>Parsing amounts as floats. <code>0.1 + 0.2 &gt; 0.3</code> is true in floating point, and the exact-sum case catches it.</li>
  <li>Parsing <code>"0.1"</code> as 1 cent by reading the fraction as an integer without padding it.</li>
  <li>Using <code>&gt;=</code>. An expense of exactly 250 does not exceed 250.</li>
  <li>Looping rules outside and expenses inside, which lists violations by rule rather than by expense.</li>
  <li>Sorting trip ids instead of keeping them in first appearance order.</li>
  <li>One function with a branch per rule name. It passes, and it is the design the interviewer is steering you away from.</li>
</ul>

<h3>Follow-ups interviewers push</h3>
<ul>
  <li><strong>The return type.</strong> A <code>Violation</code> record with a target kind, target id, rule id and message, so a client can show "Expense 004 is airfare, which is not allowed" without parsing strings.</li>
  <li><strong>Rules from an API.</strong> Store the rule name and arguments as JSON, validate them against the registry when the rule is created, and give every rule a stable id instead of a list position.</li>
  <li><strong>Combining conditions.</strong> "Restaurant expenses over 75 on weekends" is an AND of smaller conditions. A composite rule holding a list of conditions grows the language without growing the number of classes.</li>
  <li><strong>New aggregates.</strong> A per employee monthly limit is a trip total with a different grouping key. A general aggregate rule that takes a key function, a filter and a limit covers both.</li>
  <li><strong>Scale.</strong> With thousands of ban rules, index them by field and value in a hash map so each expense costs a few lookups instead of a scan of every rule.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./rippling-expense-rules.tests.json').then((module) => module.default as TestCase[]),
}
