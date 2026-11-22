import type { Problem, TestCase } from '../types'
import referencePython from './state-vending-machine.reference.py?raw'
import runnerPython from './state-vending-machine.runner.py?raw'
import starterPython from './state-vending-machine.starter.py?raw'

const description = `
<h3>Objective</h3>
<p>Implement a vending machine in which the same operation behaves differently
depending on the machine's current state. Each state is its own class.</p>

<p>Implement the following classes:</p>

<pre><code>class State:
    name: str
    def insert_coin(self, machine, amount) -&gt; str
    def select(self, machine, item) -&gt; str
    def dispense(self, machine) -&gt; str
    def refund(self, machine) -&gt; str


class IdleState(State):
    name: str


class HasMoneyState(State):
    name: str


class ReadyState(State):
    name: str


class VendingMachine:
    def __init__(self)
    def restock(self, item, count, price) -&gt; str
    def stock(self, item) -&gt; int
    def state_name(self) -&gt; str
    def insert_coin(self, amount) -&gt; str
    def select(self, item) -&gt; str
    def dispense(self) -&gt; str
    def refund(self) -&gt; str</code></pre>

<h3>States</h3>
<p>The machine is always in one of three states:</p>
<ul>
  <li><code>"idle"</code>: no money in the machine. The machine starts here.</li>
  <li><code>"has_money"</code>: money inserted, no item selected.</li>
  <li><code>"ready"</code>: an item is selected and paid for, waiting to be dispensed.</li>
</ul>

<h3>State classes</h3>
<ul>
  <li><code>IdleState</code>, <code>HasMoneyState</code> and <code>ReadyState</code> have <code>name</code> <code>"idle"</code>, <code>"has_money"</code> and <code>"ready"</code>.</li>
  <li><code>VendingMachine</code> holds one state object. It forwards <code>insert_coin</code>, <code>select</code>, <code>dispense</code> and <code>refund</code> to that object and passes itself as <code>machine</code>.</li>
  <li>A state object holds no data. The machine holds the slots, the balance, the selection and the current state.</li>
  <li><code>State</code> holds the default behavior: <code>select</code> returns <code>"insert coin first"</code>, <code>dispense</code> returns <code>"nothing selected"</code>, and <code>refund</code> works as described below.</li>
  <li>A concrete state overrides only the actions it allows. <code>IdleState</code> allows <code>insert_coin</code>. <code>HasMoneyState</code> allows <code>insert_coin</code> and <code>select</code>. <code>ReadyState</code> allows <code>insert_coin</code>, <code>select</code> and <code>dispense</code>.</li>
</ul>

<h3>Slots</h3>
<ul>
  <li>Each item has one slot with a count and a price.</li>
  <li>A slot exists once the item has been restocked, even with a count of <code>0</code>.</li>
  <li>The balance is the total of accepted coins since the last dispense or refund.</li>
</ul>

<h3>VendingMachine()</h3>
<p>Create a machine in state <code>"idle"</code>, with balance <code>0</code>,
no selection and no slots.</p>

<h3>VendingMachine.restock(item, count, price)</h3>
<p>Add <code>count</code> units of <code>item</code> at <code>price</code>, and
return <code>"stocked {item} {total} @ {price}"</code>.</p>
<p>Requirements:</p>
<ul>
  <li>If <code>item</code> has no slot, create one with <code>count</code> and <code>price</code>.</li>
  <li>If <code>item</code> has a slot, add <code>count</code> to its count and replace its price with <code>price</code>.</li>
  <li><code>total</code> is the slot's count after restocking, not the count added. Restocking 2 onto 1 returns <code>"stocked cola 3 @ 80"</code>.</li>
  <li>Works in every state. It never changes the state, the balance or the selection.</li>
</ul>

<h3>VendingMachine.stock(item)</h3>
<p>Return the slot's current count, or <code>0</code> if <code>item</code> has
no slot.</p>

<h3>VendingMachine.state_name()</h3>
<p>Return the name of the current state: <code>"idle"</code>,
<code>"has_money"</code> or <code>"ready"</code>.</p>

<h3>VendingMachine.insert_coin(amount)</h3>
<p>Add <code>amount</code> to the balance and return
<code>"balance {balance}"</code> with the new balance.</p>
<p>Requirements:</p>
<ul>
  <li>If <code>amount &lt;= 0</code>, return <code>"rejected"</code>. Nothing changes.</li>
  <li>In <code>"idle"</code>, an accepted coin moves the machine to <code>"has_money"</code>.</li>
  <li>In <code>"has_money"</code>, the machine stays in <code>"has_money"</code>.</li>
  <li>In <code>"ready"</code>, the machine stays in <code>"ready"</code> and keeps its selection.</li>
</ul>

<h3>VendingMachine.select(item)</h3>
<p>Select <code>item</code> and return the result.</p>
<p>Requirements:</p>
<ul>
  <li>In <code>"idle"</code>, return <code>"insert coin first"</code>, whatever the item.</li>
  <li>In <code>"has_money"</code> or <code>"ready"</code>, apply these checks in order:
    <ol>
      <li>If <code>item</code> has no slot, return <code>"unknown item"</code>.</li>
      <li>If the slot's count is <code>0</code>, return <code>"sold out"</code>.</li>
      <li>If the balance is less than the price, return <code>"need {shortfall} more"</code>, where <code>shortfall</code> is the price minus the balance.</li>
      <li>Otherwise set the selection to <code>item</code>, move to <code>"ready"</code>, and return <code>"ready {item}"</code>.</li>
    </ol>
  </li>
  <li>Every result except <code>"ready {item}"</code> leaves the state and the current selection unchanged.</li>
  <li>A successful select in <code>"ready"</code> replaces the previous selection.</li>
</ul>

<h3>VendingMachine.dispense()</h3>
<p>Dispense the selected item and return
<code>"dispensed {item} change {change}"</code>.</p>
<p>Requirements:</p>
<ul>
  <li>In <code>"idle"</code> or <code>"has_money"</code>, return <code>"nothing selected"</code>. Nothing changes.</li>
  <li>In <code>"ready"</code>, subtract 1 from the selected item's count.</li>
  <li><code>change</code> is the balance minus the item's current price.</li>
  <li>Then set the balance to <code>0</code>, clear the selection, and move to <code>"idle"</code>.</li>
</ul>

<h3>VendingMachine.refund()</h3>
<p>Return the whole balance as <code>"refunded {balance}"</code>.</p>
<p>Requirements:</p>
<ul>
  <li>Works in every state.</li>
  <li>Set the balance to <code>0</code>, clear the selection, and move to <code>"idle"</code>.</li>
  <li>With a balance of <code>0</code>, return <code>"refunded 0"</code>.</li>
</ul>

<h3>Constraints</h3>
<ul>
  <li>Item names are non-empty strings with no spaces.</li>
  <li><code>count</code> and <code>price</code> are ints, <code>0</code> or greater.</li>
  <li><code>amount</code> is an int. It may be zero or negative.</li>
  <li>All money is whole ints. No value is ever printed with a decimal point.</li>
</ul>

<h3>Important</h3>
<p>The tests call only <code>VendingMachine</code> methods. They verify the
string returned by every call, the value of <code>state_name()</code> and the
value of <code>stock(item)</code>.</p>
<p><code>"ready"</code> still accepts coins and <code>select</code>. A coin in
<code>"ready"</code> raises the balance and keeps the selection, and a select
that is short of money returns <code>"need {shortfall} more"</code> and keeps
the earlier selection.</p>

<h3>Example</h3>
<pre><code>machine = VendingMachine()

machine.restock("cola", 2, 75)   # "stocked cola 2 @ 75"
machine.stock("cola")            # 2
machine.insert_coin(100)         # "balance 100"
machine.select("cola")           # "ready cola"
machine.state_name()             # "ready"
machine.dispense()               # "dispensed cola change 25"
machine.refund()                 # "refunded 0"</code></pre>
`

