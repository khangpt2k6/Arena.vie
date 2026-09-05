import type { Problem, TestCase } from '../types'
import cases from './elevator-system.tests.json'
import referencePython from './elevator-system.reference.py?raw'
import runnerPython from './elevator-system.runner.py?raw'
import starterPython from './elevator-system.starter.py?raw'

const description = `
<p>The elevator bank is the design interview people fail for the wrong reason. The dispatch rule is written out for you here, so nothing is left to taste. What is being judged is where you put the logic: a cabin that drives itself, and a system that only decides who goes.</p>

<h3>Setup</h3>
<p><code>ElevatorSystem(elevators, floors)</code> builds cabins numbered from 0, all parked on floor 1, all idle and in service. Floors run from 1 to <code>floors</code>. A floor outside that range raises <code>ValueError('bad floor: 6')</code> and a direction other than <code>up</code> or <code>down</code> raises <code>ValueError('bad direction: sideways')</code>.</p>

<h3>A cabin owns three things</h3>
<p>Its floor, its direction, and the set of floors it still owes a stop. Direction is <code>up</code>, <code>down</code> or <code>idle</code>. After any change to the stops, the direction is recomputed by this rule, and only this rule:</p>
<ul>
  <li>Still <code>up</code> if a stop is above the current floor, still <code>down</code> if a stop is below it.</li>
  <li>Otherwise take the direction of whatever remains, above before below.</li>
  <li>With nothing above and nothing below, <code>idle</code>. A stop on the floor the cabin already occupies leaves it idle until the door opens.</li>
</ul>

<h3>A tick</h3>
<p><code>step()</code> walks the cabins in id order and gives each one exactly one action, collecting the events it produced.</p>
<ol>
  <li>The current floor is a stop: drop it, recompute the direction, and report <code>E0 open 3</code>. The cabin does not move this tick.</li>
  <li>Otherwise, with stops outstanding: recompute the direction, move one floor, and report <code>E0 move 4 up</code> with the floor it arrived at.</li>
  <li>Otherwise: go idle and report nothing.</li>
</ol>
<p>An out of service cabin does nothing at all.</p>

<h3>Dispatch</h3>
<p><code>request_external(floor, direction)</code> scores every in service cabin and gives the call to the best one, returning its id. With no cabin in service it returns -1 and the call is dropped. For a cabin standing on floor <code>c</code>, with <code>d = abs(floor - c)</code>:</p>
<ul>
  <li>Idle: the score is <code>d</code>.</li>
  <li>Going up, the call is up, and the floor is at or above <code>c</code>: the score is <code>d</code>.</li>
  <li>Going down, the call is down, and the floor is at or below <code>c</code>: the score is <code>d</code>.</li>
  <li>Anything else: the score is <code>d + floors</code>, because the cabin has to finish its sweep first.</li>
</ul>
<p>Lowest score wins, and a tie goes to the lowest id.</p>
<p><code>request_internal(elevator_id, floor)</code> is a button pressed inside one cabin. It is never dispatched anywhere, and it is ignored when that cabin is out of service.</p>

<h3>Service</h3>
<p><code>set_service(elevator_id, in_service)</code> toggles a cabin. Taking one out empties its stops and hands each of them, in ascending floor order, to the in service cabin with the smallest absolute distance, ties by lowest id. With nothing left in service those stops are lost. Putting a cabin back returns it idle and empty. Its direction reads <code>oos</code> in the status line while it is out.</p>

<h3>Status</h3>
<p><code>status()</code> joins one segment per cabin with <code> | </code>, each shaped <code>E0 3 up 5,7</code>, stops sorted ascending, or <code>-</code> when there are none.</p>
`

export const elevatorSystem: Problem = {
  slug: 'elevator-system',
  title: 'Elevator Bank',
  difficulty: 'Hard',
  category: 'classic',
  topics: ['Simulation', 'State machine', 'Dispatch'],
  oopFocus: [
    'Give the cabin its own state machine instead of driving it from outside',
    'Keep dispatch policy separate from movement',
    'Recompute derived state in one place, never at every call site',
  ],
  summary:
    'A multi cabin elevator bank with a scored dispatcher, a sweeping cabin, and stops that get reassigned when a cabin goes out of service.',
  description,
  levels: [],
  hints: [
    'Write the direction rule as one method on the cabin and call it after every change to the stops. Scattering it is what makes this problem go wrong.',
    'A stop set plus the recompute rule is the whole sweep. There is no queue and no sorting.',
    'Opening a door consumes the tick. A cabin that arrives and opens in the same step passes half the suite and fails the other half.',
    'The score function is four cases and no more. Write it exactly as stated rather than inventing a distance heuristic.',
    'Reassignment on out of service is a different rule from dispatch. It is nearest cabin by absolute distance, with no direction term at all.',
  ],
  editorial: `
<p>Two objects, and the split between them is the entire answer.</p>
<h3>The cabin is a state machine</h3>
<p><code>Elevator</code> knows its floor, direction and stops, and knows how to take one step. It has no idea how many cabins exist or how calls are scored. Once the direction rule lives in a single <code>retarget</code> method, the sweep behaviour falls out for free: keep going while there is work ahead, turn when there is not.</p>
<h3>The system is a dispatcher</h3>
<p><code>ElevatorSystem</code> scores, assigns, and steps everyone in order. It never sets a floor or a direction directly. That is why the out of service rule is only a few lines: pull the stops off one cabin and hand them to others through the same <code>add_stop</code> the dispatcher already uses.</p>
<h3>Why the door costs a tick</h3>
<p>Modelling arrival and opening as two ticks is not fussiness, it is what makes the timeline testable and it matches every real controller. It also forces the stop to be removed at the moment the door opens rather than at the moment the cabin arrives, which keeps the status line honest for anyone watching.</p>
<h3>Common traps</h3>
<ul>
  <li>Recomputing the direction only when a stop is added, so a cabin sails past the top of its sweep.</li>
  <li>Treating the stop set as a queue in insertion order, which produces a lift that yo yos.</li>
  <li>Dispatching an internal button press, which sends another cabin to a floor nobody called from.</li>
  <li>Leaving stops on a cabin that goes out of service, so those calls are never answered.</li>
  <li>Reusing the dispatch score for reassignment. There is no call direction to compare against there.</li>
</ul>
`,
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  tests: cases as TestCase[],
}
