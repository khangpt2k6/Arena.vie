import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './stripe-merchant-alerts.leetcode.json'
import referenceJavaScript from './stripe-merchant-alerts.reference.js?raw'
import referencePython from './stripe-merchant-alerts.reference.py?raw'
import starterJavaScript from './stripe-merchant-alerts.starter.js?raw'
import starterPython from './stripe-merchant-alerts.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>You are given payment logs. Raise alerts when a merchant starts failing.
Each log is a string <code>"timestamp,merchantId,statusCode,count"</code>: at
second <code>timestamp</code>, <code>merchantId</code> had <code>count</code>
requests that ended with <code>statusCode</code>. For example
<code>"7,shopA,503,2"</code>.</p>
<ul>
  <li>Status <code>200</code> is a success. Every other status is a failure.</li>
  <li>Logs are sorted by timestamp, and several logs can share a second.</li>
  <li>The <strong>window</strong> at second <code>T</code> holds every log with a timestamp from <code>T - 29</code> to <code>T</code>, inclusive, including all the logs at second <code>T</code> wherever they sit in the list.</li>
  <li>Alerts are kept per pair of merchant and failure code. While a pair's alert is active it does not trigger again.</li>
</ul>
<p>An alert event is written <code>"timestamp,eventType,merchantId,statusCode"</code>,
where <code>eventType</code> is <code>TRIGGER</code> or <code>RESOLVE</code>.
Return the events sorted by timestamp, then merchant id, then status code,
then event type (each ascending).</p>
<p>Implement the following methods in the provided <code>Solution</code> class
(top-level functions in JavaScript). Each level adds one method. The same
logs can give different answers at each level.</p>
`

const source = `
<p>A Stripe online assessment from August 2026, posted on
<a href="https://leetcode.com/discuss/post/8489559/" target="_blank" rel="noreferrer">LeetCode Discuss</a>
by a candidate who applied through Stripe's website (the level is not
stated). It is one question in three parts, all tests have to pass, and the
author says the prompt runs to three screens of text for one hour of work.
The post gives the rules for each part: a 30 second window ending at the
log's second, alerts per merchant and status code, every status other than
200 counts as an error, output lines of timestamp, event type, merchant and
code sorted on those fields, and no repeat alert while one is active. Part 1
triggers at 5 failures of one code in the window. Part 2 also needs those
failures to exceed 1% of the merchant's 200 volume in the same window. Part
3 resolves an alert at a log for that merchant once the window no longer
meets the conditions, after which it can trigger again.</p>
<p>PracHub lists the same question as "Detect Trigger and Resolve Events"
(Stripe, hard); only its title was visible. No intern report names it, so
treat it as an OA question an intern can get, not a confirmed intern one.
The post does not settle two details, so they are this version's choices:
the window at a log includes the other logs of the same second, and a log
checks only its own code for a trigger, while it checks every active code of
its merchant for a resolve. The samples here are new, not the post's.</p>
`

export const stripeMerchantAlerts: Problem = {
  slug: 'stripe-merchant-alerts',
  title: 'Merchant Error Alerts',
  difficulty: 'Medium',
  budgetMinutes: 45,
  companies: ['stripe'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Sliding window', 'Hash table', 'Queue', 'Simulation'],
  oopFocus: [
    'Keep running window totals and update them as logs enter and leave',
    'Write the trigger condition once and reuse it for resolving',
    'Generate events in any order, then sort them by the key the spec gives',
  ],
  summary:
    "Stripe's three part alerting OA: trigger on 5 failures of a code in a 30 second window, then only when failures beat 1% of successes, then resolve and re-trigger.",
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 15,
      title: 'Five failures in 30 seconds',
      goal: 'Count failures per merchant and code inside a sliding window',
      description: 'Trigger when one code fails often enough.',
      statement: `
<p>Implement <code>triggerAlerts(logs)</code>. Return the alert events.</p>
<ul>
  <li>Process the logs one second at a time. At second <code>T</code>, look at each log of that second with a failure code, in list order.</li>
  <li>If its merchant and code have no active alert and the window at <code>T</code> holds at least <strong>5</strong> failures of that code for that merchant (the sum of the counts), write a <code>TRIGGER</code> at <code>T</code>. The alert stays active from then on.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>0 &lt;= logs.length &lt;= 10<sup>4</sup></code></li>
  <li><code>0 &lt;= timestamp &lt;= 10<sup>9</sup></code>, <code>1 &lt;= count &lt;= 10<sup>4</sup></code>, and status codes have three digits.</li>
  <li>Merchant ids are letters and digits.</li>
</ul>
`,
    },
    {
      level: 2,
      minutes: 10,
      title: 'Against success volume',
      goal: 'Track the merchant\'s successes in the same window and compare without floats',
      description: 'Failures must also be significant next to the merchant\'s successes.',
      statement: `
