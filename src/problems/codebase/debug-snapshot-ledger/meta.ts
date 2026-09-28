import { defineCodebase } from '../build'
import { hidden, solution, workspace } from './files.gen'

export const debugSnapshotLedger = defineCodebase({
  slug: 'debug-snapshot-ledger',
  title: 'Debug: Snapshot Ledger',
  difficulty: 'Medium',
  budgetMinutes: 35,
  category: 'debug',
  group: 'debugging',
  topics: ['Debugging', 'Aliasing', 'Error handling'],
  oopFocus: [
    'Spotting a snapshot that shares a list instead of copying it',
    'Keeping cached state in step with the data it summarises',
    'Not swallowing errors to make a method look like it worked',
  ],
  summary: 'Three bug reports against a ledger with snapshots. Two of them hide each other.',
  hints: [
    'Run python main.py and read the statement. Which entries should be there?',
    'Report 1: after snapshot("start"), is the snapshot list the same object as the live list?',
    'Report 2 appears only once report 1 is fixed. What does restore put back, and what does it forget?',
    'Report 3: what does the except clause in undo_last catch, and what does it return?',
  ],
  editorial: `
<h3>Report 1: the snapshot is the live list</h3>
<p><code>snapshot</code> stores <code>self._entries</code> itself, so every
later <code>post</code> appends to the snapshot too. Restoring copies that
same list back. The fix is to store a copy:
<code>list(self._entries)</code>.</p>

<h3>Report 2: the stale balance</h3>
<p><code>restore</code> puts the entries back and leaves the cached balance
alone. While report 1 is unfixed, nobody notices: the restored entries are
all of them, and so is the balance. Fix report 1 and the mismatch appears.
That is the masking the README warns about.</p>

<h3>Report 3: success on failure</h3>
<p><code>undo_last</code> catches <code>IndexError</code> and
<code>AttributeError</code> and returns <code>True</code> either way. An empty
ledger should return <code>False</code>, and catching
<code>AttributeError</code> hides real bugs. Catch only
<code>IndexError</code>, and only around the <code>pop</code>.</p>
`,
  files: workspace,
  solution,
  hidden,
  open: ['README.md', 'ledger/ledger.py'],
})
