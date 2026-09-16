import type { Problem, TestCase } from '../types'
import referencePython from './state-vending-machine.reference.py?raw'
import runnerPython from './state-vending-machine.runner.py?raw'
import starterPython from './state-vending-machine.starter.py?raw'

const description = `
<p>Design a vending machine in which the same operation behaves differently depending on the state the machine is in.</p>
<p>The machine is in one of three states: <code>'idle'</code> with no money in it, <code>'has_money'</code> with money in but no item selected, and <code>'ready'</code> with an item selected and paid for, waiting to be dispensed.</p>

<h3>The state classes</h3>
<p>Each state is a class, not a string stored on the machine. Implement all four:</p>
<pre><code>class State                  # the base, and the default answer to every action
class IdleState(State)
class HasMoneyState(State)
class ReadyState(State)

def insert_coin(self, machine, amount: int) -> str
def select(self, machine, item: str) -> str
def dispense(self, machine) -> str
def refund(self, machine) -> str</code></pre>
<ul>
  <li>A state holds no data of its own. Every method takes the machine, which owns the slots, the balance, the selection and the current state.</li>
  <li><code>State</code> carries the default behaviour, which is to refuse, plus <code>refund</code>, which is legal in every state. A concrete state overrides only what it actually allows.</li>
  <li><code>IdleState</code> allows a coin. <code>HasMoneyState</code> allows coins and selection. <code>ReadyState</code> allows everything has money does, plus dispensing.</li>
  <li>The judge constructs <code>VendingMachine</code> and nothing else, so a mode string plus an if chain also passes. It is the design this problem exists to replace, and it is what the follow-up questions are aimed at.</li>
</ul>

<p>Implement the <code>VendingMachine</code> class:</p>
<pre><code>VendingMachine()
def restock(self, item: str, count: int, price: int) -> str
def insert_coin(self, amount: int) -> str
def select(self, item: str) -> str
def dispense(self) -> str
def refund(self) -> str
def state_name(self) -> str
def stock(self, item: str) -> int</code></pre>
<ul>
  <li><code>restock(item, count, price)</code> returns <code>'stocked cola 3 @ 75'</code>. When the slot already exists it adds to the count and takes the new price. It works in any state and never changes the state.</li>
  <li><code>insert_coin(amount)</code> returns <code>'balance 75'</code> with the new total, or <code>'rejected'</code> for an amount that is not positive, which changes nothing. From <code>'idle'</code> the machine moves to <code>'has_money'</code>. From <code>'ready'</code> it stays in <code>'ready'</code>.</li>
  <li><code>select(item)</code> returns one of the five results listed below.</li>
  <li><code>dispense()</code> returns <code>'dispensed cola change 25'</code>, or <code>'nothing selected'</code> in any state other than <code>'ready'</code>.</li>
  <li><code>refund()</code> returns <code>'refunded 75'</code>. It works in any state, and a zero balance still returns <code>'refunded 0'</code>.</li>
  <li><code>state_name()</code> returns the current state as one of the three names above, never an enum member and never a state object.</li>
  <li><code>stock(item)</code> returns the remaining count, or <code>0</code> when the machine has no such item.</li>
</ul>

<h3>Select</h3>
<ul>
  <li>In state <code>'idle'</code>: <code>'insert coin first'</code>.</li>
  <li>An unknown item: <code>'unknown item'</code>.</li>
  <li>An item with no stock: <code>'sold out'</code>.</li>
  <li>Not enough money: <code>'need 25 more'</code> with the shortfall, leaving the state and any existing selection untouched.</li>
  <li>Enough money: record the selection, move to <code>'ready'</code>, and return <code>'ready cola'</code>.</li>
</ul>

<h3>Dispense</h3>
<p>Decrement the stock, compute the change as balance minus price, zero the balance, clear the selection, and return to <code>'idle'</code>.</p>

<h3>Output format</h3>
<pre><code>restock  -> f'stocked {item} {count} @ {price}'
insert   -> f'balance {total}' or 'rejected'
select   -> f'ready {item}'
         -> f'need {shortfall} more'
         -> 'insert coin first', 'unknown item', 'sold out'
dispense -> f'dispensed {item} change {change}'
         -> 'nothing selected'
refund   -> f'refunded {amount}'</code></pre>

<h3>Constraints</h3>
<ul>
  <li>All money is a whole <code>int</code>: coin amounts, prices, balances, change and shortfalls. There are no decimal points anywhere, so a price prints as <code>75</code> and never <code>75.0</code>.</li>
  <li>Item names are <code>str</code>. Every method returns a <code>str</code> except <code>stock</code>, and none of them raise or return <code>None</code>.</li>
</ul>
`

export const stateVendingMachine: Problem = {
  slug: 'state-vending-machine',
  title: 'State: Vending Machine',
  difficulty: 'Medium',
  budgetMinutes: 45,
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
