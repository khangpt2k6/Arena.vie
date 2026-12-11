import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './palantir-stock-daily-totals.leetcode.json'
import referenceJavaScript from './palantir-stock-daily-totals.reference.js?raw'
import referencePython from './palantir-stock-daily-totals.reference.py?raw'
import starterJavaScript from './palantir-stock-daily-totals.starter.js?raw'
import starterPython from './palantir-stock-daily-totals.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const source = `
<p>Reported as the one coding question of a Palantir Software Engineer
intern technical screen in October 2026
(<a href="https://prachub.com/interview-experiences/palantir-intern-software-engineer-interview-experience-one-coding-question-on-summing-stock-prices-by-day" target="_blank" rel="noreferrer">PracHub, published 30 October 2026</a>).
The candidate was given one list of (day, price) pairs per stock, three
stocks, with days written like 5/1 and 5/8, and was asked for the total on
each day, using a stock's previous value on a day it has no price. PracHub
also files it as a practice question,
<a href="https://prachub.com/coding-questions/daily-totals-of-several-stocks-prices-with-missing-days-carried-forward" target="_blank" rel="noreferrer">Daily Totals of Several Stocks' Prices with Missing Days Carried Forward</a>.
This is a single report.</p>
<p>The report gives one example and no limits. In that example the first
day's total includes a stock whose first price comes later, counted at that
first price. The rule for a stock that starts late is read off that example,
and it is the part to confirm with the interviewer. The M/D day format with
no year is from the report. The limits, the promise that each list arrives
in calendar order, and every example here are this version's own.</p>
`

export const palantirStockDailyTotals: Problem = {
  slug: 'palantir-stock-daily-totals',
  title: 'Daily Totals of Stock Prices',
  difficulty: 'Medium',
  budgetMinutes: 30,
  companies: ['palantir'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Arrays', 'Sorting', 'Two pointers', 'Simulation'],
  oopFocus: [
    'Sort days by month and day as numbers, not as text',
    'Walk each sorted list once with a pointer instead of searching it per day',
    'Pin down the rule for a gap before the first record by asking',
  ],
  summary:
    'Several stocks report prices on different days. Total them for every day that appears, carrying a stock\'s last price over the days it skips (Palantir intern technical screen, October 2026).',
  source,
  description: '',
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 25,
      title: 'Daily totals',
      goal: 'Merge sparse price lists on one sorted list of days',
      description: 'Total every stock on every day, filling the days a stock skips.',
      statement: `
<p>You track several stocks. <code>priceLists[i]</code> is the history of
stock <code>i</code>: a list of <code>[day, price]</code> records. Each
stock only has a price on some days.</p>
<p>Implement <code>dailyTotals(priceLists)</code>. For every day that
appears anywhere in the input, return the total of all the stocks' prices on
that day.</p>
<ul>
  <li>A day is a string <code>"M/D"</code>, month then day of the month, with no leading zeros and no year. All days are in the same year, so <code>"9/30"</code> comes before <code>"10/2"</code>, and <code>"10/2"</code> before <code>"10/15"</code>.</li>
  <li>Every stock counts in every total. If a stock has a record on the day, use that price.</li>
  <li>If it has no record on the day, use its price from the latest earlier day it has one.</li>
  <li>If it has no earlier record either, use the price of its first record.</li>
</ul>
<p>Return a list of <code>[day, total]</code> pairs, one per distinct day,
in calendar order.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>priceLists</code> has 1 to 100 stocks, and every stock has at least one record.</li>
  <li>The records of one stock are in calendar order, with at most one record per day.</li>
  <li>Every day is a valid <code>"M/D"</code> with the month from 1 to 12.</li>
  <li>Every price is a whole number from 0 to 10<sup>6</sup>.</li>
  <li>There are at most 20,000 records in total.</li>
