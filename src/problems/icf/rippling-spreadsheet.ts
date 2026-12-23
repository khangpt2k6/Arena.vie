import type { LeetCodeSpec, Problem } from '../types'
import { testsFrom } from '../tests'
import { leetcodeRunners } from '../leetcode'
import spec from './rippling-spreadsheet.leetcode.json'
import referenceJavaScript from './rippling-spreadsheet.reference.js?raw'
import referencePython from './rippling-spreadsheet.reference.py?raw'
import starterJavaScript from './rippling-spreadsheet.starter.js?raw'
import starterPython from './rippling-spreadsheet.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<h3>Your task</h3>
<p>Build <code>Spreadsheet</code> to store cell text and calculate numeric values. Later levels add references to other cells and reject circular formulas.</p>
<h3>Cells</h3>
<ul>
<li>Cell names use one column letter A to Z and a row from 1 to 99, such as A1 or Z99. All cells start empty.</li>
<li>Keep raw text separate from its computed value. An empty cell has raw text <code>""</code> and value 0.</li>
<li>All levels use the same four methods. Example outputs show null for methods that return nothing.</li>
</ul>
<p>Each level builds on the earlier levels. Implement the public methods shown in the starter; helper classes and internal structure are your choice.</p>
`

const source = `
<p>Rippling's spreadsheet round, reported on LeetCode Discuss by SDE-2 and L6
candidates. An SDE-2 who got an offer (August to October 2024, written up
October 2024) was asked to <code>set</code> a cell to a value or an expression
like <code>"=5+9+-8"</code> and to print raw and computed values, then to
support <code>"=A1+5"</code> and <code>"=A1"</code>. They evaluated lazily with
recursion and were asked about a dependency graph instead. An L6 candidate
(January 2025, rejected) had <code>set</code>, <code>reset</code> and
<code>print</code> with formulas like <code>"=9+10"</code> and
<code>"=-1+-10+2"</code>, then the same cell reference follow-up. Another
SDE-2 post the same day gives the prompt in full: a library for a frontend
team, integers of at most 3 digits, a reset, raw and computed values shown,
with references like <code>"=A1+B2"</code> promised for later.</p>
<p>The reports print the sheet; here each cell is read on its own so the judge
can check it. None of the reports reaches circular references, the step this
problem adds as its last level. Reported for SDE-2 and senior loops, not
confirmed for US interns.</p>
`

export const ripplingSpreadsheet: Problem = {
  slug: 'rippling-spreadsheet',
  title: 'Spreadsheet with Formulas',
  difficulty: 'Hard',
  budgetMinutes: 45,
  companies: ['rippling'],
  category: 'icf',
  group: 'simulation',
  topics: ['Design', 'Hash map', 'Graph', 'DFS', 'Parsing'],
  oopFocus: [
    'Parse a value once when it is set, not on every read',
    'Keep the raw text and the parsed form together in one cell object',
    'Check a change before you store it, so a refused change leaves nothing behind',
  ],
  summary:
    'Store integers and "=a+b" formulas in cells, then let formulas read other cells, then refuse any formula that would make a cell depend on itself.',
  source,
  description,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 15,
      title: 'Integers and sums',
      goal: 'Store raw text, return the computed value',
      description: 'Store integers and plus formulas, read raw and computed values.',
      statement: `
<h3>Your task</h3>
<p>Store integers and addition formulas, keeping the exact input text for getRaw.</p>
<h3>Methods</h3>
<ul>
<li><code>setCell(cell, value)</code>: store the raw text and return <code>True</code>. An empty string clears the cell.</li>
<li><code>getCell(cell)</code>: return the computed integer value, or 0 when empty.</li>
<li><code>resetCell(cell)</code>: empty the cell and return <code>None</code>. Resetting an empty cell is harmless.</li>
<li><code>getRaw(cell)</code>: return the stored text exactly, or <code>""</code> when empty.</li>
</ul>
<h3>Accepted text</h3>
<ul>
<li>A non-empty value is either an integer such as <code>"-7"</code>, or an equals sign followed by integer terms joined by plus signs.</li>
<li>For example, <code>"=9+10"</code> has value 19 and <code>"=-1+-10+2"</code> has value -9. A negative number is a signed term; there is no subtraction operator.</li>
</ul>
<p><strong>Constraints:</strong></p>
<ul>
  <li>Every integer has at most 3 digits, an optional leading <code>-</code>, and no leading zeros.</li>
  <li>A formula has at most 10 terms. There are no spaces anywhere.</li>
  <li>At most <code>10<sup>3</sup></code> calls per case.</li>
