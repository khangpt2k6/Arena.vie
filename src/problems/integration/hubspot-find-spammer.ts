import type { Problem, TestCase } from '../types'
import referenceJavaScript from './hubspot-find-spammer.reference.js?raw'
import referencePython from './hubspot-find-spammer.reference.py?raw'
import runnerJavaScript from './hubspot-find-spammer.runner.js?raw'
import runnerPython from './hubspot-find-spammer.runner.py?raw'
import starterJavaScript from './hubspot-find-spammer.starter.js?raw'
import starterPython from './hubspot-find-spammer.starter.py?raw'

const description = `
<h3>Objective</h3>
<p>Find the spammer among <code>n</code> users of a messaging product, asking
the message log as few questions as possible.</p>

<p>You are given a message log by the test harness. You must use it as-is:</p>

<pre><code># Python
log.has_messaged(a, b)   # True if user a ever messaged user b

// JavaScript
log.hasMessaged(a, b)    // true if user a ever messaged user b</code></pre>

<p>Write one function, the way the interviewer asks for it. Nothing is kept
between searches, so there is no class to build:</p>

<pre><code># Python
def find_spammer(log, users: int) -&gt; int

// JavaScript
function findSpammer(log, users)   // returns a number</code></pre>

<h3>The spammer</h3>
<ul>
  <li>Users are numbered <code>0</code> to <code>users - 1</code>.</li>
  <li>A user is the spammer when they messaged every other user and no other user messaged them.</li>
  <li>There is at most one spammer. If two users both qualified, one would have messaged the other, and the other could not qualify.</li>
  <li>With a single user, that user is the spammer: there is nobody they failed to message and nobody who messaged them.</li>
</ul>

<h3>The log</h3>
<ul>
  <li><code>has_messaged(a, b)</code> returns a boolean. It says nothing about <code>b</code> messaging <code>a</code>.</li>
  <li>Every call is counted.</li>
  <li>It raises an error (<code>ValueError</code> in Python) when <code>a</code> or <code>b</code> is not a user, or when <code>a == b</code>. Never ask about a user and themselves.</li>
  <li>There is no other way to learn about the users. Do not try to read the log's internals.</li>
</ul>

<h3>find_spammer(log, users)</h3>
<p>Search <code>users</code> users through <code>log</code>. Return the
spammer's number, or <code>-1</code> when there is no spammer.</p>
<p>Requirements:</p>
<ul>
  <li>Make at most <code>3 * (users - 1)</code> calls to <code>has_messaged</code> (<code>hasMessaged</code> in JavaScript). With one user that is 0 calls.</li>
  <li>The answer has to be proved by the calls you made. Returning a user you have not checked against everyone is a guess, and some cases are built so that the obvious guess is wrong.</li>
</ul>

<h3>Constraints</h3>
<ul>
  <li><code>users</code> is an integer from 1 to 3,000.</li>
  <li>The log answers the same pair the same way every time.</li>
</ul>

<h3>Important</h3>
<p>For every search the runner prints the answer and whether the call count stayed inside the limit: <code>calls within L</code>, or <code>calls over: C made, limit L</code>. Both lines are judged, so a correct answer found by asking about every pair still fails.</p>
<p>Checking every user against every other user takes about <code>users * users</code> calls. Some cases are built so that this stays expensive even with an early exit.</p>

<h3>Example</h3>
<pre><code># 4 users. User 2 messaged 0, 1 and 3, and nobody messaged user 2.
# Also 0 messaged 1, 1 messaged 3 and 3 messaged 0.
find_spammer(log, 4)   # 2, using at most 9 calls

# 3 users. 0 and 1 messaged each other, 0 messaged 2.
find_spammer(log, 3)   # -1</code></pre>
`

const source = `
<p>HubSpot interviewers asked this in a 2025 onsite as a variant of Find the
Celebrity, with the follow-up "now do it with the fewest
<code>hasMessaged</code> calls".</p>
<p>LinkedIn asks the plain version, LeetCode 277 Find the Celebrity, in
onsite coding: an
<a href="https://leetcode.com/discuss/post/7645779/linkedin-interview-experience-software-e-4ueh/" target="_blank" rel="noreferrer">IC2 candidate</a>
(March 2026) and a
<a href="https://leetcode.com/discuss/post/7611072/linkedin-sde-interview-experience-bangal-zkfs/" target="_blank" rel="noreferrer">Systems and Infrastructure candidate</a>
(February 2026) both had it in their first DSA round.</p>
`

