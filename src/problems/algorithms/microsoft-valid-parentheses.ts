import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './microsoft-valid-parentheses.leetcode.json'
import referenceJavaScript from './microsoft-valid-parentheses.reference.js?raw'
import referencePython from './microsoft-valid-parentheses.reference.py?raw'
import starterJavaScript from './microsoft-valid-parentheses.starter.js?raw'
import starterPython from './microsoft-valid-parentheses.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>Three questions about brackets in a string. Each level adds one method to
<code>class Solution</code> in Python, or one function in JavaScript, and
each one takes a string.</p>
<p>Level 1 is LeetCode 20 and should take five minutes. Microsoft
interviewers rarely stop there, so most of the round is the follow-ups.</p>
`

const glassdoor = (id: string, label: string) =>
  `<a href="https://www.glassdoor.com/Interview/Microsoft-Interview-E1651-RVW${id}.htm" target="_blank" rel="noreferrer">${label}</a>`

const source = `
<p>The most reported coding question in Microsoft SWE intern finals from 2024
to 2026. Redmond intern candidates on Glassdoor name it in
${glassdoor('83916424', 'January 2024')},
${glassdoor('100581743', 'October 2024')} and
${glassdoor('105228213', 'November 2025')}, each time as one of the two
45 minute rounds. It is also second on the Microsoft 30 day LeetCode
frequency list in the
<a href="https://github.com/liquidslr/leetcode-company-wise-problems" target="_blank" rel="noreferrer">company-wise problems</a>
snapshot from June 2025, which mixes all levels.</p>
<p>Two Israel intern reports from early 2025
(${glassdoor('94358881', 'January')} and
${glassdoor('94996944', 'February')}) asked a variant where the string holds
other characters as well. That is level 2. Asking where the string breaks,
rather than only whether it does, is this version's choice for that level.
Level 3 is LeetCode 1249, the follow-up that turns a check into a repair.
Neither follow-up is quoted from a report.</p>
<p>Intuit lists it as well. PracHub has
<a href="https://prachub.com/interview-questions/validate-bracket-sequence-2" target="_blank" rel="noreferrer">"Validate bracket sequence"</a>
as an Intuit Software Engineer technical screen question (published April
2026), and the
<a href="https://interviewdb.io/question/intuit" target="_blank" rel="noreferrer">InterviewDB Intuit page</a>
has a Valid Brackets entry last reported in March 2026. Neither gives a
level.</p>
<p>Amazon asked it in a US intern final as well. A candidate in Arlington,
interviewed in February 2024, wrote on
<a href="https://www.glassdoor.com/Interview/Amazon-Interview-E6036-RVW92713883.htm" target="_blank" rel="noreferrer">Glassdoor</a>
that the coding part was this question, followed by how to build the stack
they used out of two queues, discussed without code. They got an offer.</p>
<p>ServiceNow: an IC2 candidate in Hyderabad got Valid Parentheses in their
fifth round and an offer in May 2025
(<a href="https://leetcode.com/discuss/post/6749919/" target="_blank" rel="noreferrer">LeetCode Discuss</a>).
LeetCode 20 is at 75% on the
<a href="https://raw.githubusercontent.com/snehasishroy/leetcode-companywise-interview-questions/master/servicenow/all.csv" target="_blank" rel="noreferrer">ServiceNow LeetCode list</a>.</p>
<p>Meta asks level 3 more than any other question: Minimum Remove to Make
Valid Parentheses ranks first on LeetCode's all-time Meta list (as mirrored
in the
<a href="https://github.com/liquidslr/leetcode-company-wise-problems/tree/main/Meta" target="_blank" rel="noreferrer">liquidslr company-wise lists</a>,
updated 21 October 2026), and the
<a href="https://www.1point3acres.com/interview/problems/company/meta" target="_blank" rel="noreferrer">1point3acres Meta question bank</a>
lists it with 4 phone screen reports from December 2025 to August 2026,
with no level given.</p>
`

export const microsoftValidParentheses: Problem = {
  slug: 'microsoft-valid-parentheses',
  title: 'Valid Parentheses, Then Where It Breaks',
  difficulty: 'Medium',
  budgetMinutes: 30,
  companies: ['microsoft', 'intuit', 'amazon', 'servicenow', 'meta'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Strings', 'Stack'],
  oopFocus: [
    'Use a stack because the order of the open brackets matters, not their counts',
    'Push indexes when the answer is a position',
    'Mark what to delete, then build the string once',
  ],
  summary:
    'Check brackets with a stack, then report the index where a string full of other characters first breaks, then delete the fewest parentheses to make a string valid.',
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 5,
      title: 'Valid or not',
      goal: 'Every closer matches the innermost open bracket',
      description: 'LeetCode 20, the warm up.',
      statement: `