export const stateVendingMachine: Problem = {
  slug: 'state-vending-machine',
  title: 'State: Vending Machine',
  difficulty: 'Medium',
  budgetMinutes: 45,
  companies: ['servicenow'],
  category: 'pattern',
  group: 'state',
  topics: ['State', 'State machine', 'Delegation'],
  oopFocus: [
    'Each state is a class, not an if branch',
    'Delegate operations to the current state object',
    'Put default behaviour on the base state',
  ],
  summary:
    'Build a vending machine with the State pattern. The same call behaves differently per state, and each state is its own class.',
  description,
  source: `
<p>ServiceNow: a vending machine is the object oriented design prompt that
<a href="https://prachub.com/resources/servicenow-swe-intern-interview-2027-coding-technical-screen-and-timeline" target="_blank" rel="noreferrer">PracHub's ServiceNow SWE intern 2027 article</a>
(August 2026) reports from a recent internship loop, and
<a href="https://prachub.com/interview-guide/servicenow-software-engineer-interview-questions-guide-2026" target="_blank" rel="noreferrer">PracHub's ServiceNow Software Engineer guide</a>
(October 2026) lists a candidate-reported prompt to design the classes of a
vending machine with inventory, payment handling and error states.
<a href="https://www.glassdoor.co.in/Interview/ServiceNow-Software-Engineer-Internship-Interview-Questions-EI_IE403326.0,10_KO11,39.htm" target="_blank" rel="noreferrer">Glassdoor's ServiceNow internship questions</a>
include "How would you design a vending machine?" as well.</p>
<p>No report gives the exact methods. The intern article says the round had
no visible test cases, so trace exact payment, too little money, an empty
slot and a refund by hand as you go.</p>
`,
  levels: [],
  hints: [
    'Put the refusal behaviour on the base State class as the default. Child states only override what they actually allow.',
    'Give the machine small methods like add_balance, take_balance and go_to. States call those instead of poking at fields.',
    'The ready state behaves like has_money for coins and selection. Let ready inherit from has_money and override only dispensing.',
    'Do not store the state as a string and compare that string in every method. That is the if chain this pattern exists to delete.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>What are the states, exactly?</strong> Idle, has money, ready. Name them before writing a line, because the state list is the design.</li>
  <li><strong>What is legal in each state?</strong> Selecting with no money is refused, dispensing with nothing selected is refused. Every refusal is a specific string, not an exception.</li>
  <li><strong>Is refund allowed everywhere?</strong> Yes, from any state, which is why it lives on the base class.</li>
  <li><strong>Where does change come from?</strong> The difference between the balance and the price, returned at dispense.</li>
  <li><strong>Can a slot be restocked while money is inserted?</strong> Yes here. Ask, because it decides whether restock is a state transition.</li>
  <li><strong>Is a zero or negative coin legal?</strong> No, it is rejected without changing state.</li>
</ul>

<h3>What kind of problem is this</h3>
<ul>
  <li>Behaviour that changes with an internal mode, where the same method means different things at different times. That is <strong>State</strong>.</li>
  <li>The thing being replaced is a field called mode plus an if else at the top of every method. That version grows quadratically: every new state touches every method.</li>
  <li>With State, a new mode is one new class. The machine itself never branches on anything.</li>
</ul>

<h3>Entities and who owns what</h3>
<table>
  <tr><th>Class</th><th>Owns</th><th>Answers</th></tr>
  <tr><td>Slot</td><td>item, count, price</td><td>am I in stock, what do I cost</td></tr>
  <tr><td>State (base)</td><td>a name</td><td>the default answer to every action, which is a refusal</td></tr>
  <tr><td>IdleState</td><td>nothing</td><td>a coin starts a transaction</td></tr>
  <tr><td>HasMoneyState</td><td>nothing</td><td>more coins, and selection with all its checks</td></tr>
  <tr><td>ReadyState</td><td>nothing</td><td>everything has money does, plus dispense</td></tr>
  <tr><td>VendingMachine</td><td>slots, balance, selection, the current state</td><td>the data, and delegation. It decides nothing</td></tr>
</table>
<p>The states hold no data. They are behaviour objects, which is why creating a fresh one on every transition is free and why the machine keeps every mutable field.</p>

<h3>The thinking process, in order</h3>
<ol>
  <li>Draw the state diagram before coding. Three nodes, and the arrows are coin, select, dispense and refund.</li>
  <li>Write the base state so every action refuses by default. Then each concrete state only overrides what it actually allows.</li>
  <li>Decide where the data lives. Balance and selection belong to the machine, so the states can be swapped freely.</li>
  <li>Give the machine small mutators with names from the domain: add_balance, take_balance, set_selection, go_to.</li>
  <li>Notice that ready is has money plus one method, and use inheritance to say so.</li>
  <li>Make every public method on the machine one line of delegation, and check that no if statement survives in it.</li>
</ol>

<h3>The code that carries the idea</h3>
<pre><code>class State:
    def select(self, machine, item):   return 'insert coin first'    # default refusal
    def dispense(self, machine):       return 'nothing selected'
    def refund(self, machine):                                        # legal everywhere
        amount = machine.take_balance()
        machine.clear_selection()
        machine.go_to(IdleState())
        return 'refunded %d' % amount


class ReadyState(HasMoneyState):      # everything has money does, plus one thing
    name = 'ready'

    def dispense(self, machine):
        ...


def insert_coin(self, amount):        # on VendingMachine
    return self._state.insert_coin(self, int(amount))</code></pre>
<ul>
  <li>Refusals live in the base class, so a new state that forgets to handle an action still behaves safely.</li>
  <li><code>ReadyState</code> extending <code>HasMoneyState</code> is a design statement: ready is has money with dispensing unlocked, and inserting another coin in the ready state still works for free.</li>
  <li>Every machine method looks like that last one. The machine is data plus delegation, and nothing else.</li>
</ul>

<h3>Complexity</h3>
<ul>
  <li>Every operation is O(1): a dict lookup for the slot and a few field assignments.</li>
  <li>Memory: O(s) for the slots plus one state object, which is discarded on each transition.</li>
  <li>The real cost model here is not time, it is how the code grows. States times actions is the size of the if else version, and states plus actions is the size of this one.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Keeping a mode string on the machine alongside the state objects, so two sources of truth drift apart.</li>
  <li>Putting balance or selection inside a state, which loses it on every transition.</li>
  <li>Letting the machine check the state before delegating, which puts the branching back exactly where the pattern removed it.</li>
  <li>Forgetting to clear the selection on refund, so a later dispense sells something nobody paid for.</li>
  <li>Returning change from the balance without zeroing it, which pays the next customer twice.</li>
</ul>

<h3>Follow-ups the interviewer will reach for</h3>
<ul>
  <li><strong>Change availability.</strong> A machine that cannot make change needs a coin inventory, and the selection check grows a new failure mode.</li>
  <li><strong>Transaction timeout.</strong> Auto refunding after thirty idle seconds adds a time driven transition, which no user action triggers.</li>
  <li><strong>Persistence.</strong> Surviving a power cut means the state has to be serialisable, which argues for a state enum plus a lookup rather than live objects.</li>
  <li><strong>Testing.</strong> With states as classes, each transition is unit testable without driving the machine through a sequence.</li>
  <li><strong>State versus Strategy.</strong> Same structure, different intent. Strategy is chosen from outside and stays, state changes itself in response to events. Being able to say that cleanly is worth a lot.</li>
</ul>
`,
  classMap: {
    nodes: [
      {
        name: 'VendingMachine',
        owns: [
          'the slots',
          'the balance and the selection',
          'the state it is currently in'
        ],
        answers: [
          'nothing on its own, it hands every question to its state'
        ]
      },
      {
        name: 'Slot',
        owns: [
          'its item, count and price'
        ],
        answers: [
          'how many have I got left'
        ]
      },
      {
        name: 'State',
        owns: [
          'nothing, it is four methods'
        ],
        answers: [
          'refusing, which is the right default'
        ]
      },
      {
        name: 'IdleState',
        owns: [
          'nothing'
        ],
        answers: [
          'only a coin gets you anywhere'
        ]
      },
      {
        name: 'HasMoneyState',
        owns: [
          'nothing'
        ],
        answers: [
          'can this balance buy that item'
        ]
      },
      {
        name: 'ReadyState',
        owns: [
          'nothing'
        ],
        answers: [
          'the one state where dispensing works'
        ]
      }
    ],
    edges: [
      {
        from: 'VendingMachine',
        to: 'Slot',
        label: 'owns n'
      },
      {
        from: 'VendingMachine',
        to: 'State',
        label: 'is in 1'
      },
      {
        from: 'State',
        to: 'IdleState',
        label: 'implemented by'
      },
      {
        from: 'State',
        to: 'HasMoneyState',
        label: 'implemented by'
      },
      {
        from: 'HasMoneyState',
        to: 'ReadyState',
        label: 'extends'
      }
    ],
    flows: {
      insert_coin: [
        'VendingMachine',
        'State',
        'IdleState'
      ],
      select: [
        'VendingMachine',
        'State',
        'HasMoneyState'
      ],
      dispense: [
        'VendingMachine',
        'State',
        'HasMoneyState',
        'ReadyState'
      ],
      refund: [
        'VendingMachine',
        'State'
      ]
    }
  },
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  loadTests: () =>
    import('./state-vending-machine.tests.json').then((module) => module.default as TestCase[]),
}