export const hubspotFindSpammer: Problem = {
  slug: 'hubspot-find-spammer',
  title: 'Find the Spammer',
  difficulty: 'Medium',
  budgetMinutes: 30,
  companies: ['hubspot', 'linkedin'],
  category: 'integration',
  group: 'integration',
  topics: ['Graphs', 'Two pointers', 'Elimination', 'Call budget'],
  oopFocus: [
    'Treat a collaborator call as the cost to minimise, not the CPU',
    'Split a search into a cheap elimination pass and a proving pass',
    'Never ask a collaborator a question you already have the answer to',
    'Write a plain function when there is no state to keep between calls',
  ],
  summary:
    'Among n users, find the one who messaged everyone and heard from no one, using a judge-written log and at most 3(n - 1) calls to has_messaged.',
  description,
  source,
  functional: true,
  levels: [],
  hints: [
    'One call about a pair (a, b) always rules out one of the two users. Work out which one for each answer.',
    'If a did not message b, a cannot be the spammer. If a did message b, b received a message, so b cannot be the spammer.',
    'Walk the users once keeping a single candidate. Each user either replaces the candidate or is ruled out. That is users - 1 calls.',
    'The survivor is only a candidate. Prove it: it messaged everyone else and nobody else messaged it. That is up to 2 * (users - 1) more calls.',
    'The first pass already saw the candidate message every user after it. Skipping those questions in the proof is a nice touch, but the limit does not require it.',
  ],
  editorial: `
<p>This is LeetCode 277, Find the Celebrity, turned inside out: the celebrity is known by everyone and knows nobody, the spammer messaged everyone and heard from nobody. HubSpot interviewers used it in a 2025 onsite and asked specifically for the fewest <code>hasMessaged</code> calls, so the call count is what is judged here, not only the answer.</p>

<h3>Why one call rules out one user</h3>
<p>Ask <code>has_messaged(a, b)</code>. If the answer is <code>False</code>, <code>a</code> skipped somebody and is not the spammer. If it is <code>True</code>, <code>b</code> received a message and is not the spammer. Either way one of the two is out. Starting from <code>n</code> users, <code>n - 1</code> calls leave one survivor.</p>

<pre><code>candidate = 0
for user in range(1, n):
    if not log.has_messaged(candidate, user):
        candidate = user          # candidate skipped someone, user may still qualify</code></pre>
<p>The two passes are small helper functions next to <code>find_spammer</code>.
The interview asks for a function, and there is nothing to remember from one
search to the next, so a class would only add a constructor.</p>

<h3>Why the survivor still needs proving</h3>
<p>Elimination only says nobody else can be the spammer. It does not say the survivor is one. With nobody messaging anybody, the walk ends on the last user, who messaged nobody. So check the survivor against every other user in both directions, stopping at the first failure. That is at most <code>2(n - 1)</code> calls, <code>3(n - 1)</code> in all.</p>
<p>The first pass already asked <code>has_messaged(candidate, user)</code> for every user after the candidate and got <code>True</code> each time, so the proof can skip those. The reference does, which brings the worst case to about <code>2(n - 1) + candidate</code>.</p>

<h3>The trap</h3>
<p>The tempting answer checks each user in turn until one passes. With an early exit it often looks cheap on random data. The ladder cases break it: every user messaged everyone below them, so user <code>u</code> passes <code>u</code> checks before failing, and the total is quadratic. Correct answers, wrong call count.</p>

<h3>Follow-ups interviewers push</h3>
<ul>
  <li><strong>Is 3(n - 1) the best possible?</strong> No algorithm can do better than about <code>3n - floor(log2 n) - 3</code> in the worst case. Reusing answers from the elimination pass, as the reference does, gets close.</li>
  <li><strong>The log is a slow network call.</strong> Cache answers per pair so nothing is asked twice, batch the proof calls, and say what happens to the count when a call fails and is retried.</li>
  <li><strong>Parallel.</strong> The elimination pass is a tournament. Split the users into pairs, eliminate in rounds, and the survivor comes out in about <code>log2 n</code> rounds of parallel calls.</li>
  <li><strong>Near spammers.</strong> Return everyone who messaged at least 90% of users and heard from at most one. The one-call-rules-one-out trick no longer holds, and the honest answer is that it needs far more calls.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: { python: runnerPython, javascript: runnerJavaScript },
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./hubspot-find-spammer.tests.json').then((module) => module.default as TestCase[]),
}
