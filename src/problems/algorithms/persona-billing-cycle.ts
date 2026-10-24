import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './persona-billing-cycle.leetcode.json'
import referenceJavaScript from './persona-billing-cycle.reference.js?raw'
import referencePython from './persona-billing-cycle.reference.py?raw'
import starterJavaScript from './persona-billing-cycle.starter.js?raw'
import starterPython from './persona-billing-cycle.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>Persona verifies documents such as bank statements. One useful signal in a
statement is a subscription: the same merchant charging on a regular cycle.
Given the dates of charges, work out the cycle.</p>
<ul>
  <li>A date is a string <code>"YYYY-MM-DD"</code> in the Gregorian calendar, with years from 1970 to 2100. 2000 is a leap year, 2100 is not.</li>
  <li>Dates have no time of day and no time zone. <code>"2025-01-31"</code> and <code>"2025-02-01"</code> are 1 day apart.</li>
  <li>You may use your language's date library. In JavaScript, build dates with <code>Date.UTC</code> so daylight saving time cannot shift a day.</li>
</ul>
<p>Each level adds one method to <code>class Solution</code> in Python, or one
function in JavaScript.</p>
`

const source = `
<p>A Persona Research Scientist candidate in San Francisco, interviewed in
October 2025, described the process on
<a href="https://www.glassdoor.com/Interview/Persona-Identities-Interview-Questions-E4135645_P2.htm" target="_blank" rel="noreferrer">Glassdoor</a>
(review dated 25 October 2025) as a recruiter screen and then one coding
interview with an engineer. The question was to work out a billing cycle from
the dates in a bank statement.</p>
<p>That one line is all the report gives, and it is not a Software Engineer
loop. It fits the practical style other Persona reports describe, such as a
<a href="https://www.glassdoor.com/Interview/Persona-Identities-Software-Engineer-Interview-Questions-EI_IE4135645.0,18_KO19,36.htm" target="_blank" rel="noreferrer">Software Engineer tech screen</a>
from March 2022: one hour, any language, and a question the candidate called
closer to everyday work than a typical LeetCode problem. Everything else
here is reconstructed: the fixed gap of level 1, the named cycles and the
month end rule of level 2, and the statement scan of level 3. In the real
round, ask what a cycle means before you write any date code.</p>
`

export const personaBillingCycle: Problem = {
  slug: 'persona-billing-cycle',
  title: 'Billing Cycle from a Bank Statement',
  difficulty: 'Medium',
  budgetMinutes: 40,
  companies: ['persona'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Dates', 'Hash map', 'Sorting', 'Simulation'],
  oopFocus: [
    'Parse every date once, at the edge, into something you can subtract',
    'Check monthly cycles on the calendar, not as a number of days',
    'Group rows by key in one pass, then reuse the single-series check per group',
  ],
  summary:
    "Persona's billing cycle question: find a fixed gap between charge dates, then name the cycle with month end rules, then scan a whole bank statement for subscriptions and their next charge.",
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 10,
      title: 'A fixed gap',
      goal: 'Turn dates into day numbers and compare consecutive gaps',
      description: 'Are the charges a fixed number of days apart?',
      statement: `
<p>Given the dates of a merchant's charges, sorted from oldest to newest,
return the number of days between consecutive charges if that number is the
same for every pair. Otherwise return <code>-1</code>.</p>
<p>Write <code>cycleDays(dates)</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>2 &lt;= dates.length &lt;= 10<sup>4</sup></code></li>
  <li>Every date is valid, and the dates are strictly increasing.</li>
</ul>
`,
    },
    {
      level: 2,
      minutes: 15,
      title: 'Name the cycle',
      goal: 'Fixed gaps for weeks, the calendar for months and years',
      description: 'Weekly, biweekly, monthly, yearly or none?',
      statement: `
<p>Most subscriptions are monthly, and a month is not a fixed number of days.
Name the cycle instead. Return:</p>
<ul>
  <li><code>"weekly"</code> when every gap is 7 days;</li>
  <li><code>"biweekly"</code> when every gap is 14 days;</li>
  <li><code>"monthly"</code> when the dates fall in consecutive calendar months and all of them are on one <em>anchor day</em> D;</li>
  <li><code>"yearly"</code> when the dates fall in the same month of consecutive years and all of them are on one anchor day D;</li>
  <li><code>"none"</code> otherwise.</li>
