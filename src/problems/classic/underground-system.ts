import type { Problem, TestCase } from '../types'
import referencePython from './underground-system.reference.py?raw'
import runnerPython from './underground-system.runner.py?raw'
import starterPython from './underground-system.starter.py?raw'

const description = `
<h3>The idea</h3>
<p>A subway uses travel cards. A rider taps the card at the gate going in
(<strong>check in</strong>) and taps it again coming out at another station
(<strong>check out</strong>). The transit team wants to know how long trips
take between two stations.</p>

<p>This problem has two parts, like the real interview. Part 1 is the basic
tracker. Part 2 is the follow-up the interviewer asks next, and it opens once
Part 1 passes.</p>

<pre><code>class UndergroundSystem:
    def __init__(self)
    def check_in(self, card_id, station, t) -&gt; bool
    def check_out(self, card_id, station, t) -&gt; bool
    def average_time(self, start, end) -&gt; float | None</code></pre>

<h3>Trips and routes</h3>
<ul>
  <li>A card is <strong>checked in</strong> from a successful <code>check_in</code> until its next successful <code>check_out</code>.</li>
  <li>A <strong>trip</strong> goes from the check in station to the check out station. Its time is the check out time minus the check in time. It can be <code>0</code>.</li>
  <li>A trip belongs to the <strong>route</strong> <code>(start, end)</code>. Direction matters: Leyton to Waterloo is a different route from Waterloo to Leyton.</li>
  <li>A trip can start and end at the same station. Its route is <code>(station, station)</code>.</li>
  <li>A card can check in again after it checks out.</li>
</ul>

<h3>Rules for every part</h3>
<ul>
  <li><code>card_id</code> is an integer.</li>
  <li>Station names are non-empty strings with no spaces. Names are case sensitive.</li>
  <li><code>t</code> is an integer, 0 or more. Time never goes backwards: every call has a <code>t</code> equal to or bigger than the call before it.</li>
  <li>An average is a float: the sum of the trip times divided by the number of trips. The tests print it with 2 decimals, so <code>11.5</code> shows as <code>11.50</code> and <code>10 / 3</code> shows as <code>3.33</code>. <code>None</code> shows as <code>None</code>.</li>
  <li>The tests check the value every call returns.</li>
</ul>
`

