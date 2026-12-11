import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './ramp-flight-tracker.leetcode.json'
import referenceJavaScript from './ramp-flight-tracker.reference.js?raw'
import referencePython from './ramp-flight-tracker.reference.py?raw'
import starterJavaScript from './ramp-flight-tracker.starter.js?raw'
import starterPython from './ramp-flight-tracker.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>You are given the flight records of a group of travelers. Each record is
a list of five strings:</p>
<pre><code>[departureAirport, departureTime, arrivalAirport, arrivalTime, userId]</code></pre>
<ul>
  <li>Times are ISO-8601 UTC strings of one fixed shape, <code>"2026-03-02T09:00:00Z"</code>. Comparing two of them as strings compares them as moments.</li>
  <li>The list is in no particular order.</li>
  <li>Every flight departs before it arrives, and the flights of one user never overlap. A user's next flight leaves from the airport the last one landed at.</li>
</ul>
<p>Level 1 is a method of the provided <code>Solution</code> class (a
top-level function in JavaScript). Level 2 is a class of its own.</p>
`

const source = `
<p>The one Ramp question with a free preview on 1point3acres:
<a href="https://www.1point3acres.com/interview/problems/company/ramp/flight-user-location" target="_blank" rel="noreferrer">Flight Tracker: User Location at a Given Time</a>.
The page marks it as a phone screen and onsite coding question for software
engineers, last asked in June 2026, and links three phone screen threads from
September 2025, April 2026 and June 2026. No level is given, so treat it as a
full time report that an intern phone screen could also draw.</p>
<p>PracHub has the same task as
<a href="https://prachub.com/coding-questions/track-users-from-flight-history" target="_blank" rel="noreferrer">Track Users From Flight History</a>,
a Ramp technical screen question filed in January 2026, in the same two
parts as here, and its
<a href="https://prachub.com/interview-guide/ramp-software-engineer-interview-questions-guide-2026" target="_blank" rel="noreferrer">Ramp guide</a>
lists it among the phone screen questions.</p>
<p>What is reconstructed: the two write-ups disagree on details. One breaks
a tie on flight count by the smaller id and the other accepts any tied user;
this version takes the smaller id. One answers an empty string for a user in
the air and the other a transit record with both airports; here the answer
is one string holding both airports. One places a user at the first
departure airport before the first flight and the other says unknown; this
version uses the airport. The record layout as a list of strings and every
example are this version's own. The 1point3acres page adds that the real
round may hand you a JSON file of flights to load and expect a few tests of
your own.</p>
`

export const rampFlightTracker: Problem = {
  slug: 'ramp-flight-tracker',
  title: 'Flight Tracker',
  difficulty: 'Medium',
  budgetMinutes: 35,
  companies: ['ramp'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Hash map', 'Sorting', 'Binary search', 'Intervals'],
  oopFocus: [
    'Group records by owner before asking anything about one owner',
    'Pay for sorting once in the constructor so every query is a binary search',
    'Pin down the interval boundaries before writing the comparison',
  ],
  summary:
    'From an unsorted list of flight records, find the user with the most flights, then answer where any user was at a given time: at an airport, in the air, or unknown.',
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 10,
      title: 'Most flights',
      goal: 'Count records per user',
      description: 'The user with the most flight records.',
      statement: `
<p>Implement <code>mostFlights(flights)</code>. Return the
<code>userId</code> that appears on the most flight records.</p>
<ul>
  <li>If several users tie, return the smallest id in plain string order.</li>
  <li>If there are no flights, return the empty string.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>flights</code> has 0 to 2 * 10<sup>5</sup> records.</li>
  <li>Airports and user ids are non-empty strings of letters, digits and underscores.</li>
</ul>
`,
    },
    {
      level: 2,
      minutes: 25,
      title: 'Where was the user',
      goal: 'Sort once, then binary search each query',
      description: 'A class that answers where a user was at a given time.',
      statement: `
<p>Implement the <code>FlightTracker</code> class:</p>
<ul>
  <li><code>FlightTracker(flights)</code> takes the same list of records as level 1.</li>
  <li><code>locationAt(userId, time)</code> returns where that user was at <code>time</code>, as a string.</li>
</ul>
<p>The answer depends on where <code>time</code> falls in the user's flights:</p>
<ul>
  <li>The user has no flights at all: <code>"unknown"</code>.</li>
  <li>Before the user's first departure: the departure airport of that first flight.</li>
  <li>In the air, which means <code>departureTime &lt;= time &lt; arrivalTime</code> for one of the flights: both airports joined by an arrow, for example <code>"BOS-&gt;ORD"</code>.</li>
  <li>Otherwise: the arrival airport of the last flight that landed at or before <code>time</code>.</li>
</ul>
<p>So at the exact departure time the user is already in the air, and at
the exact arrival time the user has landed.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>flights</code> has 0 to 2 * 10<sup>5</sup> records, and <code>locationAt</code> is called up to 2 * 10<sup>5</sup> times.</li>
  <li><code>time</code> has the same shape as the times in the records.</li>
  <li>The flights of one user never overlap, but a flight may leave at the very minute the last one landed.</li>