<p><code>s</code> is made of brackets and nothing else: round
<code>()</code>, square <code>[]</code> and curly <code>{}</code>. Return
<code>true</code> if the brackets are properly matched, and
<code>false</code> if they are not.</p>
<p>Read <code>s</code> from left to right. It is matched when:</p>
<ul>
  <li>Every closing bracket closes the most recent opening bracket that is still open.</li>
  <li>That opening bracket is of the same kind.</li>
  <li>Nothing is left open at the end.</li>
</ul>
<p>Write <code>isValid(s)</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>s</code> has 1 to 10<sup>4</sup> characters.</li>
  <li>Each of them is one of the six brackets above.</li>
</ul>
`,
    },
    {
      level: 2,
      minutes: 10,
      title: 'Where it breaks',
      goal: 'Skip everything else and return a position',
      description: 'Brackets inside code or text, and the index of the first error.',
      statement: `
<p>Now <code>s</code> is a line of code or text: the three kinds of brackets
sit among letters, digits, spaces and other symbols. Every character that is
not one of <code>()[]{}</code> is ignored, including <code>&lt;</code> and
<code>&gt;</code>.</p>
<p>Return <code>-1</code> if the brackets in <code>s</code> are valid under
the level 1 rules. Otherwise return the index in <code>s</code> of the first
error, the way an editor would underline it:</p>
<ul>
  <li>Read <code>s</code> from left to right. A closing bracket with nothing open, or with the wrong kind of bracket innermost, is an error at its own index. Stop at the first one.</li>
  <li>If the scan reaches the end with no such error but brackets are still open, the error is the oldest of them: return the index of the leftmost opening bracket never closed.</li>
</ul>
<p>Write <code>firstErrorIndex(s)</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>0 &lt;= s.length &lt;= 10<sup>4</sup></code></li>
  <li><code>s</code> holds printable ASCII characters (codes 32 to 126).</li>
</ul>
<p><strong>Follow-up:</strong> the level 1 stack of characters can tell you
that the string is broken. What does it need to hold to tell you where?</p>
`,
    },
    {
      level: 3,
      minutes: 15,
      title: 'Fewest removals',
      goal: 'Turn the check into a repair',
      description: 'LeetCode 1249: delete the fewest parentheses so the string is valid.',
      statement: `
