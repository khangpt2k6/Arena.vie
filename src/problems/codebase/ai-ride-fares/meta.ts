import { defineCodebase } from '../build'
import { hidden, solution, workspace } from './files.gen'

export const aiRideFares = defineCodebase({
  slug: 'ai-ride-fares',
  title: 'AI Round: Ride Fares',
  difficulty: 'Medium',
  budgetMinutes: 50,
  category: 'ai',
  group: 'codebase',
  topics: ['Codebase', 'AI-assisted', 'Bug fix', 'Money and rounding'],
  oopFocus: [
    'Tracing a wrong number from the test that shows it to the helper that causes it',
    'Finishing half written code by reusing the helpers next to it',
    'Building a feature across service, models and errors from a written spec',
  ],
  summary:
    'Three stages in a ride pricing service with an assistant you can chat with or hand small tasks as an agent: fix a fare bug at its source, finish promo codes, then settle finished trips against their upfront quote.',
  hints: [
    'Stage 1: XL fares are right and standard fares are not. Which amounts in config/rates.json differ between the two, and who turns them into cents?',
    'Stage 1: float("1.15") * 100 is not 115. Fix the helper, not the caller, because the promo loader uses it too.',
    'Stage 2: money.py already has percent_of. round() rounds halves to even, which is not what the README asks for.',
    'Stage 2: the expiry day itself is valid, and a fare equal to the minimum is fine. Check both comparison signs.',
    'Stage 3: _trip_cents and scale already price a trip. Reuse them with the surge saved on the quote, and call Promo.discount rather than check().',
    'Stage 3: compare the tolerance in integers. 1400 * 1.15 in floats is 1609.9999999999998.',
  ],
  editorial: `
<p>Three stages, three kinds of work: trace a bug to its source, finish code
that is half written, and build a feature from a spec. The assistant can do
most of the typing. Your part is choosing what it reads, checking what it
writes against the README, and keeping each change in the file where it
belongs.</p>

<h3>Stage 1: trace, do not patch</h3>
<p>Share the failing test output and <code>pricing.py</code>, and ask where a
966 cent distance charge could turn into 958. A good assistant asks for
<code>rates.py</code> next, then <code>money.py</code>, and finds
<code>int(float(text) * 100)</code>. <code>float("1.15") * 100</code> is
<code>114.99999999999999</code>, which truncates to 114. The clue in the report
is that XL fares look right: its amounts happen to survive the float round
trip.</p>
<p>The usual wrong turn is a fix at the symptom: rounding inside
<code>_trip_cents</code>, or a <code>Decimal</code> parse inside
<code>load_rates</code> only. Either one turns the visible test green and
leaves <code>to_cents</code> broken for the promo loader and every later
reader of config. Before you accept a fix, ask the assistant who else calls
the function it is changing around.</p>

<h3>Stage 2: make it reuse what is there</h3>
<p>Share <code>promos.py</code>, <code>money.py</code> and the Stage 2 section
together. Without <code>money.py</code> in view an assistant tends to write
<code>fare * value // 100</code> or <code>round(fare * value / 100)</code>. The
first floors and the second rounds halves to even, so 10% of 1265 comes out
126 instead of 127. <code>percent_of</code> already does it right.</p>
<p>In <code>check</code>, the order is the spec. Ask for four
<code>if</code> statements in README order, each raising its own error, then
read the boundaries yourself: the expiry day is still valid
(<code>today &gt; expires</code>), and a fare equal to the minimum passes
(<code>&lt;</code>, not <code>&lt;=</code>).</p>

<h3>Stage 3: hold it to the spec</h3>
<p>Paste the whole Stage 3 section with <code>pricing.py</code>,
<code>models.py</code> and <code>riders.py</code>. These are the places an
assistant drifts:</p>
<ul>
  <li>The tolerance written as <code>actual &lt;= estimate * 1.15</code>. In
  floats <code>1400 * 1.15</code> is <code>1609.9999999999998</code>, so a trip
  exactly 15% long gets repriced. The README gives the integer form for this
  reason.</li>
  <li>Repricing with <code>self.market.multiplier(zone)</code>. The rider agreed
  to the surge saved on the quote.</li>
  <li>Calling <code>quote()</code> or <code>check()</code> again to reprice.
  That runs eligibility again, so a promo that expired since, or a new fare
  under its minimum, raises. Reuse <code>_trip_cents</code> and
  <code>scale</code>, and call <code>Promo.discount</code> directly.</li>
  <li>Recording the use and the trip before the duplicate check, so a second
  call counts twice.</li>
</ul>
<p>Finish by asking the assistant why <code>complete_trip</code> raises before
it changes anything. If the answer is vague, read that part yourself: you will
be asked the same question.</p>
`,
  files: workspace,
  solution,
  hidden,
  open: ['README.md', 'rides/pricing.py'],
})