export const undergroundSystem: Problem = {
  slug: 'underground-system',
  title: 'Underground System',
  difficulty: 'Medium',
  budgetMinutes: 35,
  category: 'classic',
  group: 'modelling',
  topics: ['Hash map', 'Aggregation', 'Prefix sums', 'State'],
  oopFocus: [
    'Split state that is still open from results that are final',
    'Key an aggregate by a composite (start, end) route',
    'Keep only what the questions need, and notice when a follow-up needs more',
  ],
  summary:
    'Track card check ins and check outs and report the average trip time per route, then answer for only the most recent trips.',
  description,
  levels: [
    {
      level: 1,
      minutes: 20,
      title: 'Check in, check out, average',
      goal: 'check_in, check_out and average_time',
      description: 'Record trips and report the average time per route.',
      statement: `
<h3>Part 1: check in, check out, average</h3>
<p>Build the tracker.</p>

<h3>UndergroundSystem()</h3>
<p>Start with no cards checked in and no trips.</p>

<h3>check_in(card_id, station, t)</h3>
<p>Check the card in at <code>station</code> at time <code>t</code>.</p>
<ul>
  <li>If the card is already checked in, return <code>False</code> and change nothing. The first check in keeps its station and time.</li>
  <li>Otherwise remember the station and the time, and return <code>True</code>.</li>
</ul>

<h3>check_out(card_id, station, t)</h3>
<p>Check the card out at <code>station</code> at time <code>t</code>. This finishes its trip.</p>
<ul>
  <li>If the card is not checked in, return <code>False</code> and change nothing.</li>
  <li>Otherwise record one trip on the route from its check in station to <code>station</code>, and return <code>True</code>.</li>
  <li>After that the card is no longer checked in.</li>
</ul>

<h3>average_time(start, end)</h3>
<p>Return the average time of every finished trip from <code>start</code> to <code>end</code>.</p>
<ul>
  <li>Only finished trips count. A card that is still checked in adds nothing.</li>
  <li>Return <code>None</code> when the route has no finished trip.</li>
</ul>

<h3>Example</h3>
<pre><code>system = UndergroundSystem()
system.check_in(45, "Leyton", 3)           # True
system.check_in(27, "Leyton", 10)          # True
system.check_out(45, "Waterloo", 15)       # True, trip time 12
system.check_out(27, "Waterloo", 21)       # True, trip time 11
system.average_time("Leyton", "Waterloo")  # 11.5
system.average_time("Waterloo", "Leyton")  # None, nobody went that way</code></pre>
`,
    },
    {
      level: 2,
      minutes: 15,
      title: 'Recent trips',
      goal: 'Average only the last k trips',
      description: 'The follow-up: one more method that only looks at recent trips.',
      statement: `
<h3>Part 2: recent trips</h3>
<p>The interviewer's follow-up: "The timetable changed last week, so old trips
are not useful any more. Can you give the average of only the most recent trips
on a route?"</p>
<p>Add one method. Everything from Part 1 stays the same.</p>

<pre><code>def recent_average(self, start, end, k) -&gt; float | None</code></pre>

<h3>What changes</h3>
<ul>
  <li><code>recent_average(start, end, k)</code> returns the average time of the last <code>k</code> finished trips from <code>start</code> to <code>end</code>.</li>
  <li>"Last" means the trips that checked out most recently. Trips are in the order their <code>check_out</code> calls happened, not the order they checked in.</li>
  <li>If the route has fewer than <code>k</code> trips, average all of them.</li>
  <li>Return <code>None</code> when the route has no finished trip.</li>
  <li><code>k</code> is an integer, 1 or more. Each call can ask for a different <code>k</code>.</li>
  <li><code>average_time</code> still averages every trip on the route.</li>
</ul>

<h3>Why this is harder</h3>
<p>Part 1 only needs a running total and a count per route. Once a trip is
added to the total, its time can be forgotten. But a total of 15 over 3 trips
cannot tell you what the last 2 trips took. Now each route has to remember its
trip times, in order.</p>

<h3>Example</h3>
<pre><code>system = UndergroundSystem()
system.check_in(1, "Bank", 0)              # True
system.check_out(1, "Oval", 10)            # True, trip time 10
system.check_in(2, "Bank", 12)             # True
system.check_out(2, "Oval", 16)            # True, trip time 4
system.check_in(3, "Bank", 20)             # True
system.check_out(3, "Oval", 21)            # True, trip time 1
system.average_time("Bank", "Oval")        # 5.0, all three trips
system.recent_average("Bank", "Oval", 2)   # 2.5, the trips that took 4 and 1
system.recent_average("Bank", "Oval", 10)  # 5.0, only 3 trips, so all of them
system.recent_average("Oval", "Bank", 1)   # None</code></pre>
`,
    },
  ],
  hints: [
    'Part 1: there are two kinds of state. Trips that started and did not finish, and trips that are done. Keep them in two separate maps.',
    'Open trips are keyed by card id and hold the start station and start time. That is all check_out needs to finish a trip.',
    'Finished trips are keyed by the route, the tuple (start, end). A tuple keeps the direction, so Leyton to Waterloo and Waterloo to Leyton never mix.',
    'average_time only needs a total and a count per route. Update both in check_out, and the average is one lookup and one division.',
    'Check the refusal first in both methods, and return False before you touch either map.',
    'Part 2: a total and a count forget every single trip. Keep the trip times per route, in check out order, and average the end of the list.',
    'Part 2: to answer any k with one subtraction, store running totals instead of times. Entry i is the sum of the first i trips, so the last k trips add up to sums[-1] - sums[-1 - k].',
  ],
  editorial: `
<h3>Part 1: two maps</h3>
<p>The system holds two kinds of state, with different keys and different lifetimes.</p>
<ul>
  <li>Open trips map a card id to <code>(station, t)</code>. An entry lives from check in to check out, then it is removed.</li>
  <li>Routes map a <code>(start, end)</code> tuple to what the average needs. For Part 1 that is a total time and a trip count.</li>
</ul>

<pre><code>def check_out(self, card_id, station, t):
    trip = self._open_trips.pop(card_id, None)
    if trip is None:
        return False
    start, started_at = trip
    total, count = self._routes.get((start, station), (0, 0))
    self._routes[(start, station)] = (total + t - started_at, count + 1)
    return True</code></pre>

<p>The tuple key keeps the direction for free. A key made by joining the names,
like <code>start + end</code>, can collide (<code>"ab" + "c"</code> and
<code>"a" + "bc"</code>). A key that sorts the pair throws the direction away.</p>

<p>The trap is the refusal rules. A second <code>check_in</code> that overwrites
the open trip quietly moves the start station and resets the clock. Nothing
fails until an average comes out wrong. Return early on every refusal, before
you touch a map, and "changes nothing" is true by construction.</p>

<h3>Part 2: the total forgets too much</h3>
<p>A total and a count are enough for the average of every trip, and too little
for the average of the last <code>k</code>. So stop throwing trip times away.
The simplest answer keeps a list of times per route and averages its last
<code>k</code> entries. That is O(k) per call, and it is a fine first answer to
say out loud.</p>
<p>The nicer answer stores running totals instead of the times. Entry
<code>i</code> is the sum of the first <code>i</code> trips, starting from 0.</p>

<pre><code>sums = self._routes.setdefault((start, station), [0])
sums.append(sums[-1] + t - started_at)

def recent_average(self, start, end, k):
    sums = self._routes.get((start, end))
    if sums is None:
        return None
    k = min(k, len(sums) - 1)
    return (sums[-1] - sums[-1 - k]) / k</code></pre>
<ul>
  <li>The last <code>k</code> trips add up to <code>sums[-1] - sums[-1 - k]</code>. One subtraction, whatever <code>k</code> is.</li>
  <li>The trip count is <code>len(sums) - 1</code>, so <code>average_time</code> is the same formula over every trip.</li>
  <li>The price is memory: one number per trip instead of two numbers per route.</li>
</ul>
<p>A deque that holds only the last <code>k</code> trips does not work here,
because each call can ask for a different <code>k</code>. It is the right tool
when <code>k</code> is fixed up front.</p>

<h3>What else they might ask</h3>
<ul>
  <li><strong>The slowest route.</strong> Which route has the highest average? A scan over the routes is O(routes). A heap is only worth it if the question comes far more often than trips finish.</li>
  <li><strong>A card that never checks out.</strong> Open trips pile up forever. Say how long you keep one, and what the rider is charged.</li>
  <li><strong>Many gates at once.</strong> Two gates can check the same card in at the same moment. Say where the lock goes.</li>
</ul>
`,
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  loadTests: () =>
    import('./underground-system.tests.json').then((module) => module.default as TestCase[]),
}