<p>Now <code>s</code> mixes lowercase letters with round brackets only.
Delete as few <code>(</code> and <code>)</code> as you can so that what is
left is balanced, and return what is left. Letters always stay.</p>
<p>A string is valid when every <code>(</code> is matched by a later
<code>)</code> and every <code>)</code> matches an earlier <code>(</code>.
The empty string and a string of letters only are valid.</p>
<p>Several strings can be equally short. To make the answer unique, pair each
<code>)</code> with the closest <code>(</code> before it that is not paired
yet. Remove every <code>)</code> that finds none, and every <code>(</code>
still unpaired at the end. That always removes the minimum number.</p>
<p>Write <code>minRemoveToMakeValid(s)</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>s</code> has 1 to 10<sup>5</sup> characters.</li>
  <li>Each of them is a lowercase letter, <code>(</code> or <code>)</code>.</li>
</ul>
<p><strong>Follow-up:</strong> hidden cases have 100,000 characters and half
of them to delete. Keeping the indexes to delete in a list and checking
<code>i in drop</code> for every character is O(n<sup>2</sup>) and runs out
of time. Can you mark and build the answer in O(n)?</p>
`,
    },
  ],
  hints: [
    'Level 1: counting each kind is not enough, "{(})" balances every kind and is still invalid. Keep a stack of the open brackets and check each closer against the top.',
    'Remember the two ways level 1 fails late: a closer that finds the stack empty, and a stack that is not empty when the string ends.',
    'Level 2: push indexes instead of characters. s[stack[-1]] still tells you the kind, and the index is the answer you may need to return.',
    'At the end of level 2, the leftover indexes are the brackets never closed. The oldest one is at the bottom of the stack: stack[0].',
    'Level 3: run the level 2 scan on "(" and ")" only. A ")" that finds the stack empty is one to delete. The indexes left on the stack at the end are the rest.',
    'Collect the indexes to delete in a set, then build the answer with one join over the characters you keep. Never slice the string inside the loop.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Which characters count?</strong> Level 1 has brackets only. Level 2 mixes in anything printable and ignores it. Ask, because the real reports switch between the two.</li>
  <li><strong>Can the string be empty?</strong> Not at level 1. At level 2 it can, and it is valid.</li>
  <li><strong>Which error comes first at level 2?</strong> A bad closer is reported at its own index, as soon as the scan meets it. An unclosed opener can only be known at the end, so it loses to any bad closer.</li>
  <li><strong>Which answer at level 3 when several are equally short?</strong> The one the statement pins down: each <code>)</code> pairs with the nearest unpaired <code>(</code>. In a real round, LeetCode accepts any, so say which one your code returns.</li>
</ul>

<h3>Level 1: a stack of open brackets</h3>
<pre><code>CLOSER_TO_OPENER = {")": "(", "]": "[", "}": "{"}

def isValid(self, s):
    stack = []
    for ch in s:
        if ch in CLOSER_TO_OPENER:
            if not stack or stack.pop() != CLOSER_TO_OPENER[ch]:
                return False
        else:
            stack.append(ch)
    return not stack</code></pre>
<p>A counter per kind fails on <code>"{(})"</code>: every kind balances, but
the <code>}</code> arrives while <code>(</code> is the innermost open
bracket. Only the order of the open brackets catches that, and a stack is
that order. Map each closer to its opener so the check is one lookup. Odd
length means invalid, which is a cheap early return worth saying out
loud.</p>

<h3>Level 2: push indexes</h3>
<pre><code>def firstErrorIndex(self, s):
    stack = []
    for i, ch in enumerate(s):
        if ch in "([{":
            stack.append(i)
        elif ch in CLOSER_TO_OPENER:
            if not stack or s[stack[-1]] != CLOSER_TO_OPENER[ch]:
                return i
            stack.pop()
    return stack[0] if stack else -1</code></pre>
<ul>
  <li>Ignoring other characters falls out of the branches: a character that is neither an opener nor a closer hits no branch. The <code>else</code> from level 1 has to go, or letters land on the stack.</li>
  <li>The stack now holds indexes, so the kind is <code>s[stack[-1]]</code>. One stack answers both questions.</li>
  <li>The stack grows left to right, so its bottom is the oldest bracket still open. That is <code>stack[0]</code>, not <code>stack[-1]</code>.</li>
</ul>

<h3>Level 3: mark, then build once</h3>
<pre><code>def minRemoveToMakeValid(self, s):
    drop, open_indexes = set(), []
    for i, ch in enumerate(s):
        if ch == "(":
            open_indexes.append(i)
        elif ch == ")":
            if open_indexes:
                open_indexes.pop()
            else:
                drop.add(i)
    drop.update(open_indexes)
    return "".join(ch for i, ch in enumerate(s) if i not in drop)</code></pre>
<p>This is the level 2 scan again, restricted to parentheses. Every
<code>)</code> that finds nothing open must go, since no deletion to its
right can give it a partner. Every <code>(</code> left at the end must go
too. Nothing else needs to: the remaining characters pair up exactly as the
scan paired them, so the count is the minimum.</p>
<p>A common variant needs no stack. Pass left to right with a counter,
dropping each <code>)</code> that finds the counter at zero. Whatever the
counter ends at is how many <code>(</code> are extra, and the second pass
drops that many, starting from the right end. It removes the same
<code>)</code>, but the rightmost <code>(</code> rather than the ones the
stack leaves. Both are minimal, and they can return different strings: on
<code>"(a(b)"</code> the stack gives <code>"a(b)"</code> and the two passes
give <code>"(ab)"</code>. That is why the statement fixes one.</p>

<h3>Complexity</h3>
<ul>
  <li>All three levels: O(n) time, O(n) space for the stack.</li>
  <li>Level 3 also builds one output string, O(n).</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Counters instead of a stack, which accepts <code>"{(})"</code>.</li>
  <li>Popping an empty stack on a leading closer. Python raises; JavaScript returns <code>undefined</code>, which the comparison has to catch.</li>
  <li>Forgetting the final check, so <code>"((("</code> passes.</li>
  <li>Level 2 with the level 1 <code>else</code> still there, which pushes letters and spaces.</li>
  <li>Level 2 reporting the newest unclosed opener (<code>stack[-1]</code>) instead of the oldest.</li>
  <li>Level 3 keeping the marks in a list and testing <code>i in drop</code>, which is O(n) per check. On the hidden cases that is minutes, not milliseconds. Use a set or a boolean array.</li>
  <li>Level 3 deleting with <code>s = s[:i] + s[i + 1:]</code> inside the loop. It shifts every later index, so the marks go stale, and it is O(n<sup>2</sup>) copying. A fast memcpy hides that at 100,000 characters, but an interviewer will still call it out. Mark first, build once.</li>
</ul>

<h3>Follow-ups the interviewer will reach for</h3>
<ul>
  <li><strong>Longest valid substring.</strong> LeetCode 32: seed the stack with <code>-1</code> and measure from the new top after each match. Arena has it as level 3 of <code>rippling-parentheses-depth</code>.</li>
  <li><strong>Brackets inside string literals.</strong> A real code checker must skip a <code>(</code> inside quotes. Add a flag that flips on each unescaped quote and skip brackets while it is set.</li>
  <li><strong>A stream too large for memory.</strong> The scan is one pass, so it works on a stream. The stack is the only memory, and for parentheses only it shrinks to a counter.</li>
  <li><strong>Test cases.</strong> Microsoft interviewers often ask you to list them before you run anything: empty, one closer, one opener, crossed kinds, valid then one extra opener, very deep nesting.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./microsoft-valid-parentheses.tests.json').then((module) => module.default as TestCase[]),
}