</ul>
<!-- examples -->
`,
    },
    {
      level: 2,
      minutes: 15,
      title: 'Cell references',
      goal: 'Formulas that read other cells and follow their changes',
      description: 'Let a formula term name another cell.',
      statement: `
<h3>Your task</h3>
<p>Allow formula terms to name other cells, such as <code>"=A1+B2+-3"</code>. Keep the interface unchanged.</p>
<h3>Live references</h3>
<ul>
<li>A reference contributes the current computed value of that cell. Referenced cells may themselves contain formulas. Empty cells contribute 0.</li>
<li><code>getCell</code> must reflect later edits and resets anywhere in the dependency chain. A formula is not a saved result.</li>
<li>Every occurrence counts: <code>"=A1+A1"</code> adds A1 twice. <code>getRaw</code> still returns the original formula text.</li>
<li>This level guarantees that references never lead back to their own cell.</li>
</ul>
<p><strong>Constraints:</strong></p>
<ul>
  <li>A reference has no sign: <code>"=-A1"</code> never appears. A plain value without <code>"="</code> is still an integer.</li>
  <li>A chain of references is at most 100 cells long.</li>
  <li>Every computed value stays between <code>-10<sup>9</sup></code> and <code>10<sup>9</sup></code>.</li>
  <li>At most <code>10<sup>3</sup></code> calls per case.</li>
</ul>
<!-- examples -->
`,
    },
    {
      level: 3,
      minutes: 15,
      title: 'Circular references',
      goal: 'Refuse a formula that would make a cell depend on itself',
      description: 'Detect a circular reference before storing a formula.',
      statement: `
<h3>Your task</h3>
<p>Reject any setCell call whose new formula would create a circular reference.</p>
<h3>Cycle rule</h3>
<ul>
<li>A cycle can be direct (A1 reads itself) or indirect (A1 reads B1, which eventually reads A1).</li>
<li>Return <code>False</code> and preserve the old cell exactly when a new formula would create a cycle. Otherwise store it and return <code>True</code>. Rejected references must not affect later answers.</li>
<li>Only the proposed formula matters; overwritten or reset references no longer exist. Integers and empty values cannot create cycles.</li>
<li>Referencing an empty cell is allowed. If that cell later receives a formula that closes the loop, reject that later write.</li>
</ul>
<p><strong>Constraints:</strong></p>
<ul>
  <li>A chain of references is at most 100 cells long, but a cell may be reachable along very many different paths.</li>
  <li>Every computed value stays between <code>-10<sup>9</sup></code> and <code>10<sup>9</sup></code>.</li>
  <li>At most <code>10<sup>3</sup></code> calls per case.</li>
</ul>
<!-- examples -->
`,
    },
  ],
  hints: [
    'Parse a value when it is set: split off the "=", split on "+", and keep the sum of the integer terms and the list of cell names. Store that together with the raw text.',
    'Python int() and JavaScript Number() both read "-10" as -10, so splitting on "+" is all the parsing a term needs.',
    'For level 2, compute a value on demand: a formula is its constant plus the value of every cell it names. A missing cell is 0. Recursion is fine, chains are at most 100 deep.',
    'Keep a memo for the duration of one getCell call. A cell reached along two paths is then computed once, which is what keeps the ladder case fast.',
    'For level 3, the new value creates a loop exactly when the cell can be reached from one of the cells its new formula names. Run a DFS from those cells over the current formulas, with a visited set, before storing anything.',
    'Check first and store second. If you store first and undo on failure, every path that can fail has to undo correctly, and the refused formula must not survive in a dependents map either.',
  ],
  editorial: `
<p>The reports say the same thing about this round: it is a design question
that starts as string parsing. The parsing is ten minutes, and the rest of the
time goes on how a cell's value depends on other cells, which the interviewer
introduces one step at a time.</p>

<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>What can a value be?</strong> An integer or a formula with <code>+</code> only. A negative term is written <code>+-10</code>, so splitting on <code>+</code> parses it.</li>
  <li><strong>What does an empty cell read as?</strong> 0, with raw text <code>""</code>.</li>
  <li><strong>Raw or computed?</strong> Both. Keep the text exactly as given; the value is derived from it.</li>
  <li><strong>When a referenced cell changes, must dependents change?</strong> Yes, and that decides between computing on read and pushing updates on write.</li>
  <li><strong>What about a loop?</strong> Ask before level 3 asks you. Refusing the write is the simplest answer that keeps every cell well defined.</li>
</ul>

