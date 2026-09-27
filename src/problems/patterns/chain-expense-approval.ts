import type { Problem, TestCase } from '../types'
import referencePython from './chain-expense-approval.reference.py?raw'
import runnerPython from './chain-expense-approval.runner.py?raw'
import starterPython from './chain-expense-approval.starter.py?raw'

const description = `
<h3>Objective</h3>
<p>Implement a chain of approval handlers. An expense request enters the chain
at one handler and moves from handler to handler until one of them approves or
rejects it, or the chain ends.</p>

<p>The starter defines the request. Do not change it:</p>

<pre><code>class ExpenseRequest:
    def __init__(self, request_id, requester, amount, category)
    request_id: str
    requester: str
    amount: int
    category: str
    trail: list[str]</code></pre>

<p><code>trail</code> starts as an empty list.</p>

<p>The test harness also puts its own handler into chains, at the head and in
the middle. It inherits from nothing in the starter and has exactly this
interface:</p>

<pre><code>class AuditTap:
    name: str
    def __init__(self, name)
    def set_next(self, handler) -&gt; handler
    def handle(self, request) -&gt; str</code></pre>

<p>It never decides. Its <code>handle</code> appends <code>name + '*'</code> to
<code>request.trail</code>, then returns its successor's
<code>handle(request)</code>, or <code>'DENIED'</code> when it has no
successor.</p>

<p>Implement the following classes:</p>

<pre><code>class Handler:
    def __init__(self, name)
    def set_next(self, handler) -&gt; handler
    def handle(self, request) -&gt; str


class AmountApprover(Handler):
    def __init__(self, name, limit)


class ComplianceCheck(Handler):
    def __init__(self, name, blocked)


class BudgetPool(Handler):
    def __init__(self, name, budget)
    @property
    def remaining(self) -&gt; int</code></pre>

<h3>Results</h3>
<p><code>handle</code> returns one of three strings:</p>
<ul>
  <li><code>'APPROVED by &lt;name&gt;'</code> when the handler called <code>name</code> approves, for example <code>'APPROVED by lead'</code>.</li>
  <li><code>'REJECTED by &lt;name&gt;'</code> when the handler called <code>name</code> rejects.</li>
  <li><code>'DENIED'</code> when the request reaches the end of the chain and no handler decided.</li>
</ul>

<h3>Trail</h3>
<ul>
  <li>Every handler that receives the request appends its own name to <code>request.trail</code> before it decides.</li>
  <li>Handlers after the one that decides never receive the request, so they are not in the trail.</li>
  <li>Any handler can be the entry point. Handlers before the entry point are not visited.</li>
</ul>

<h3>Extensibility requirement</h3>
<p>A handler must work with any successor that has <code>handle(request)</code>,
including the harness's own handler. A handler passes the request on by calling
<code>successor.handle(request)</code> and returning its result unchanged. It
must not check the type of its successor or use anything else on it.</p>

<h3>Handler(name)</h3>
<p>Create a handler with the given name and no successor.</p>
<p>Requirements:</p>
<ul>
  <li>Every concrete handler takes the name as its first argument.</li>
</ul>

<h3>Handler.set_next(handler)</h3>
<p>Set the successor and return the handler that was passed in, not <code>self</code>.</p>
<p>Requirements:</p>
<ul>
  <li><code>a.set_next(b).set_next(c)</code> builds the chain a, then b, then c.</li>
  <li>Calling <code>set_next</code> again replaces the successor.</li>
</ul>

<h3>Handler.handle(request)</h3>
<p>Return the result for <code>request</code>, decided by this handler or by the rest of the chain.</p>
<p>Apply these steps in order:</p>
<ol>
  <li>Append this handler's name to <code>request.trail</code>.</li>
  <li>Apply this handler's own rule. If it decides, return its result.</li>
  <li>If there is a successor, return <code>successor.handle(request)</code>.</li>
  <li>Otherwise return <code>'DENIED'</code>.</li>
</ol>

<h3>AmountApprover(name, limit)</h3>
<p>Approves requests up to a limit.</p>
<p>Requirements:</p>
<ul>
  <li>If <code>request.amount</code> is less than or equal to <code>limit</code>, return <code>'APPROVED by &lt;name&gt;'</code>.</li>
  <li>Otherwise pass the request on.</li>
</ul>

<h3>ComplianceCheck(name, blocked)</h3>
<p>Rejects blocked categories. <code>blocked</code> is a list of category strings.</p>
<p>Requirements:</p>
<ul>
  <li>If <code>request.category</code> is in <code>blocked</code>, return <code>'REJECTED by &lt;name&gt;'</code>.</li>
  <li>Otherwise pass the request on. A compliance check never approves.</li>
</ul>

<h3>BudgetPool(name, budget)</h3>
<p>Approves requests while its budget lasts.</p>
<p>Requirements:</p>
<ul>
  <li>The pool starts with <code>budget</code> remaining.</li>
  <li>If <code>request.amount</code> is less than or equal to what remains, subtract the amount and return <code>'APPROVED by &lt;name&gt;'</code>.</li>
  <li>Otherwise pass the request on and leave the remaining amount unchanged.</li>
  <li><code>remaining</code> is a read only property that returns what is left, read as <code>pool.remaining</code>.</li>
</ul>

<h3>Constraints</h3>
<ul>
  <li><code>amount</code>, <code>limit</code> and <code>budget</code> are positive <code>int</code> values.</li>
  <li>A chain has no cycles.</li>
  <li>Each request object is handled once.</li>
</ul>

<h3>Important</h3>
<p>After every <code>handle</code> call the tests compare the returned string
and the full <code>request.trail</code>, names and order. They also read
<code>pool.remaining</code>.</p>
<p>The tests build chains with <code>a.set_next(b).set_next(c)</code> in one
expression. If <code>set_next</code> returns <code>self</code>, that links
<code>a</code> to <code>c</code> and drops <code>b</code>.</p>

<h3>Example</h3>
<pre><code>lead = AmountApprover('lead', 1000)
pool = BudgetPool('pool', 2000)
lead.set_next(pool)

request = ExpenseRequest('r1', 'alice', 4000, 'travel')
lead.handle(request)   # 'DENIED'
request.trail          # ['lead', 'pool']
pool.remaining         # 2000</code></pre>
`

