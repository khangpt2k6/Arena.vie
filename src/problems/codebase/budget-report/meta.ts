import { defineCodebase } from '../build'
import { hidden, solution, workspace } from './files.gen'

export const budgetReport = defineCodebase({
  slug: 'budget-report',
  title: 'Budget Tracker: Monthly Report',
  difficulty: 'Easy',
  budgetMinutes: 30,
  topics: ['Codebase', 'Reports', 'Bug fix'],
  oopFocus: [
    'Finding your way around a small package from its README',
    'Reusing the helpers a codebase already has instead of writing new ones',
    'Fixing a bug at its source rather than where it shows up',
  ],
  summary: 'Finish the report functions of a small CLI and fix a parser bug that splits one category in three.',
  hints: [
    'Run pytest first. The failing tests tell you which functions are unfinished.',
    'Transaction already has a month property, and budget/money.py already formats cents.',
    'spending_by_category can sort by a tuple key: (-amount, name).',
    'The category bug is not in report.py. Look at where a Transaction is created.',
  ],
  editorial: `
<p>The task is small on purpose. Most of the work is reading: the README
names the functions, the layout table says where they live, and the existing
modules already hold the two helpers the report needs.</p>

<h3>Reuse what is there</h3>
<p><code>Transaction.month</code> and <code>format_cents</code> exist for
exactly this. Slicing the date again or formatting money a second way works
today and drifts the first time either rule changes.</p>

<h3>Fix the source, not the symptom</h3>
<p>The category bug shows up in the report, but the report is not where it
starts. Normalising inside <code>spending_by_category</code> would fix this
report and leave every other reader of <code>Transaction.category</code>
broken. The one line fix belongs in <code>parse_csv</code>, where the value
enters the program.</p>
`,
  files: workspace,
  solution,
  hidden,
  open: ['README.md', 'budget/report.py'],
})
