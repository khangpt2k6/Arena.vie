import { defineCodebase } from '../build'
import { hidden, solution, workspace } from './files.gen'

export const libraryLateFees = defineCodebase({
  slug: 'library-late-fees',
  title: 'Library: Late Fees',
  difficulty: 'Medium',
  budgetMinutes: 40,
  topics: ['Codebase', 'Bug fix', 'Dependency injection'],
  oopFocus: [
    'Using the clock a class was given instead of reaching for the real one',
    'Keeping business rules in the module the codebase set aside for them',
    'Refusing an invalid action before it changes any state',
  ],
  summary: 'Fix two bug reports in a lending library and add late fees and a balance limit.',
  hints: [
    'Run pytest. One test fails because of the date, not because of your code.',
    'Search loans.py for date.today(). The service already has a clock.',
    'The loan already records returned_on. What should it be the first time a book comes back?',
    'Check the balance before taking a copy off the shelf, or a refused checkout still removes a copy.',
  ],
  editorial: `
<p>Four small changes in two files, and each one is about where a decision
belongs.</p>

<h3>The clock bug</h3>
<p><code>LoanService</code> takes a clock in its constructor so tests can
control time, and <code>checkout</code> ignores it and calls
<code>date.today()</code>. The fix is one line. Finding it is the exercise:
the symptom is a test that passes on some days and fails on others.</p>

<h3>Rules live in policy.py</h3>
<p>The loan lengths are already in <code>library/policy.py</code>, next to a
docstring saying these values change more often than the code. The rates and
the cap go there too, so the next change to them is a one line edit to one
file.</p>

<h3>Check before you change</h3>
<p>A refused checkout must leave the shelf as it was, so the balance check
comes before <code>catalog.take</code>. The same ordering applies to the
double return: detect it before <code>put_back</code>, not after.</p>
`,
  files: workspace,
  solution,
  hidden,
  open: ['README.md', 'library/loans.py'],
})
