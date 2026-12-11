import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './twosigma-word-search.leetcode.json'
import referenceJavaScript from './twosigma-word-search.reference.js?raw'
import referencePython from './twosigma-word-search.reference.py?raw'
import starterJavaScript from './twosigma-word-search.starter.js?raw'
import starterPython from './twosigma-word-search.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>You are given a <code>board</code> of lowercase letters with
<code>m</code> rows and <code>n</code> columns. A word is <strong>on the
board</strong> when you can spell it by starting at any cell and stepping to
a neighbouring cell for each next letter.</p>
<ul>
  <li>Neighbours share a side: up, down, left or right. Diagonal cells are not neighbours.</li>
  <li>One cell cannot be used twice in the same word.</li>
</ul>
<p>Implement the following methods in the provided <code>Solution</code>
class (top-level functions in JavaScript). Each level adds one method.</p>
`

const source = `
<p>A Two Sigma software engineer intern review on
<a href="https://www.glassdoor.co.uk/Interview/Two-Sigma-Software-Engineer-Internship-Interview-Questions-EI_IE241045.0,9_KO10,38.htm" target="_blank" rel="noreferrer">Glassdoor</a>,
dated 15 November 2024 (Houston, no offer), says the candidate was asked the
LeetCode question Word Search II. Glassdoor blocks automated readers, so only
a search summary of that review was read, and the round is not confirmed.
Word Search II (LeetCode 212) is also on Two Sigma's all-time list in the
<a href="https://github.com/liquidslr/leetcode-company-wise-problems" target="_blank" rel="noreferrer">liquidslr scrape of LeetCode's company tags</a>
(updated 21 October 2026). The 30 day, three month and six month lists in
that scrape are empty for Two Sigma, so the tag says nothing about how
recent it is.
<a href="https://prachub.com/companies/two-sigma/positions/software-engineer/categories/coding-and-algorithms" target="_blank" rel="noreferrer">PracHub</a>
lists "Find Dictionary Words in a Letter Board" among its Two Sigma software
engineer questions, with no date or level shown.</p>
<p>Level 1 is Word Search (LeetCode 79). No Two Sigma report names it. It is
here as the lead-in, because the search for one word is the piece the
reported question builds on. The statement and the examples are this site's
own, and the limits are smaller than LeetCode's.</p>
`

export const twosigmaWordSearch: Problem = {
  slug: 'twosigma-word-search',
  title: 'Word Search, Then a Whole Word List',
  difficulty: 'Medium',
  budgetMinutes: 40,
  companies: ['twosigma'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Backtracking', 'Trie', 'Grid', 'Depth-first search'],
  oopFocus: [
    'Mark a cell on the way in and restore it on the way out',
    'Share one board walk between every word with a common prefix',
    'Prune a trie as words are found so the search shrinks',
  ],
  summary:
    'Decide whether one word can be spelled along neighbouring cells of a letter board (LeetCode 79), then find every word of a list in one walk of the board with a trie (LeetCode 212).',
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 15,
      title: 'One word',
      goal: 'Backtrack: mark a cell, try its neighbours, unmark it',
      description: 'LeetCode 79: is this one word on the board?',
      statement: `
<p>Implement <code>exist(board, word)</code>. Return <code>true</code> if
<code>word</code> is on the board, and <code>false</code> otherwise.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= m, n &lt;= 6</code></li>
  <li><code>1 &lt;= word.length &lt;= 15</code></li>
  <li><code>board</code> and <code>word</code> hold lowercase English letters only.</li>
</ul>
<p><strong>Follow-up:</strong> some words can be rejected without walking the
board at all. What would you check first?</p>
`,
    },
    {
      level: 2,
      minutes: 25,
      title: 'A whole word list',
      goal: 'One walk of the board for all the words, guided by a trie',
      description: 'LeetCode 212: every word of the list that is on the board.',
      statement: `
<p>Implement <code>findWords(board, words)</code>. Return every word of
<code>words</code> that is on the board.</p>
<ul>
  <li>List each word once, even if the board spells it in several places.</li>
  <li>The words may come back in any order.</li>
  <li>Each word is searched on its own, so two words may use the same cell.</li>
  <li>If no word is on the board, return an empty list.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= m, n &lt;= 12</code></li>
  <li><code>1 &lt;= words.length &lt;= 2500</code></li>
  <li><code>1 &lt;= words[i].length &lt;= 10</code></li>
  <li>All the words are different, and everything is lowercase English letters.</li>