<h3>Level 1: parse once</h3>
<pre><code>class _Formula:
    def __init__(self, raw):
        self.raw = raw
        self.constant = 0
        self.references = []
        terms = raw[1:].split('+') if raw.startswith('=') else [raw]
        for term in terms:
            if _REFERENCE.match(term):      # level 2
                self.references.append(term)
            else:
                self.constant += int(term)</code></pre>
<p>A cell object holding the raw text next to its parsed form answers both
<code>getRaw</code> and <code>getCell</code> without parsing on every read.
A dictionary from cell name to that object is the whole sheet; a 26 by 99
grid works too but makes "empty" a special value instead of a missing key.
Treat an integer as a one-term formula and there is only one code path.</p>

<h3>Level 2: lazy or eager</h3>
<p>There are two ways to keep values live, and the interviewer will ask about
both.</p>
<ul>
  <li><strong>Lazy.</strong> Store only the parsed formulas. <code>getCell</code> adds the constant and the values of the referenced cells, recursively. A write is O(1). A read walks everything the cell depends on. This is what most candidates write, and it is correct.</li>
  <li><strong>Eager (observer).</strong> Keep a dependents map, <code>A1 -&gt; {B1, C1}</code>, and a cached value per cell. A write recomputes the cell, then its dependents in topological order. A read is O(1). A write costs everything downstream, and the dependents map has to be kept in step on every overwrite and reset, which is where the bugs live.</li>
</ul>
<pre><code>def _value(self, cell, memo):
    if cell not in memo:
        formula = self._cells.get(cell)
        total = 0
        if formula:
            total = formula.constant
            for reference in formula.references:
                total += self._value(reference, memo)
        memo[cell] = total
    return memo[cell]</code></pre>
<p>The memo matters even without a cache across calls. Without it, a cell
that reaches another along many paths recomputes it once per path. Pick lazy
when writes are frequent and reads rare, eager when the sheet is displayed
all the time, and say which one you chose and why.</p>

<h3>Level 3: refuse the loop</h3>
<p>Setting <code>cell</code> to a formula adds edges from <code>cell</code> to
each name in it. That closes a loop exactly when <code>cell</code> is already
reachable from one of those names. One DFS answers it:</p>
<pre><code>def _reaches(self, starts, target):
    stack, seen = list(starts), set()
    while stack:
        cell = stack.pop()
        if cell == target:
            return True
        if cell in seen:
            continue
        seen.add(cell)
        formula = self._cells.get(cell)
        if formula:
            stack.extend(formula.references)
    return False</code></pre>
<p>Run it on the new references before anything is stored. The cell's old
references are not followed from the cell itself, since reaching the cell
already means a loop, so overwriting <code>"=B1"</code> with
<code>"=C1"</code> is judged on <code>C1</code> alone.</p>

<h3>Complexity</h3>
<ul>
  <li><code>setCell</code>: O(t) to parse t terms, plus O(V + E) for the loop check over the cells and references it can reach.</li>
  <li><code>getCell</code>, lazy: O(V + E) over the cells it depends on, with the memo. <code>getRaw</code> and <code>resetCell</code>: O(1).</li>
  <li>Eager instead: <code>getCell</code> O(1), <code>setCell</code> O(V + E) downstream.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li><strong>No visited set.</strong> On a sheet where cells share dependencies, both the loop check and the sum explode exponentially. The ladder case is built for this.</li>
  <li><strong>Storing first, checking second.</strong> If the refused formula stays in the sheet, or its edges stay in a dependents map, later answers are wrong.</li>
  <li><strong>Stale edges.</strong> In the eager design, overwriting or resetting a cell has to remove it from the dependents sets of every cell it used to read.</li>
  <li><strong>Treating "=A1" as text.</strong> A one-term formula is still a formula.</li>
  <li><strong>Parsing with a regex for "-".</strong> There is no minus operator. <code>"=5+-8"</code> is 5 plus -8.</li>
</ul>

<h3>Follow-ups interviewers push</h3>
<ul>
  <li><strong>Print the sheet.</strong> What the original prompt asks: every non-empty cell with its raw and computed value. With a memo shared across the whole print, it is O(V + E) in total.</li>
  <li><strong>Ranges.</strong> <code>"=SUM(A1:B3)"</code> turns one term into many edges. Expand the range when parsing.</li>
  <li><strong>Other operators.</strong> With <code>*</code> and parentheses you need a real expression parser (shunting yard or recursive descent) and the parsed form becomes a tree.</li>
  <li><strong>Lazy with a cache.</strong> Cache each value and, on a write, invalidate only the cells that depend on the changed one. That is the eager dependents map used for invalidation instead of recomputation.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: testsFrom('rippling-spreadsheet'),
}
