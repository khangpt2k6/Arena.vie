import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './servicenow-brackets.leetcode.json'
import referenceJavaScript from './servicenow-brackets.reference.js?raw'
import referencePython from './servicenow-brackets.reference.py?raw'
import starterJavaScript from './servicenow-brackets.starter.js?raw'
import starterPython from './servicenow-brackets.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>Both levels work with balanced bracket strings. A string of brackets is
<strong>balanced</strong> when, reading it from left to right, the closing
brackets never outnumber the opening ones, and the two counts are equal at
the end. So <code>"(())()"</code> is balanced, while <code>")("</code> and
<code>"(()"</code> are not.</p>
<p>Implement the following methods in the provided <code>Solution</code> class
(top-level functions in JavaScript). Each level adds one method.</p>
`

const source = `
<p>Both levels come from
<a href="https://prachub.com/companies/servicenow" target="_blank" rel="noreferrer">PracHub's ServiceNow question bank</a>,
but neither one is a ServiceNow report. PracHub files each question under
another company and only lists ServiceNow under "also asked at".</p>
<ul>
  <li>Level 1 is
  <a href="https://prachub.com/interview-questions/enumerate-balanced-parenthesis-strings" target="_blank" rel="noreferrer">Enumerate Balanced Parenthesis Strings</a>,
  from an Amazon Software Engineer report added on October 19, 2026, with the
  round listed only as "Other". It is LeetCode 22, Generate Parentheses, with 1 to 8 pairs and
  any output order. PracHub calls the input <code>pairs</code>. This level
  keeps LeetCode's name, <code>n</code>.</li>
  <li>Level 2 is
  <a href="https://prachub.com/interview-questions/fewest-arbitrary-bracket-swaps" target="_blank" rel="noreferrer">Fewest Arbitrary Bracket Swaps</a>,
  from an Infosys Software Engineer report added on August 10, 2026, with the
  round listed only as "Other". It is LeetCode 1963, Minimum Number of Swaps to Make the String
  Balanced, with the same function name and limits.</li>
</ul>
<p>Neither page gives a level or a location. Pairing the two as one problem
is this site's choice. The examples and hidden cases are this site's
own.</p>
`

export const servicenowBrackets: Problem = {
  slug: 'servicenow-brackets',
  title: 'Generate Brackets, Then Fewest Swaps',
  difficulty: 'Medium',
  budgetMinutes: 35,
  companies: ['servicenow'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Backtracking', 'Greedy', 'Strings'],
  oopFocus: [
    'Prune a search with a rule that keeps every prefix finishable, so nothing needs filtering',
    'Prove a greedy count with a lower bound and a move that meets it',
    'Track one running number, the balance, instead of simulating the changes',
  ],
  summary:
    'Generate every balanced string of n pairs of parentheses, then find the fewest swaps of any two characters that balance a string of square brackets.',
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 15,
      title: 'Every balanced string',
      goal: 'Backtracking that never builds a broken prefix',
      description: 'Generate every balanced string of n pairs.',
      statement: `
<p>Implement <code>generateParenthesis(n)</code>. Return every balanced
string made of exactly <code>n</code> opening parentheses <code>(</code> and
<code>n</code> closing parentheses <code>)</code>. Each string appears once,
and the list may be in any order.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= n &lt;= 8</code></li>
</ul>
<p><strong>Follow-up:</strong> for n = 8 there are 1,430 balanced strings
among the 65,536 strings of 16 parentheses. Can you build only the balanced
ones, and never extend a prefix that is already broken?</p>
`,
    },
    {
      level: 2,
      minutes: 20,
      title: 'Fewest swaps',
      goal: 'Count the swaps from the lowest balance, without swapping',
      description: 'The fewest swaps that balance a bracket string.',
      statement: `
<p>You are given a string <code>s</code> of even length <code>n</code>. It
holds exactly <code>n / 2</code> opening brackets <code>'['</code> and
<code>n / 2</code> closing brackets <code>']'</code>.</p>
<p>A swap exchanges the characters at any two indices. They do not have to be
next to each other.</p>
<p>Implement <code>minSwaps(s)</code>. Return the fewest swaps that make
<code>s</code> balanced.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>n == s.length</code></li>
  <li><code>2 &lt;= n &lt;= 10<sup>6</sup></code>, and <code>n</code> is even.</li>
  <li><code>s[i]</code> is <code>'['</code> or <code>']'</code>.</li>
  <li><code>s</code> holds exactly <code>n / 2</code> of each.</li>
