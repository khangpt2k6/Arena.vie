import type { Problem, TestCase } from '../types'
import cases from './chain-expense-approval.tests.json'
import referencePython from './chain-expense-approval.reference.py?raw'
import runnerPython from './chain-expense-approval.runner.py?raw'
import starterPython from './chain-expense-approval.starter.py?raw'

const description = `
<p>An expense request walks up an approval ladder until somebody has the authority to sign it. Written as a chain of if statements, adding one approver means editing the class that already works. Chain of Responsibility turns each rung into an object that knows only its own rule and its own successor.</p>

<h3>The request</h3>
<p><code>ExpenseRequest(request_id, requester, amount, category)</code> is given to you. It carries a <code>trail</code> list, and every handler that sees the request appends its own name to it. The judge reads that list, so the order has to be exact.</p>

<h3>The link</h3>
<ul>
  <li><code>Handler(name)</code> starts with no successor.</li>
  <li><code>set_next(handler)</code> stores the successor and <strong>returns the handler that was passed in</strong>, so <code>a.set_next(b).set_next(c)</code> builds a three link chain. Calling it again replaces the successor.</li>
  <li><code>handle(request)</code> records the visit, applies this handler's own rule, and passes the request on when the rule does not apply.</li>
  <li>A handler with no successor and no decision of its own returns <code>DENIED</code>.</li>
</ul>

<h3>Three concrete handlers</h3>
<ul>
  <li><code>AmountApprover(name, limit)</code> returns <code>APPROVED by NAME</code> when the amount is at or below the limit. Otherwise it passes the request on.</li>
  <li><code>ComplianceCheck(name, blocked)</code> returns <code>REJECTED by NAME</code> when the category is in its blocked list. It never approves anything, so otherwise it always passes the request on.</li>
  <li><code>BudgetPool(name, budget)</code> returns <code>APPROVED by NAME</code> and subtracts the amount when the request fits in what is left. Otherwise it passes the request on and takes nothing. Its <code>remaining</code> property is read only.</li>
</ul>
<p>Notice what that buys you: where a handler sits in the chain is now a policy decision, not a code change. A compliance gate in front of the approvers blocks a category, and the same gate behind them never runs.</p>

<h3>The deciding requirement</h3>
<p>The judge inserts its own handler, at the head of the chain and in the middle of it. That class inherits from nothing you wrote and has exactly <code>set_next</code> and <code>handle</code>. If a handler reaches into its successor for anything else, those cases fail.</p>
`

export const chainExpenseApproval: Problem = {
  slug: 'chain-expense-approval',
  title: 'Chain of Responsibility: Expense Approval',
  difficulty: 'Medium',
  category: 'pattern',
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
<p>The pattern is one sentence: a handler either answers or forwards, and it does not know how long the chain is.</p>
<h3>The base class does the walking</h3>
<p>Recording the visit, deciding whether to forward, and returning <code>DENIED</code> at the end are the same in every handler. Put them in <code>Handler.handle</code> and give subclasses a single <code>decide</code> hook that returns a decision or <code>None</code>. Three subclasses then shrink to three or four lines each. That is Template Method sitting inside Chain of Responsibility, and it is the reason the code stays small as rules pile up.</p>
<h3>Order is the configuration</h3>
<p>Two of the tests use the same objects and differ only in the link order. That is the payoff: policy lives in how the chain is wired, not inside any handler. Adding a fourth rung is a new class plus one line of wiring.</p>
<h3>The stateful link</h3>
<p><code>BudgetPool</code> is there to catch a specific slip. If you compute the decision and deduct in separate steps, it is easy to deduct on a request that then escalates. Deduct only on the path that returns an approval.</p>
<h3>Common traps</h3>
<ul>
  <li>Appending to the trail inside <code>decide</code>, so a handler that forwards forgets to record itself.</li>
  <li>Returning an empty string instead of <code>None</code> for "not mine". An empty string is a decision.</li>
  <li>Making <code>set_next</code> return <code>self</code>. The chained wiring then attaches everything to the first handler.</li>
  <li>Type checking a successor, which breaks the moment the judge splices in its own.</li>
</ul>
`,
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  tests: cases as TestCase[],
}