</ul>
<p><strong>Follow-up:</strong> a hidden case has 2,500 words on a 12 by 12
board and a 4 second limit. Searching the board once per word repeats the
same steps for every word that starts the same way. Can the words be
searched together?</p>
`,
    },
  ],
  hints: [
    'Level 1: try every cell as the start. From a cell that matches letter i, the next letter must be in one of the four neighbours.',
    'The path may not reuse a cell. Overwrite the cell with a marker such as "#" before you recurse, and put the letter back when you return. No separate visited set is needed.',
    'Putting the letter back matters even when the search fails: a different path may need that cell later.',
    'Level 2: put all the words into a trie. Then walk the board once, and at each step move down the trie by the letter of the cell. If the trie has no such child, no word continues this way, so stop.',
    'Store the finished word at the trie node where it ends. When the walk reaches such a node, report the word and clear the mark, so a second path does not report it again.',
    'After a node has no children and no word left, delete it from its parent. The trie shrinks as words are found, and the walk stops visiting paths that can no longer find anything.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Which cells are neighbours?</strong> The four that share a side. Ask, because some boards in interviews allow diagonals.</li>
  <li><strong>Can a cell repeat inside one word?</strong> No. <code>"tot"</code> needs two different cells holding <code>t</code>.</li>
  <li><strong>In level 2, can two words share a cell?</strong> Yes. Each word is its own search.</li>
  <li><strong>Can the list contain a word and its prefix?</strong> Yes, and both must be reported. This is the case that breaks a search that stops at the first hit.</li>
</ul>

<h3>Level 1: backtracking</h3>
<pre><code>STEPS = ((1, 0), (-1, 0), (0, 1), (0, -1))

def exist(self, board, word):
    rows, cols = len(board), len(board[0])

    def spells(r, c, at):
        if not (0 &lt;= r &lt; rows and 0 &lt;= c &lt; cols) or board[r][c] != word[at]:
            return False
        if at == len(word) - 1:
            return True
        board[r][c] = '#'                       # in use on this path
        found = any(spells(r + dr, c + dc, at + 1) for dr, dc in STEPS)
        board[r][c] = word[at]                  # give the cell back
        return found

    return any(spells(r, c, 0) for r in range(rows) for c in range(cols))</code></pre>
<p>The marker does the work of a visited set: a marked cell never equals a
letter, so the path cannot step back onto itself. Restoring the letter on
the way out is the backtracking step.</p>
<p>The cheap check from the follow-up: count the letters of the board and of
the word. If the word needs more copies of some letter than the board holds,
return <code>false</code> before any walk. The reference does this.</p>

<h3>Level 2: one trie, one walk</h3>
<p>Calling level 1 once per word works on small inputs, and it is a fair
first answer. Its cost is one board walk per word, and words that share a
prefix repeat the same steps. A trie merges those steps: the walk carries a
trie node along with the cell, and it continues only while the node has a
child for the next letter.</p>
<pre><code>END = '$'

def findWords(self, board, words):
    trie = {}
    for word in words:
        node = trie
        for letter in word:
            node = node.setdefault(letter, {})
        node[END] = word

    rows, cols, found = len(board), len(board[0]), []

    def collect(r, c, above):
        if not (0 &lt;= r &lt; rows and 0 &lt;= c &lt; cols):
            return
        letter = board[r][c]
        node = above.get(letter)
        if node is None:
            return
        if END in node:
            found.append(node.pop(END))         # report once
        board[r][c] = '#'
        for dr, dc in STEPS:
            collect(r + dr, c + dc, node)
        board[r][c] = letter
        if not node:
            del above[letter]                   # nothing left below

    for r in range(rows):
        for c in range(cols):
            collect(r, c, trie)
    return found</code></pre>
<p>Popping the end mark keeps a word from being listed twice. Deleting
empty nodes is the pruning step: once every word below a node has been
found, the walk never enters that branch again. On a board with few
different letters this is the difference between a fast search and a very
slow one.</p>

<h3>Complexity</h3>
<ul>
  <li>Level 1: O(m &times; n &times; 3<sup>L</sup>) time for a word of length L, since each step after the first has at most three ways on. O(L) space for the recursion.</li>
  <li>Level 2: building the trie is O(total letters). The walk is O(m &times; n &times; 3<sup>L</sup>) in the worst case for the longest word, shared by all the words. Space is O(total letters) for the trie.</li>
  <li>Level 1 called once per word: the same bound multiplied by the number of words.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Not restoring the cell after a failed branch. Later starts then see a board full of markers.</li>
  <li>Returning as soon as a word is found in level 2. A longer word with the same prefix, such as <code>"tide"</code> after <code>"tid"</code>, is further down the same path.</li>
  <li>Reporting a word once per path that spells it. Clear the end mark, or collect into a set.</li>
  <li>Checking the bounds after reading <code>board[r][c]</code>. In Python a row index of -1 reads the last row without an error.</li>
  <li>Building a new string for the path at every step and looking it up in a set of prefixes. It works, but each step then costs O(L).</li>
</ul>

<h3>Follow-ups the interviewer may reach for</h3>
<ul>
  <li><strong>Diagonal moves are allowed.</strong> Eight steps in <code>STEPS</code>. Nothing else changes, and the branching bound becomes 7.</li>
  <li><strong>Return where each word starts.</strong> Carry the starting cell through the walk and store it with the word.</li>
  <li><strong>The board is huge and the list is small.</strong> Index the cells by letter and start only from cells that hold a first letter of some word.</li>
  <li><strong>Words arrive one at a time.</strong> Then the trie cannot be shared across queries. Level 1 with the letter count check is the right tool.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () => import('./twosigma-word-search.tests.json').then((module) => module.default as TestCase[]),
}
