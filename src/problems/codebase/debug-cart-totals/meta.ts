import { defineCodebase } from '../build'
import { hidden, solution, workspace } from './files.gen'

export const debugCartTotals = defineCodebase({
  slug: 'debug-cart-totals',
  title: 'Debug: Cart Totals',
  difficulty: 'Easy',
  budgetMinutes: 25,
  category: 'debug',
  group: 'debugging',
  topics: ['Debugging', 'Collections', 'Reproducing a bug'],
  oopFocus: [
    'Reproducing a bug report before touching the code',
    'Fixing the cause with the smallest change that works',
    'Keeping every behaviour that already worked',
  ],
  summary: 'Two bug reports against a shopping cart. Reproduce each one, find the cause, and fix it.',
  hints: [
    'Run python main.py and compare the receipt with what the README says it should be.',
    'Report 1: read Cart.add next to its comment. Does the code do what the comment says?',
    'Report 2: what happens in remove when quantity is exactly the quantity on the line?',
    'Both fixes are one line each. If you are rewriting a method, stop and look again.',
  ],
  editorial: `
<p>Both bugs are one line, and both are the kind that pass a quick test.</p>

<h3>Report 1: the old price</h3>
<p><code>add</code> has a comment saying the line takes the new price, and
the code under it only updates the quantity. The fix is
<code>line[1] = unit_price</code>. A comment that disagrees with its code is
worth reading closely: one of them is wrong, and here it is the code.</p>

<h3>Report 2: the zero line</h3>
<p><code>remove</code> deletes the line when <code>quantity &gt; line[0]</code>.
Removing exactly what is there falls through to the subtraction and leaves a
line with quantity 0. The boundary belongs in the delete branch:
<code>&gt;=</code>.</p>

<h3>Reproduce first</h3>
<p>The second report has no test. Writing one, or running
<code>python main.py</code>, before changing the code is what proves the fix
fixed something. A test for it in <code>tests/</code> is also what stops the
bug coming back.</p>
`,
  files: workspace,
  solution,
  hidden,
  open: ['README.md', 'shop/cart.py'],
})