</ul>
<p><strong>Follow-up:</strong> with S stocks and D distinct days, filling
every stock on every day costs S * D steps even when the lists are short.
Can you get every total from the records alone, in one pass over the sorted
days?</p>
`,
    },
  ],
  hints: [
    'Start with the list of distinct days. A set gathers them, but they then need sorting, and "10/2" sorts before "9/30" as text.',
    'Split each day on the slash and sort by the pair (month, day) as numbers.',
    'Each stock\'s records are already in calendar order, and so is your day list. Walk the days once per stock with a pointer into its records, and remember the current price.',
    'The current price starts as the price of the stock\'s first record. That one line covers the days before the stock has any record.',
    'When the pointer\'s record is on the current day, take its price and move the pointer on. Either way, add the current price to that day\'s total.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>What does a stock contribute before its first price?</strong> The prompt only says to use the previous value. The reported example counts a late stock at its first price on the earlier days. The other reading, counting it as 0, is just as natural, so ask. This version uses the first price.</li>
  <li><strong>How are days ordered?</strong> By calendar, within one year. "5/10" is after "5/8".</li>
  <li><strong>Are the lists sorted?</strong> Here, yes. If not, sort each one with the same key first.</li>
  <li><strong>Can a stock have two prices on one day?</strong> Not here. If it could, ask which one wins.</li>
</ul>

<h3>The approach</h3>
<p>There are two jobs: put the days in order, and fill each stock's gaps.
Do them separately.</p>
<p>Collect every day in a set and sort it by (month, day) as numbers. Then
handle one stock at a time. Its records and the day list are both in
calendar order, so a single pointer is enough: the pointer sits on the
stock's next unread record, and <code>current</code> holds the price that
applies today.</p>
<pre><code>def dailyTotals(self, priceLists):
    def calendar_order(day):
        month, date = day.split("/")
        return (int(month), int(date))

    days = sorted({day for records in priceLists for day, _ in records}, key=calendar_order)
    totals = [0] * len(days)
    for records in priceLists:
        current = records[0][1]      # stands in before the first record
        upcoming = 0
        for index, day in enumerate(days):
            if upcoming &lt; len(records) and records[upcoming][0] == day:
                current = records[upcoming][1]
                upcoming += 1
            totals[index] += current
    return [[day, total] for day, total in zip(days, totals)]</code></pre>
<p>Every day of a stock is in the day list, so the pointer never skips a
record: when the walk reaches that day, the record is the one under the
pointer. Sorting the days is O(D log D) and the fill is O(S * D) for S
stocks and D distinct days. D is at most 366, since the days have no
year.</p>

<h3>The follow-up: totals from the changes alone</h3>
<p>The total only moves when some stock reports. Start from the sum of every
stock's first price, which is the total on a day before anything has
changed. Then each record after a stock's first one changes the total by
its price minus the stock's previous price, on its day and from then on.</p>
<pre><code>change = defaultdict(int)
running = 0
for records in priceLists:
    running += records[0][1]
    for (_, before), (day, price) in zip(records, records[1:]):
        change[day] += price - before
answer = []
for day in days:
    running += change[day]
    answer.append([day, running])</code></pre>
<p>A stock's first record adds no change, because the stock was already
counted at that price. This is O(R + D log D) for R records, and it never
touches a (stock, day) pair that has no record.</p>

<h3>Common traps</h3>
<ul>
  <li>Sorting the day strings as text. <code>"10/15" &lt; "10/2" &lt; "9/30"</code> as strings.</li>
  <li>In JavaScript, <code>sort()</code> with no comparator sorts as text even if you convert the parts to numbers first. Pass a comparator.</li>
  <li>Leaving a stock out of the total on days before its first record, when the interviewer wanted it carried back.</li>
  <li>Treating a price of 0 as "no price". Compare days, or test for <code>None</code>, never the truthiness of the price.</li>
  <li>Searching a stock's whole list for every day. It works at these sizes, but the pointer is shorter to write and easier to explain.</li>
</ul>

<h3>Follow-ups the interviewer may reach for</h3>
<ul>
  <li><strong>Days carry a year.</strong> The key becomes (year, month, day), or parse to a date object. Nothing else changes.</li>
  <li><strong>A total for every calendar day, not only the days that appear.</strong> Walk the calendar from the first day to the last and carry the running total across the days with no change.</li>
  <li><strong>The prices arrive as a stream.</strong> Keep each stock's latest price and the running total. A new record adjusts the total by the difference.</li>
  <li><strong>Count a late stock as 0 instead.</strong> Start <code>current</code> at 0, or in the second version start <code>running</code> at 0 and treat the first record as a change from 0.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () => import('./palantir-stock-daily-totals.tests.json').then((module) => module.default as TestCase[]),
}