export const chainExpenseApproval: Problem = {
  slug: 'chain-expense-approval',
  title: 'Chain of Responsibility: Expense Approval',
  difficulty: 'Easy',
  budgetMinutes: 25,
  category: 'pattern',
  group: 'composition',
  topics: ['Chain of Responsibility', 'Template method', 'Delegation'],
  oopFocus: [
    'Replace a growing if else ladder with a chain of objects',
    'Let each handler know one rule and one successor',
    'Keep the decision to pass on separate from the decision itself',
  ],
  summary:
    'Route an expense up a chain of approvers. Each link knows its own rule, its successor, and nothing else.',
  description,
  levels: [],
  hints: [
    'Put the shared walk in the base class: record the visit, ask the subclass, escalate when the subclass declined to answer.',
    'Let the subclass hook return None for "not mine". That keeps the passing on logic in exactly one place.',
    'set_next returns its argument, not self. That is what lets the chained call in the tests read top down.',
    'BudgetPool only spends when it actually approves. An escalated request must leave the remaining amount alone.',
    'Never call a successor method other than handle. The judge splices in a class that has nothing else.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Does every handler see the request, or only until one answers?</strong> Every handler on the path sees it, and the first one with an answer stops the walk.</li>
  <li><strong>Can a handler reject rather than approve?</strong> Yes. A compliance gate vetoes and never approves, which is why decide returns three outcomes, not two.</li>
  <li><strong>Is the chain fixed at build time?</strong> No, set_next can be called again, so the successor is mutable.</li>
  <li><strong>Can the chain start anywhere?</strong> Yes. A handler in the middle is a valid entry point, which means no handler may assume it is first.</li>
  <li><strong>Are handlers stateful?</strong> One is. A budget pool spends, so the same request twice can give different answers.</li>
  <li><strong>What if nothing handles it?</strong> DENIED. Ask, because falling off the end silently is a real bug class.</li>
</ul>

<h3>What kind of problem is this</h3>
<ul>
  <li>An approval ladder written as an if else chain grows a branch per rung and cannot be reordered. That is what <strong>Chain of Responsibility</strong> replaces.</li>
  <li>The pattern gives each rung one rule and one successor, so policy becomes wiring rather than code.</li>
  <li>Inside it sits a second pattern. Recording the visit, asking the subclass, and escalating is the same in every handler, so the base class holds the skeleton and the subclass fills one hole. That is <strong>Template Method</strong>.</li>
</ul>

<h3>Entities and who owns what</h3>
<table>
  <tr><th>Class</th><th>Owns</th><th>Answers</th></tr>
  <tr><td>ExpenseRequest</td><td>requester, amount, category, the audit trail</td><td>what is being asked for</td></tr>
  <tr><td>Handler (base)</td><td>a name and a successor</td><td>record, decide, escalate</td></tr>
  <tr><td>AmountApprover</td><td>an authority limit</td><td>is this within my authority</td></tr>
  <tr><td>ComplianceCheck</td><td>a blocked category set</td><td>must this be stopped</td></tr>
  <tr><td>BudgetPool</td><td>a remaining budget</td><td>can I afford this, and it spends when it says yes</td></tr>
</table>

<h3>The thinking process, in order</h3>
<ol>
  <li>Separate the two decisions a handler makes: whether it has an answer, and what to do when it does not.</li>
  <li>Put the second one in the base class, once. It is identical everywhere.</li>
  <li>Give the subclass a single hook that returns a decision or None. None means not mine, which is the signal to escalate.</li>
  <li>Decide what set_next returns. Returning the argument lets a chain be wired top down in one expression.</li>
  <li>Write the stateful handler last, and check that it only spends on the branch that returns an approval.</li>
  <li>Verify that no handler calls anything on its successor except handle.</li>
</ol>

<h3>The code that carries the idea</h3>
<pre><code>def handle(self, request):
    request.trail.append(self.name)      # every handler on the path is recorded
    decision = self.decide(request)      # the one hook a subclass fills
    if decision is not None:
        return decision
    if self._next is None:
        return 'DENIED'
    return self._next.handle(request)

def decide(self, request):
    return None                          # 'not mine', the default</code></pre>
<ul>
  <li>Three subclasses shrink to three or four lines each because the walk lives here.</li>
  <li>Returning None for not mine matters. An empty string is a decision, and using it makes a handler that declines look like a handler that approved nothing.</li>
  <li>The trail is appended in <code>handle</code>, not in <code>decide</code>, so a handler that forwards still records itself.</li>
</ul>

<h3>Complexity</h3>
<ul>
  <li><code>handle</code>: O(k) in the number of rungs walked, plus the cost of each decide, which is O(1) here.</li>
  <li><code>set_next</code>: O(1).</li>
  <li>Recursion depth is the chain length. A very long chain in Python would want the walk rewritten as a loop.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Appending to the trail inside decide, so a forwarding handler forgets to record itself.</li>
  <li>Returning an empty string instead of None for not mine.</li>
  <li>Making set_next return self, which attaches the entire chain to the first handler.</li>
  <li>Deducting from the budget before knowing whether the request is approved.</li>
  <li>Type checking a successor, which breaks the moment somebody splices in a handler you did not write.</li>
</ul>

<h3>Follow-ups the interviewer will reach for</h3>
<ul>
  <li><strong>Cycles.</strong> Nothing stops a to b to a. A visited set on the request, or a check in set_next, is the fix, and each has a cost.</li>
  <li><strong>Parallel handlers.</strong> When two rungs are independent, a strict chain over serialises them. That is where a pipeline or a rules engine takes over.</li>
  <li><strong>Explainability.</strong> The trail is already an audit log. Extending it to record why each rung declined is a small change with real product value.</li>
  <li><strong>Middleware.</strong> Point out that HTTP middleware, servlet filters and logging handlers are all this pattern, which shows you recognise it in the wild.</li>
  <li><strong>Configuration.</strong> Building the chain from a config file turns approval policy into something an administrator can change without a deploy.</li>
</ul>
`,
  classMap: {
    nodes: [
      {
        name: 'Handler',
        owns: [
          'the next handler, if there is one',
          'the request it was handed'
        ],
        answers: [
          'is this mine, or does it belong to the next one'
        ]
      },
      {
        name: 'AmountApprover',
        owns: [
          'the ceiling it can sign off'
        ],
        answers: [
          'is this small enough for me'
        ]
      },
      {
        name: 'ComplianceCheck',
        owns: [
          'the categories it refuses'
        ],
        answers: [
          'is this category allowed at all'
        ]
      },
      {
        name: 'BudgetPool',
        owns: [
          'what is left in the pool'
        ],
        answers: [
          'is there budget left for this'
        ]
      }
    ],
    edges: [
      {
        from: 'Handler',
        to: 'AmountApprover',
        label: 'implemented by'
      },
      {
        from: 'AmountApprover',
        to: 'ComplianceCheck',
        label: 'next'
      },
      {
        from: 'ComplianceCheck',
        to: 'BudgetPool',
        label: 'next'
      }
    ],
    flows: {
      handle: [
        'Handler',
        'AmountApprover',
        'ComplianceCheck',
        'BudgetPool'
      ],
      set_next: [
        'AmountApprover',
        'ComplianceCheck'
      ]
    }
  },
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  loadTests: () =>
    import('./chain-expense-approval.tests.json').then((module) => module.default as TestCase[]),
}