</ul>
<p>A date is on anchor day D when its day of the month is D, or when its
month has fewer than D days and it is that month's last day. So a
subscription started on January 31 is charged on February 28 (February 29 in
a leap year), March 31 and April 30.</p>
<p>Write <code>billingCycle(dates)</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>2 &lt;= dates.length &lt;= 10<sup>4</sup></code></li>
  <li>Every date is valid, and the dates are strictly increasing.</li>
</ul>
`,
    },
    {
      level: 3,
      minutes: 15,
      title: 'Scan a statement',
      goal: 'Group by merchant, filter, classify, predict',
      description: 'Find every subscription in a statement and its next charge.',
      statement: `
<p>A statement is a list of transactions <code>[date, merchant, amount]</code>,
in any order. The amount is a string with two decimals, such as
<code>"15.99"</code>. A merchant is a <em>subscription</em> when all of these
hold for its transactions:</p>
<ul>
  <li>there are at least 3 of them;</li>
  <li>they all have the same amount;</li>
  <li>no two of them are on the same date;</li>
  <li>their dates, sorted, have a cycle other than <code>"none"</code> under the level 2 rules.</li>
</ul>
<p>For each subscription return <code>[merchant, cycle, nextDate]</code>,
sorted by merchant name (plain string order, so capitals come first).
<code>nextDate</code> is when the next charge is due: 7 or 14 days after the
last charge for a weekly or biweekly cycle; for a monthly cycle, the anchor
day of the month after the last charge; for a yearly cycle, the anchor day in
the same month one year later. The anchor day is the largest day of the month
among the merchant's charges, and a month too short for it uses its last
day.</p>
<p>Write <code>recurringCharges(transactions)</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>0 &lt;= transactions.length &lt;= 3 * 10<sup>4</sup></code></li>
  <li>A merchant name is 1 to 20 letters, digits and spaces, compared exactly.</li>
  <li>Every date is valid, and every next date is at most 2100-12-31.</li>
</ul>
<p><strong>Follow-up:</strong> a hidden case has 4,000 merchants, most of them
one-off purchases. Scanning the whole statement once per merchant is 4,000
passes over 6,500 rows. How do you
get every merchant's charges in one pass?</p>
`,
    },
  ],
  hints: [
    'Level 1: turn each date into a day number once (a date object, or days since 1970 from Date.UTC). Then the gaps are subtractions, and a set of gaps with exactly one element is the answer.',
    'Level 2: weekly and biweekly are still gaps. Monthly and yearly cannot be, since January to February is 31 days and February to March is 28 or 29.',
    'For monthly, check two things: each pair of dates is one calendar month apart (year * 12 + month differs by 1), and every date is on the anchor day.',
    'What is the anchor? Any two consecutive months include one with 31 days, and in that month the date is exactly D. So D is the largest day of the month among the dates. Check every date against min(D, days in its month).',
    'Yearly is the same check with "same month, year differs by 1". Only February changes length between years, which is the 29 February case.',
    'Level 3: one pass to group rows by merchant in a hash map, then sort each group by date, filter on count, amount and duplicate dates, and reuse the level 2 check.',
  ],
  editorial: `
<h3>Clarify first</h3>
<ul>
  <li><strong>What counts as a cycle?</strong> This is the whole question. A fixed number of days works for weekly charges and fails for monthly ones, which are most subscriptions. Ask before you code, then write down the rule you agreed on.</li>
  <li><strong>What happens on the 31st?</strong> A charge set up on January 31 lands on the last day of shorter months. Banks and billing systems do this; it is the trap in this question.</li>
  <li><strong>Are the dates sorted? Can two be equal?</strong> Sorted and distinct at levels 1 and 2. At level 3 the statement is in any order.</li>
</ul>

<h3>Level 1: day numbers and one set</h3>
<pre><code>def cycleDays(self, dates):
    days = [date.fromisoformat(text) for text in dates]
    gaps = {(b - a).days for a, b in zip(days, days[1:])}
    return gaps.pop() if len(gaps) == 1 else -1</code></pre>