</ul>
<p><strong>Follow-up:</strong> level 1 only ever built balanced strings. Here
you repair one, and the hard part is showing that your count is the fewest.
Doing the swaps one at a time and rescanning is O(n<sup>2</sup>), and hidden
cases have 100,000 brackets. Can you get the count in one pass, without doing
a single swap?</p>
`,
    },
  ],
  hints: [
    'Level 1: build the string one character at a time. You may add "(" while you still have one left. You may add ")" only while more "(" than ")" are already placed.',
    'With those two rules no prefix is ever broken, so every string that reaches length 2n is balanced, and each one is reached by exactly one path. No filtering, no duplicates.',
    'Level 2: read s from left to right with a balance: +1 for "[" and -1 for "]". Wherever the balance goes below 0, a "]" has no "[" before it to match.',
    'Let d be how far below 0 the balance gets at its lowest. Swapping the first unmatched "]" with the last "[" lifts every balance in between by 2, so one swap fixes 2 of d.',
    'No swap can lift the lowest balance by more than 2, so the answer is d / 2 rounded up, which is (d + 1) // 2.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Level 1: any order?</strong> Yes. Say which order your code gives anyway: the search below lists them sorted, since "(" sorts before ")".</li>
  <li><strong>Level 1: how big is n?</strong> At most 8, so the size of the output, not the search, sets the cost.</li>
  <li><strong>Level 2: any two indices, or only neighbours?</strong> Any two. Neighbour swaps are a different problem with a different answer.</li>
  <li><strong>Level 2: are the two kinds always equal in number?</strong> Yes, so a balanced arrangement always exists.</li>
</ul>

<h3>Level 1: never write a broken prefix</h3>
<pre><code>def generateParenthesis(self, n):
    found = []

    def extend(prefix, opens, closes):
        if closes == 0:
            found.append(prefix)
            return
        if opens &gt; 0:
            extend(prefix + '(', opens - 1, closes)
        if closes &gt; opens:
            extend(prefix + ')', opens, closes - 1)

    extend('', n, n)
    return found</code></pre>
<p><code>opens</code> and <code>closes</code> count what is still to be
placed, so <code>closes &gt; opens</code> means more "(" than ")" are already
down and a ")" has something to match. Every prefix the search builds can
still be finished, so every leaf is a balanced string, and none is reached
twice. The reference keeps the prefix in a list and joins it at each leaf,
which avoids copying the prefix at every step. At n = 8 either way is
fast.</p>
<p>The number of strings is the Catalan number C(n) = (2n)! / ((n + 1)! n!):
1, 2, 5, 14, 42, 132, 429 and 1,430. With the prefix in a list, the search
does O(n) work per string it returns, so it runs in O(n &times; C(n)), and
C(n) grows like 4<sup>n</sup> / n<sup>1.5</sup>. Generating all
2<sup>2n</sup> strings and filtering them also passes at n = 8, but say why
the pruned search is better.</p>

<h3>Level 2: the lowest balance says it all</h3>
<p>Read <code>s</code> left to right with a balance: +1 for "[" and -1 for
"]". The string is balanced exactly when the balance never drops below 0. Let
<code>d</code> be how far below 0 it drops at its lowest.</p>
<ul>
  <li><strong>One swap fixes at most 2.</strong> A swap turns one "]" into "[" and one "[" into "]". Every balance moves by at most 2, so the lowest point rises by at most 2. That means at least <code>ceil(d / 2)</code> swaps.</li>
  <li><strong>2 per swap is always possible.</strong> Swap the first "]" that takes the balance below 0 with the last "[" in the string. Every balance between them rises by 2 and the others stay put, so the lowest point rises by 2, or the string is done.</li>
</ul>
<pre><code>def minSwaps(self, s):
    balance = lowest = 0
    for ch in s:
        balance += 1 if ch == '[' else -1
        lowest = min(lowest, balance)
    return (-lowest + 1) // 2</code></pre>
<p>The same <code>d</code> comes from a counter of open "[" that each "]"
uses up: the "]" that find nothing to match number exactly
<code>d</code>.</p>

<h3>Complexity</h3>
<ul>
  <li>Level 1: O(n &times; C(n)) time and O(n) extra space for the recursion and the prefix, plus the output itself.</li>
  <li>Level 2: O(n) time, O(1) space.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Level 1: allowing ")" whenever one is left, instead of only while it has a match. That produces broken strings.</li>
  <li>Level 1: generating strings and checking only the final counts. <code>")("</code> has equal counts and is not balanced.</li>
  <li>Level 2: returning <code>d</code>, or <code>d / 2</code> rounded down. For <code>"]["</code>, d = 1 and one swap is needed.</li>
  <li>Level 2: really doing the swaps and rescanning from the start, which is O(n<sup>2</sup>) on <code>"]]]...[[["</code>.</li>
  <li>Level 2: answering the neighbour swap question instead, which counts how far each bracket has to travel.</li>
</ul>

<h3>Follow-ups the interviewer will reach for</h3>
<ul>
  <li><strong>Only the count for level 1</strong> (the follow-up on the PracHub page): the Catalan number, from the formula or from C(0) = 1 and C(n + 1) = the sum of C(i) &times; C(n - i) for i from 0 to n.</li>
  <li><strong>Only neighbour swaps</strong> (the extension on the PracHub page): walk left to right, and whenever the balance would go below 0, bring the next "[" forward and add the distance it moved.</li>
  <li><strong>Several kinds of brackets</strong>: Valid Parentheses (LeetCode 20), with a stack.</li>
  <li><strong>Fewest insertions</strong> (LeetCode 921): the same balance, but every unmatched bracket costs one insertion, not half a swap.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./servicenow-brackets.tests.json').then((module) => module.default as TestCase[]),
}
