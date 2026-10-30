import type { Problem, TestCase } from '../types'
import referencePython from './underground-system.reference.py?raw'
import runnerPython from './underground-system.runner.py?raw'
import starterPython from './underground-system.starter.py?raw'

const description = `
<h3>Objective</h3>
<p>Implement a system that records when travel cards check in and check out at stations. It reports the average trip time between two stations.</p>

<p>Implement the following class:</p>

<pre><code>class UndergroundSystem:
    def __init__(self)
    def check_in(self, card_id, station, t) -&gt; bool
    def check_out(self, card_id, station, t) -&gt; bool
    def average_time(self, start, end) -&gt; float | None</code></pre>

<h3>Trips</h3>
<ul>
  <li>A card is <strong>checked in</strong> from a successful <code>check_in</code> until its next successful <code>check_out</code>.</li>
  <li>A <strong>trip</strong> starts at the station and time of the check in, and ends at the station and time of the check out.</li>
  <li>The trip time is the check out time minus the check in time. It can be <code>0</code>.</li>
  <li>A trip belongs to the route <code>(start, end)</code>. Direction matters: a trip from <code>"Leyton"</code> to <code>"Waterloo"</code> is not a trip from <code>"Waterloo"</code> to <code>"Leyton"</code>.</li>
  <li>A trip can start and end at the same station. It belongs to the route <code>(station, station)</code>.</li>
  <li>A card can check in again after it has checked out.</li>
</ul>

<h3>UndergroundSystem()</h3>
<p>Create a system with no cards checked in and no trips.</p>

<h3>UndergroundSystem.check_in(card_id, station, t)</h3>
<p>Check the card in at <code>station</code> at time <code>t</code>. Return <code>True</code> on success.</p>
<p>Requirements:</p>
<ul>
  <li>If the card is already checked in, return <code>False</code> and change nothing. The earlier check in keeps its station and time.</li>
  <li>Otherwise record the station and time for the card and return <code>True</code>.</li>
</ul>

<h3>UndergroundSystem.check_out(card_id, station, t)</h3>
<p>Check the card out at <code>station</code> at time <code>t</code> and complete its trip. Return <code>True</code> on success.</p>
<p>Requirements:</p>
<ul>
  <li>If the card is not checked in, return <code>False</code> and change nothing.</li>
  <li>Otherwise record one completed trip from the card's check in station to <code>station</code>, with trip time <code>t</code> minus the check in time, and return <code>True</code>.</li>
  <li>After a successful check out the card is no longer checked in.</li>
</ul>

<h3>UndergroundSystem.average_time(start, end)</h3>
<p>Return the mean trip time over every completed trip from <code>start</code> to <code>end</code>.</p>
<p>Requirements:</p>
<ul>
  <li>Only completed trips count. A card that is checked in and has not checked out adds nothing.</li>
  <li>Only trips in that direction count. Trips from <code>end</code> to <code>start</code> are ignored.</li>
  <li>Return <code>None</code> when there is no completed trip from <code>start</code> to <code>end</code>.</li>
  <li>The result is a float, the sum of the trip times divided by the number of trips.</li>
</ul>

<h3>Constraints</h3>
<ul>
  <li><code>card_id</code> is an integer.</li>
  <li>Station names are non-empty strings with no spaces. Names are case sensitive.</li>
  <li><code>t</code> is an integer, 0 or more.</li>
  <li>Times never decrease. Every <code>check_in</code> and <code>check_out</code> call passes a time greater than or equal to the time of the call before it.</li>
</ul>

<h3>Important</h3>
<ul>
  <li>The tests check the return value of every <code>check_in</code>, <code>check_out</code> and <code>average_time</code> call.</li>
  <li>Each average is printed with exactly 2 decimals: <code>11.5</code> prints as <code>11.50</code> and <code>10 / 3</code> prints as <code>3.33</code>. <code>None</code> prints as <code>None</code>.</li>
  <li>A refused call changes nothing. A second <code>check_in</code> for a card that is already checked in must not change its start station or start time.</li>
</ul>

<h3>Example</h3>
<pre><code>system = UndergroundSystem()
system.check_in(45, "Leyton", 3)          # True
system.check_in(27, "Leyton", 10)         # True
system.check_out(45, "Waterloo", 15)      # True (trip time 12)
system.check_out(27, "Waterloo", 21)      # True (trip time 11)
system.average_time("Leyton", "Waterloo") # 11.5
system.average_time("Waterloo", "Leyton") # None</code></pre>
`

export const undergroundSystem: Problem = {
  slug: 'underground-system',
  title: 'Underground System',
  difficulty: 'Medium',
  budgetMinutes: 35,
  category: 'classic',
  group: 'modelling',
  topics: ['Hash map', 'Aggregation', 'State'],
  oopFocus: [
    'Split state that is still open from results that are final',
    'Key an aggregate by a composite (start, end) route',
    'Keep a running sum and count instead of every raw value',
  ],
  summary:
    'Track travel card check ins and check outs and report the average trip time per route, with one map for open trips and one for route totals.',
  description,
  levels: [],
  hints: [
    'There are two kinds of state here: trips that have started and not finished, and trips that are done. Keep them in two separate maps.',
    'Open trips are keyed by card id and hold the start station and start time. That is all check_out needs to finish a trip.',
    'Completed trips are keyed by the route, the tuple (start, end). A tuple key keeps the direction, so Leyton to Waterloo and Waterloo to Leyton never mix.',
    'average_time only needs a total and a count per route. Update both in check_out and the average is one lookup and one division.',
    'Check the refusal first in both methods and return False before touching either map.',
  ],
  editorial: `
<p>The design is two maps, because the system holds two kinds of state with different keys and different lifetimes.</p>
<ul>
  <li><code>_open_trips</code> maps a card id to <code>(station, t)</code>. An entry lives from check in to check out, then is removed.</li>
  <li><code>_routes</code> maps a <code>(start, end)</code> tuple to <code>(total_time, trip_count)</code>. An entry is created by the first completed trip on that route and only ever grows.</li>
</ul>

<pre><code>def check_out(self, card_id, station, t):
    trip = self._open_trips.pop(card_id, None)
    if trip is None:
        return False
    start, started_at = trip
    route = (start, station)
    total, trips = self._routes.get(route, (0, 0))
    self._routes[route] = (total + t - started_at, trips + 1)
    return True</code></pre>

<p>The tuple key is what makes direction matter for free. A key built by joining the names, like <code>start + end</code>, can collide (<code>"ab" + "c"</code> and <code>"a" + "bc"</code>), and a key that sorts the pair throws the direction away.</p>

<p>Storing a total and a count instead of a list of trip times keeps <code>average_time</code> O(1) and memory proportional to the number of routes, not trips. <code>check_in</code>, <code>check_out</code> and <code>average_time</code> are each one or two dict operations.</p>

<p>The trap is the refusal rules. A second <code>check_in</code> that overwrites the open trip silently moves the start station and resets the clock, and nothing fails until an average comes out wrong. A <code>check_out</code> for an unknown card has to return before it touches <code>_routes</code>. Returning early on the refusal in both methods keeps "changes nothing" true by construction.</p>
`,
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  loadTests: () =>
    import('./underground-system.tests.json').then((module) => module.default as TestCase[]),
}
