import type { Problem, TestCase } from '../types'
import cases from './state-vending-machine.tests.json'
import referencePython from './state-vending-machine.reference.py?raw'
import runnerPython from './state-vending-machine.runner.py?raw'
import starterPython from './state-vending-machine.starter.py?raw'

const description = `
<p>A vending machine is the classic example of the State pattern. The same operation does different things depending on which state the machine is in, so each state deserves its own class instead of another branch in an if chain.</p>

<h3>Three states</h3>
<p>A state name is one of these three literal strings.</p>
<ul>
  <li><code>'idle'</code>: no money in the machine.</li>
  <li><code>'has_money'</code>: money is in but no item is selected yet.</li>
  <li><code>'ready'</code>: an item is selected and paid for, waiting to be dispensed.</li>
</ul>

<h3>Interface to implement</h3>
<p>All money is a whole <code>int</code>: coin amounts, prices, balances, change and shortfalls. There are no floats and no decimal points anywhere, so a price prints as <code>75</code> and never <code>75.0</code>. Item names are <code>str</code>. Every operation returns a <code>str</code> except <code>stock</code>, and none of them raise or return <code>None</code>.</p>
<table>
  <tr><th>Signature</th><th>Returns</th></tr>
  <tr><td><code>restock(item: str, count: int, price: int) -> str</code></td><td>a <code>str</code> shaped <code>'stocked cola 3 @ 75'</code>. If the slot already exists, add to the count and set the price to the new one. It works in any state and never changes the state.</td></tr>
  <tr><td><code>insert_coin(amount: int) -> str</code></td><td>a <code>str</code>: <code>'balance 75'</code> with the new total, or the literal string <code>'rejected'</code> for a non positive amount, which changes nothing. From <code>'idle'</code> the machine moves to <code>'has_money'</code>; from <code>'ready'</code> it stays in <code>'ready'</code>.</td></tr>
  <tr><td><code>select(item: str) -> str</code></td><td>a <code>str</code>, one of five results, listed below.</td></tr>
  <tr><td><code>dispense() -> str</code></td><td>a <code>str</code> shaped <code>'dispensed cola change 25'</code>, or the literal string <code>'nothing selected'</code> in any state other than <code>'ready'</code>.</td></tr>
  <tr><td><code>refund() -> str</code></td><td>a <code>str</code> shaped <code>'refunded 75'</code>. Works in any state, and with a zero balance it still returns <code>'refunded 0'</code>.</td></tr>
  <tr><td><code>state_name() -> str</code></td><td>the current state as a <code>str</code>, one of the three names above. Never an enum member and never a state object.</td></tr>
  <tr><td><code>stock(item: str) -> int</code></td><td>an <code>int</code>, the remaining count, or <code>0</code> when the machine has no such item. Never <code>None</code>.</td></tr>
</table>

<h3>What select returns</h3>
<ul>
  <li>In <code>'idle'</code>, the literal string <code>'insert coin first'</code>.</li>
  <li>An unknown item, the literal string <code>'unknown item'</code>.</li>
  <li>An item with no stock, the literal string <code>'sold out'</code>.</li>
  <li>Not enough money, <code>'need 25 more'</code> with the shortfall as an <code>int</code>, leaving the state and any existing selection untouched.</li>
  <li>Enough money records the selection, moves to <code>'ready'</code> and returns <code>'ready cola'</code>.</li>
</ul>

<h3>What dispense does when it works</h3>
<p>Decrement the stock, compute change as balance minus price, zero the balance, clear the selection, and return to <code>'idle'</code>.</p>
`

export const stateVendingMachine: Problem = {
  slug: 'state-vending-machine',
  title: 'State: Vending Machine',
  difficulty: 'Medium',
  category: 'pattern',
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

<h3>Follow ups the interviewer will reach for</h3>
<ul>
  <li><strong>Change availability.</strong> A machine that cannot make change needs a coin inventory, and the selection check grows a new failure mode.</li>
  <li><strong>Transaction timeout.</strong> Auto refunding after thirty idle seconds adds a time driven transition, which no user action triggers.</li>
  <li><strong>Persistence.</strong> Surviving a power cut means the state has to be serialisable, which argues for a state enum plus a lookup rather than live objects.</li>
  <li><strong>Testing.</strong> With states as classes, each transition is unit testable without driving the machine through a sequence.</li>
  <li><strong>State versus Strategy.</strong> Same structure, different intent. Strategy is chosen from outside and stays, state changes itself in response to events. Being able to say that cleanly is worth a lot.</li>
</ul>
`,
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  tests: cases as TestCase[],
}
