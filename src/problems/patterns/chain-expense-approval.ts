import type { Problem, TestCase } from '../types'
import referencePython from './chain-expense-approval.reference.py?raw'
import runnerPython from './chain-expense-approval.runner.py?raw'
import starterPython from './chain-expense-approval.starter.py?raw'

const description = `
<p>Design an approval ladder that an expense request climbs until it reaches an approver with the authority to sign it. Each rung knows only its own rule and its own successor, so the ladder is assembled at runtime rather than written into one class.</p>
<p><code>ExpenseRequest(request_id, requester, amount, category)</code> is given in the starter. It carries a <code>trail</code> attribute, a list of names, and every handler that sees the request appends its own name to it. The judge reads <code>request.trail</code> directly, so both the names and their order are part of the answer.</p>

<h3>Handler</h3>
<pre><code>Handler(name: str)
def set_next(self, handler) -> handler
def handle(self, request: ExpenseRequest) -> str</code></pre>
<ul>
  <li><code>Handler(name)</code> starts with no successor. Every concrete handler takes that name as its first argument.</li>
  <li><code>set_next(handler)</code> returns the handler that was passed in, not <code>self</code>, so <code>a.set_next(b).set_next(c)</code> builds a three link chain. Calling it again replaces the successor.</li>
  <li><code>handle(request)</code> returns <code>'APPROVED by alice'</code>, <code>'REJECTED by alice'</code> or <code>'DENIED'</code>. A handler with no successor and no decision of its own returns <code>'DENIED'</code>.</li>
</ul>

<h3>The three concrete handlers</h3>
<ul>
  <li><code>AmountApprover(name, limit)</code> approves when the amount is at or below the limit, and otherwise passes the request on.</li>
  <li><code>ComplianceCheck(name, blocked)</code> rejects when the category is in <code>blocked</code>. It never approves anything, so in every other case it passes the request on.</li>
  <li><code>BudgetPool(name, budget)</code> approves and subtracts the amount when the request fits in what is left. Otherwise it passes the request on and takes nothing. <code>remaining</code> is a read only property, read as <code>pool.remaining</code>.</li>
</ul>
<p>Where a handler sits in the chain decides what it does. A compliance gate in front of the approvers blocks a category, and the same gate behind them never runs.</p>

<h3>Extensibility requirement</h3>
<p>The judge inserts its own handler, at the head of the chain and again in the middle of it. That class inherits from nothing in the starter and has exactly <code>set_next</code> and <code>handle</code>. A handler that reaches into its successor for anything else fails those cases.</p>

<h3>Output format</h3>
<pre><code>approved -> f'APPROVED by {name}'
rejected -> f'REJECTED by {name}'
neither  -> 'DENIED'</code></pre>

<h3>Constraints</h3>
<ul>
  <li>Money is a whole <code>int</code>, with no cents and no floats.</li>
  <li><code>handle</code> always returns a <code>str</code>, never a bool and never <code>None</code>.</li>
</ul>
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