<p>In JavaScript, <code>Date.UTC(year, month - 1, day) / 86400000</code> is an
exact day number. Building dates in local time instead, with
<code>new Date(year, month - 1, day)</code>, is how a daylight saving change
turns a 7 day gap into 6.958. O(n).</p>

<h3>Level 2: gaps for weeks, the calendar for months</h3>
<pre><code>def _classify(days):
    pairs = list(zip(days, days[1:]))
    gaps = {(b - a).days for a, b in pairs}
    if gaps == {7}:
        return "weekly"
    if gaps == {14}:
        return "biweekly"
    anchor = max(day.day for day in days)
    if not all(day.day == min(anchor, month_length(day.year, day.month)) for day in days):
        return "none"
    if all(b.year * 12 + b.month - (a.year * 12 + a.month) == 1 for a, b in pairs):
        return "monthly"
    if all(b.year - a.year == 1 and b.month == a.month for a, b in pairs):
        return "yearly"
    return "none"</code></pre>
<p>Why the largest day is the anchor: every date is on day min(D, its month's
length), which is at most D. Any two consecutive months include a 31 day month
(February and March, April and May, and so on), and there the date is exactly
D. So for a real monthly cycle the largest day is D, and checking against it
is exact. For yearly cycles only February changes length, and "largest day
seen" settles whether a February renewal is on the 28th or the 29th.</p>
<p><code>calendar.monthrange(y, m)[1]</code> gives a month's length in Python;
<code>new Date(Date.UTC(y, m, 0)).getUTCDate()</code> does in JavaScript (day 0
of the next month is the last day of this one). O(n) per call.</p>

<h3>Level 3: group, filter, reuse</h3>
<pre><code>def recurringCharges(self, transactions):
    groups = {}
    for when, merchant, amount in transactions:
        groups.setdefault(merchant, []).append((date.fromisoformat(when), amount))
    found = []
    for merchant in sorted(groups):
        charges = sorted(groups[merchant])
        if len(charges) &lt; 3 or len({amount for _, amount in charges}) != 1:
            continue
        days = [day for day, _ in charges]
        if any(a == b for a, b in zip(days, days[1:])):
            continue
        cycle, anchor = _classify(days)
        if cycle != "none":
            found.append([merchant, cycle, next_date(days[-1], cycle, anchor).isoformat()])
    return found</code></pre>
<p>The next date for monthly is the anchor in the following month, clamped:
after 2024-01-31 with anchor 31 comes 2024-02-29. Adding 30 days, or adding
one to the month number and keeping the day, both get this wrong.</p>
<p>One pass to group, then a sort per group: O(n log n) overall for n rows.
Scanning the statement once per merchant is O(n * m) and is what the hidden
case catches.</p>

<h3>Common traps</h3>
<ul>
  <li>Calling 30 days "monthly", or treating any gap from 28 to 31 days as monthly. 2025-01-31 then 2025-03-01 is 29 days and is not a monthly cycle.</li>
  <li>Taking the first date's day as the anchor. 2025-02-28, 2025-03-31 is monthly with anchor 31.</li>
  <li>Local time in JavaScript, so a gap across a daylight saving change is not a whole number.</li>
  <li>Comparing amounts as numbers parsed from floats. They are strings with two decimals; compare the strings, or parse to cents.</li>
  <li>Forgetting that the statement is unsorted: sort each merchant's charges by date before checking gaps.</li>
  <li>Sorting merchants case-insensitively. The order is plain string order.</li>
</ul>

<h3>Follow-ups</h3>
<ul>
  <li><strong>Real statements are noisy.</strong> A charge may post a day or two late. Allow a tolerance of a few days per charge, or a majority of matching gaps rather than all of them.</li>
  <li><strong>Price changes.</strong> Allow the amount to change and stay the same from then on, and report the latest amount.</li>
  <li><strong>Missed payments.</strong> Report a gap of two months as a monthly cycle with one missing charge, which is itself a signal worth flagging.</li>
  <li><strong>Income instead of spending.</strong> The same check on deposits finds a pay cycle (weekly, biweekly, twice a month on the 15th and the last day), which is what income verification needs.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./persona-billing-cycle.tests.json').then((module) => module.default as TestCase[]),
}