<p>Implement <code>triggerAlertsWithVolume(logs)</code>. Return the alert
events. A trigger now needs both:</p>
<ul>
  <li>at least 5 failures of that code for that merchant in the window, as in level 1, and</li>
  <li>those failures are <strong>more than 1%</strong> of the merchant's successes in the same window: <code>failures &gt; successes / 100</code>, where <code>successes</code> is the sum of the counts of that merchant's <code>200</code> logs in the window.</li>
</ul>
<p>Alerts still never resolve in this level.</p>
<!-- examples -->
`,
    },
    {
      level: 3,
      minutes: 20,
      title: 'Resolve',
      goal: 'Re-check a merchant\'s active alerts whenever it logs, and allow re-triggering',
      description: 'Alerts now resolve when the problem goes away.',
      statement: `
<p>Implement <code>alertsWithResolve(logs)</code>. Return the alert events.
Triggers follow the level 2 rules, and alerts can now resolve.</p>
<ul>
  <li>At a second <code>T</code> when a merchant has at least one log, each of its active alerts whose conditions no longer hold in the window at <code>T</code> resolves: write a <code>RESOLVE</code> at <code>T</code>.</li>
  <li>An alert resolves only at a second when its merchant logs something, of any status.</li>
  <li>Once resolved, the pair can trigger again later, under the same rules.</li>
</ul>
<!-- examples -->
`,
    },
  ],
  hints: [
    'Parse each log into (timestamp, merchant, code, count) with integers. Comparing "404" and "500" as strings happens to work, but the window arithmetic will not.',
    'Group the logs by second. Add every log of a second to the window before checking anything at that second.',
    'Keep the window as a queue. When second T arrives, pop logs older than T - 29 from the front and subtract their counts from the running totals.',
    'Two dictionaries are enough: failures by (merchant, code) and successes by merchant. Compare failures * 100 > successes so there is no float.',
    'Collect events as tuples (timestamp, merchant, code, type) and sort them once at the end. TRIGGER and RESOLVE sort as strings.',
  ],
  editorial: `
<h3>The window as running totals</h3>
<p>Recounting the window for every log is <code>O(n * w)</code> and times out
when many logs share a window. Logs arrive sorted, so the window is a
queue:</p>
<pre><code>for each second T:
    add every log at T to the queue and to the totals
    while queue[0].timestamp &lt; T - 29:
        remove it from the front and from the totals
    check triggers, then resolves</code></pre>
<p>Each log enters and leaves once: <code>O(n)</code> plus the final sort.</p>

<h3>One condition, three levels</h3>
<pre><code>def firing(merchant, code):
    fails = failures[(merchant, code)]
    return fails &gt;= 5 and (not volume or fails * 100 &gt; successes[merchant])</code></pre>
<p>Level 1 is <code>volume = False</code>. Level 2 turns it on. Level 3 calls
the same function to decide a resolve: an alert resolves exactly when
<code>firing</code> turns false at a second its merchant logs.</p>

<h3>Triggers and resolves</h3>
<ul>
  <li><strong>Trigger</strong>: for each failure log at <code>T</code>, if its pair is not active and <code>firing</code>, mark it active and record <code>(T, merchant, code, "TRIGGER")</code>.</li>
  <li><strong>Resolve</strong> (level 3): for each merchant with a log at <code>T</code>, for each of its active codes, if not <code>firing</code>, deactivate and record a <code>RESOLVE</code>.</li>
</ul>
<p>Within one second the window is fixed, so a pair cannot both trigger and
resolve at the same <code>T</code>. A different code of the same merchant can,
which is why the output sort includes the status code.</p>

<h3>Common traps</h3>
<ul>
  <li>An off-by-one in the window. It is <code>[T - 29, T]</code>, 30 seconds, so a log at <code>T - 30</code> is out.</li>
  <li>Checking a log before the rest of its second is added. A hidden case with a success in the same second catches it.</li>
  <li><code>failures / successes &gt; 0.01</code> with zero successes, or float rounding near exactly 1%.</li>
  <li>Using the merchant's total failures across codes instead of the one code.</li>
  <li>Resolving at seconds when the merchant did not log.</li>
  <li>Printing events in the order found. The spec's sort puts a merchant's lower code first even when it happened second.</li>
</ul>

<h3>Follow-ups</h3>
<ul>
  <li><strong>Logs out of order.</strong> Buffer by second and process a second only after a watermark passes it.</li>
  <li><strong>Many merchants, few alerts.</strong> Only merchants with an active alert need a resolve check, so keep active alerts in their own index.</li>
  <li><strong>Per merchant thresholds.</strong> Pass the rule in as data rather than constants, the way a real alerting system would.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./stripe-merchant-alerts.tests.json').then((module) => module.default as TestCase[]),
}