</ul>
<p><strong>Follow-up:</strong> scanning all of a user's flights on every
call is O(n) per query. Can the constructor do the work once so each call is
O(log n)?</p>
`,
    },
  ],
  hints: [
    'Level 1: one pass with a map from user id to a count. The tie break is a second key, not a second pass.',
    'Level 2: nothing about one user depends on another user. Group the flights by user first.',
    'Sort each user\'s flights by departure time. Because they never overlap, that is the order they were flown in.',
    'For a query, find the last flight whose departure time is at or before the query time. No such flight means the user has not left the first airport yet.',
    'With that flight in hand, one comparison is left: is the query time before its arrival time? Then the user is in the air. If not, the user is at its arrival airport.',
    'Keep the departure times of each user in their own sorted list, so bisect_right on it gives the flight index directly.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Is the list sorted?</strong> No. This is the first thing the interviewer wants to hear you ask.</li>
  <li><strong>Can one user's flights overlap?</strong> No. Without that promise the question has no single answer.</li>
  <li><strong>Where is the user at the exact departure and arrival times?</strong> In the air at departure, landed at arrival. That makes a flight the half-open interval <code>[departure, arrival)</code>.</li>
  <li><strong>Where is the user before the first flight?</strong> Ask. Here it is the first departure airport, since the user had to be there to board.</li>
  <li><strong>Can the times be compared as strings?</strong> Yes, because they are all UTC and all one shape. With mixed time zones or missing zero padding you would parse them first.</li>
</ul>

<h3>Level 1: count per user</h3>
<pre><code>def mostFlights(self, flights):
    counts = {}
    for flight in flights:
        counts[flight[4]] = counts.get(flight[4], 0) + 1
    return min(counts, key=lambda user: (-counts[user], user), default='')</code></pre>
<p>The key <code>(-count, user)</code> puts the highest count first and the
smaller id first inside a tie, so <code>min</code> returns the answer.
<code>default</code> covers the empty list. O(n) time.</p>

<h3>Level 2: sort once, search per query</h3>
<p>Group by user, sort each group by departure time, and keep the departure
times in a list of their own.</p>
<pre><code>def __init__(self, flights):
    self.trips = {}
    for origin, departs, destination, arrives, user in flights:
        self.trips.setdefault(user, []).append((departs, arrives, origin, destination))
    self.departures = {}
    for user, trips in self.trips.items():
        trips.sort()
        self.departures[user] = [trip[0] for trip in trips]</code></pre>
<p>A query needs the last flight that has left by <code>time</code>.
<code>bisect_right</code> returns the number of departures at or before
<code>time</code>, so that flight sits one index earlier.</p>
<pre><code>def locationAt(self, userId, time):
    trips = self.trips.get(userId)
    if not trips:
        return 'unknown'
    i = bisect_right(self.departures[userId], time) - 1
    if i &lt; 0:
        return trips[0][2]
    departs, arrives, origin, destination = trips[i]
    if time &lt; arrives:
        return origin + '-&gt;' + destination
    return destination</code></pre>
<p>Three outcomes, in order. No flight has left: the user is at the first
origin. The flight has left and has not landed: in the air. It has landed:
the user is at its destination, and stays there until the next departure,
which the search has already ruled out.</p>
<p><code>bisect_right</code> and not <code>bisect_left</code>: a query at the
exact departure time must count that flight as departed. The constructor is
O(n log n), each query O(log n).</p>

<h3>Common traps</h3>
<ul>
  <li>Assuming the input is in time order. The third sample is there to catch that.</li>
  <li>Searching the arrival times. It works too, but then "in the air" is the case you have to detect afterwards, and the boundary flips.</li>
  <li>Using <code>&lt;=</code> on the arrival check, which leaves the user in the air at the moment of landing.</li>
  <li>Returning the destination of the last flight for a time before the first departure.</li>
  <li>Sorting inside <code>locationAt</code>. Correct, and O(n log n) on every call.</li>
  <li>A flight that departs the minute the previous one lands. At that minute the user is in the air on the second flight, which the departure search gives for free.</li>
</ul>

<h3>Follow-ups the interviewer may reach for</h3>
<ul>
  <li><strong>Everyone's location at one time.</strong> Run the same search for every user and return a map. O(u log n).</li>
  <li><strong>Flights keep arriving.</strong> Insert into the sorted list with <code>insort</code>, O(n) per insert, or keep a balanced tree if inserts are frequent.</li>
  <li><strong>Bad data.</strong> Validate in the constructor: arrival after departure, and each flight leaving after the previous one landed. Decide with the interviewer whether to raise or to skip the record.</li>
  <li><strong>The file does not fit in memory.</strong> Partition the records by user id on disk, then process one partition at a time.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () => import('./ramp-flight-tracker.tests.json').then((module) => module.default as TestCase[]),
}
