import type { Problem, TestCase } from '../types'
import cases from './state-vending-machine.tests.json'
import referencePython from './state-vending-machine.reference.py?raw'
import runnerPython from './state-vending-machine.runner.py?raw'
import starterPython from './state-vending-machine.starter.py?raw'

const description = `
<p>A vending machine is the classic example of the State pattern. The same operation does different things depending on which state the machine is in, so each state deserves its own class instead of another branch in an if chain.</p>

<h3>Three states</h3>
<ul>
  <li><code>idle</code>: no money in the machine.</li>
  <li><code>has_money</code>: money is in but no item is selected yet.</li>
  <li><code>ready</code>: an item is selected and paid for, waiting to be dispensed.</li>
</ul>

<h3>Operations</h3>
<p><code>restock(item, count, price)</code> adds stock. If the slot already exists, add to the count and set the price to the new one. Returns <code>stocked NAME COUNT @ PRICE</code>. It works in any state and never changes the state.</p>
<p><code>insert_coin(amount)</code>:</p>
<ul>
  <li>A non positive amount returns <code>rejected</code> and changes nothing.</li>
  <li>Otherwise add to the balance and return <code>balance AMOUNT</code>. From <code>idle</code> the machine moves to <code>has_money</code>. From <code>ready</code> it stays in <code>ready</code>.</li>
</ul>
<p><code>select(item)</code>:</p>
<ul>
  <li>In <code>idle</code> it returns <code>insert coin first</code>.</li>
  <li>An unknown item returns <code>unknown item</code>.</li>
  <li>An item with no stock returns <code>sold out</code>.</li>
  <li>Not enough money returns <code>need SHORTFALL more</code>, leaving the state and any existing selection untouched.</li>
  <li>Enough money records the selection, moves to <code>ready</code> and returns <code>ready NAME</code>.</li>
</ul>
<p><code>dispense()</code>: only works in <code>ready</code>, otherwise it returns <code>nothing selected</code>. When it works, decrement the stock, compute change as balance minus price, zero the balance, clear the selection, return to <code>idle</code> and return <code>dispensed NAME change CHANGE</code>.</p>
<p><code>refund()</code>: works in any state. Returns the whole balance, clears the selection, returns to <code>idle</code> and returns <code>refunded AMOUNT</code>. With a zero balance it still returns <code>refunded 0</code>.</p>
<p>You also need <code>state_name()</code> returning the current state name, and <code>stock(item)</code> returning the remaining count, or 0 when the machine has no such item.</p>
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
  levels: [
    {
      level: 1,
      title: 'The happy path',
      goal: 'Insert, select, dispense',
      description:
        'Build the three state classes and have the machine delegate every operation to the current state. An operation that is invalid in a state must return the refusal string, not raise.',
    },
    {
      level: 2,
      title: 'Refunds and edge cases',
      goal: 'Unknown items, sold out, change',
      description:
        'Refund works in every state, so it belongs on the base class. Add the unknown item and sold out branches, plus the change calculation.',
    },
    {
      level: 3,
      title: 'Reselect and top up',
      goal: 'Repeat operations from the ready state',
      description:
        'From ready a customer can still add coins and pick a different item. Reselecting without enough money leaves the previous selection in place.',
    },
  ],
  hints: [
    'Put the refusal behaviour on the base State class as the default. Child states only override what they actually allow.',
    'Give the machine small methods like add_balance, take_balance and go_to. States call those instead of poking at fields.',
    'The ready state behaves like has_money for coins and selection. Let ready inherit from has_money and override only dispensing.',
    'Do not store the state as a string and compare that string in every method. That is the if chain this pattern exists to delete.',
  ],
  editorial: `
<p>The tell for the State pattern is obvious once you look for it: every public method opens with a check of what condition the object is currently in.</p>
<h3>How to divide it</h3>
<p>The machine holds the data, meaning the slots, the balance and the current selection. The state classes hold the rules, meaning which operation is allowed and where it leads next. The machine ends up with one line per operation: call the same operation on the current state.</p>
<h3>What the base class is for</h3>
<p>Most operations in most states are refusals. Putting those refusals on the base class leaves each child state a few lines long, and a reader can see at a glance what that state permits.</p>
<h3>Common traps</h3>
<ul>
  <li>Letting states mutate machine fields directly. Going through small machine methods keeps the boundary clear.</li>
  <li>Forgetting that adding coins while in ready must not fall back to has_money.</li>
  <li>Dispensing without clearing the selection, so the next dispense grabs the stale item.</li>
  <li>Erroring on a refund when the balance is zero. The spec says it still returns refunded 0.</li>
</ul>
`,
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  tests: cases as TestCase[],
}
