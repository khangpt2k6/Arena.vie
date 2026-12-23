import { defineCodebase } from '../build'
import { hidden, solution, workspace } from './files.gen'

export const debugPayrollRun = defineCodebase({
  slug: 'debug-payroll-run',
  title: 'Debug: Payroll Run',
  difficulty: 'Advanced',
  budgetMinutes: 75,
  companies: ['stripe'],
  category: 'debug',
  group: 'debugging',
  topics: ['Debugging', 'Money', 'Dates', 'Caching', 'Shared state', 'Data cleaning'],
  oopFocus: [
    'Tracing one wrong number back through five modules to the line that made it',
    'Spotting when two reports share a cause, and when one report has two',
    'Telling a bug apart from code that only looks odd',
  ],
  source: `
<p>Built in the shape of a bug squash round: a repository you did not write,
reports in the words of the people who use it, and hidden tests. Stripe's
onsite has one, Amazon's 2026 OA ends with a repository debugging task, and
Adobe's FY27 intern loop added a bug fix question. The payroll domain, the
code and the bugs are this site's own.</p>
`,
  summary:
    'Seven complaints against a September payroll preview, spread over ten modules: money parsing, business days, effective-dated raises, a cache, imported state codes and a 401(k) limit.',
  hints: [
    'Start with python main.py. The crash names a date. Which function raises it, and what does "in force" mean in the README?',
    'Reports 1 and 2 are one bug. Once it is fixed, run main.py again and compare every row with the numbers in the reports.',
    'Dana and Marco both depend on counting business days. Count September by hand: is the last day counted?',
    'Marco still looks wrong after the day count is fixed? Look at what cache.py uses as its key, and how many different days one employee is looked up on.',
    'Ana is one cent short. Try float("19.99") * 100 in the terminal.',
    'Lee and Sam come from the data, not the math. What does tax.py do with a state code it does not know, and does run_payroll ever hand ytd to the 401(k) code?',
  ],
  editorial: `
<p>Six bugs behind seven reports. Two reports share a bug, one report needs
two fixes, and the first bug hides two others behind a crash. The tax tables,
<code>split</code> and <code>segments</code> look busy but are right.</p>

<h3>Reports 1 and 2: "in force on" includes the day</h3>
<p><code>rate_on</code> keeps a change only when <code>change.effective &lt;
day</code>. A raise effective September 1 is ignored on September 1, so
Priya keeps her old salary, and a new hire whose first salary starts on the
hire date has no salary at all, which is the crash. Make it
<code>&lt;=</code>.</p>

<h3>Report 4, and half of report 3: both ends count</h3>
<p><code>business_days</code> loops <code>while current &lt; end</code>, so it
never counts the last day. A full month is unaffected, since the month is
divided by itself, which is why August looked fine. Dana's 10 of 21 and
Marco's two halves of 10 are not. Loop while <code>current &lt;= end</code>.</p>

<h3>The rest of report 3: the cache key</h3>
<p><code>cached_rate</code> keys on the employee id alone, so the second half
of Marco's month gets the rate looked up for the first half. It only shows
after the first two fixes: before them Marco was paid the old rate anyway.
Key on <code>(employee.id, day)</code>.</p>

<h3>Report 5: floats and cents</h3>
<p><code>int(float("19.99") * 100)</code> is 1998, because
<code>19.99 * 100</code> is <code>1998.9999999999998</code> and
<code>int</code> truncates. Parse with <code>Decimal</code>, or at least
<code>round</code>, never <code>int</code>.</p>

<h3>Report 6: dirty state codes</h3>
<p>The export has <code>" ca"</code> for Lee. <code>STATE_RATES.get(code,
0.0)</code> finds nothing and quietly withholds zero. Normalise once, where the
data comes in: <code>.strip().upper()</code> in <code>load</code>. Fixing it in
<code>tax.state</code> passes too, but every other reader of
<code>employee.state</code> would still see the raw value.</p>

<h3>Report 7: the ytd that never arrives</h3>
<p><code>run_payroll</code> copies <code>ytd</code> into
<code>contributed</code> and then calls <code>retirement(employee,
gross)</code> without it. <code>retirement</code> falls back to its default,
<code>ytd={}</code>, which is one dict shared by every call for the life of the
process: Sam starts each month at zero, and a second preview in the same
session starts where the first stopped. Pass <code>contributed</code>. Changing
the default to <code>None</code> is good hygiene, but on its own it fixes
neither symptom.</p>

<h3>How to work a round like this</h3>
<ul>
  <li>Run it first and read the traceback before reading any code.</li>
  <li>Turn each report into a one-line check (a test, or a number in the
  register), so you know when it is fixed and notice when something else
  moves.</li>
  <li>After every fix, run everything again. Two of the bugs here only show
  once another is gone.</li>
  <li>Say out loud which module a report belongs to before opening it:
  ordering of data, arithmetic, or state that outlives a call.</li>
</ul>
`,
  files: workspace,
  solution,
  hidden,
  open: ['README.md', 'payroll/calculator.py'],
})
