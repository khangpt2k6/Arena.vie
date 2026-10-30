import { defineCodebase } from '../build'
import { hidden, solution, workspace } from './files.gen'

export const aiRipplingExpensePolicy = defineCodebase({
  slug: 'ai-rippling-expense-policy',
  title: 'AI Round: Expense Policy',
  difficulty: 'Medium',
  budgetMinutes: 50,
  companies: ['rippling'],
  category: 'ai',
  group: 'codebase',
  topics: ['Codebase', 'AI-assisted', 'Bug fix', 'Money and rounding', 'Rules engine'],
  oopFocus: [
    'Tracing a few missing cents in a report back to the shared conversion helper',
    'Finishing a trip rule with the date and money helpers already beside it',
    'Adding composite rules through a registry, without editing the rules that exist',
  ],
  source: `
<p>Built in the shape candidates describe for Rippling's AI-allowed rounds.
Write-ups from 2025 and 2026 say many of its coding rounds let you use an
assistant (ChatGPT, Claude Code, Cursor or HackerRank's own), with a different
rubric when you do, and that the most reported onsite task is an expense rules
engine built up in parts: rules on one expense, rules on a whole trip, then
rules made of other rules. The same reports say interviewers look for every
part finished, a design that takes new rules without a rewrite, exact money
and a clear account of complexity, and that rejections mentioned rigid designs
and barely using the assistant. Here it is a repository you work inside rather
than a function to write. The domain, the code and the bugs are this site's
own.</p>
`,
  summary:
    'Three stages in an expense policy service with an assistant you can chat with or hand small tasks as an agent: fix a currency rounding bug at its source, finish a daily meal cap for trips, then add nested all/any rules without touching the rules that exist.',
  hints: [
    'Stage 1: Toronto is in CAD and matches, so it is not every foreign amount. Which London receipts are whole pounds, and what is 25.00 times 1.2650 in cents?',
    'Stage 1: follow report.py to Rates.to_usd and on to money.convert. round() turns 632.5 into 632 even when it is handed a Decimal, and round_half_up is right above it.',
    'Stage 2: percent_of already rounds half up. 75% of 6150 is 4612.5, and both round() and int() give 4612.',
    'Stage 2: walk trip.days() rather than the dates the meals happen to have. That keeps the days in order and leaves out meals from outside the trip.',
    'Stage 3: a composite is one more ExpenseRule, registered as "all" and "any". Build its children with build_rule and the top level id, so every error names the rule the policy names.',
    'Stage 3: a kind exists only once the module that registers it has been imported. policy.py already imports every module that registers kinds.',
  ],
  editorial: `
<p>The codebase is built around one seam: every kind of rule is a class
registered by name, and the loader builds entries through
<code>build_rule</code> without knowing which kinds exist. Stage 1 is about
money that every rule shares, stage 2 fills in a rule that sits on that seam,
and stage 3 tests whether you can grow the seam without cutting into it. The
assistant can type all of it. Your part is choosing what it reads and holding
each change to the file it belongs in.</p>

<h3>Stage 1: the helper, not the report</h3>
<p>Share the failing test and <code>report.py</code>, and ask how a London
total could come out five cents low while Toronto, also converted, is exact.
A good assistant asks for <code>currency.py</code>, then
<code>money.py</code>, and finds <code>round(cents * float(rate))</code>.
There are two faults in that line. As floats <code>300 * 1.265</code> is
<code>379.49999999999994</code>, and <code>round()</code> sends an exact half
such as <code>632.5</code> to the even neighbour. Whole pound amounts land on
half cents at a rate of 1.2650, which is why only London drifts.</p>
<p>The common wrong turns are a <code>Decimal</code> sum inside
<code>summarize_trips</code>, which leaves every rule reading wrong amounts,
and <code>round(Decimal(cents) * rate)</code>, which fixes the float and keeps
the half to even rounding. A third is converting the trip's total once instead
of each receipt, which the README rules out. Use
<code>round_half_up(Decimal(cents) * rate)</code> in
<code>convert</code>.</p>

<h3>Stage 2: reuse the helpers beside it</h3>
<p>Share <code>trip_rules.py</code> whole, <code>models.py</code> for
<code>Trip</code>, <code>money.py</code> and the Stage 2 section. Without
<code>money.py</code> in view an assistant writes
<code>round(self.limit_cents * 0.75)</code> or <code>int(...)</code>, and both
give 4612 for a 61.50 cap. Check the rest against the README yourself:</p>
<ul>
  <li>The loop should walk <code>trip.days()</code>. Grouping by the meals'
  own dates and sorting them counts a meal from the day after the trip.</li>
  <li>A day over its cap means strictly over: <code>&gt;</code>. Chicago's
  second day totals exactly 61.50 and must pass.</li>
  <li>A one day trip is a travel day once. Code that applies 75% for the
  first day and again for the last can take 75% of 75%.</li>
  <li>Sum <code>usd(expense)</code> per meal. Adding pounds and converting the
  day loses the same half cents stage 1 fixed.</li>
</ul>

<h3>Stage 3: grow the registry, do not branch around it</h3>
<p>Paste the Stage 3 section with <code>registry.py</code>,
<code>rules.py</code> and <code>policy.py</code>, and ask for a plan that
names every file it would change before any code. The good plan is one new
module with an <code>ExpenseRule</code> registered as <code>all</code> and
<code>any</code>, whose <code>from_config</code> builds each child with
<code>build_rule(rule_id, child)</code>, plus one import in
<code>policy.py</code>. These are the places an assistant drifts:</p>
<ul>
  <li>An <code>if kind in ("all", "any")</code> branch in the loader, or a
  composite that checks children against a list of known classes. A kind
  registered later then fails as a child, which is exactly what the hidden
  tests try.</li>
  <li>Flattening the children into the policy's rule list, so each child
  reports on its own, or checking composites in a second pass after the
  other rules, which breaks the order the README fixes.</li>
  <li>Giving children ids such as <code>weekend-meals.0</code>. Errors then
  name a rule the policy does not have. Build children under the top level
  id.</li>
  <li>Letting a trip rule in as a child and treating it as never flagging,
  instead of raising <code>PolicyError</code>.</li>
  <li>Forgetting the import in <code>policy.py</code>, then "fixing" the
  unknown kind by importing the new module from a test. That is editing the
  tests.</li>
</ul>
<p>Be ready for the complexity question. Expense rules cost
O(E &times; R) checks for E expenses and R rules, where a composite counts as
the number of rules inside it, since <code>all</code> and <code>any</code>
stop at the first answer that settles them. Each trip rule is
O(days + expenses) on its trip with the per day totals in a dict. Ask the
assistant to say this back to you, and correct it where it is vague.</p>
`,
  files: workspace,
  solution,
  hidden,
  open: ['README.md', 'expenses/policy.py'],
})
