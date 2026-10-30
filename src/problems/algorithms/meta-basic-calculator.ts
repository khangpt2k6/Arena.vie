import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './meta-basic-calculator.leetcode.json'
import referenceJavaScript from './meta-basic-calculator.reference.js?raw'
import referencePython from './meta-basic-calculator.reference.py?raw'
import starterJavaScript from './meta-basic-calculator.starter.js?raw'
import starterPython from './meta-basic-calculator.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>You are given an arithmetic expression as a string. Implement
<code>calculate(s)</code> to evaluate it without <code>eval</code>.</p>
<p>There is one method, and each level widens what <code>s</code> may
contain: first <code>+ - * /</code>, then parentheses, then a minus sign used
as negation. A solution to a later level must still pass the earlier
ones.</p>
<p>Level 1 is LeetCode 227. Parentheses make it LeetCode 772, and the unary
minus follows LeetCode 224's rule.</p>
`

const source = `
<p>Basic Calculator II (LeetCode 227) ranks seventh on LeetCode's all-time
Meta list (as mirrored in the
<a href="https://github.com/liquidslr/leetcode-company-wise-problems/tree/main/Meta" target="_blank" rel="noreferrer">liquidslr company-wise lists</a>,
updated 21 October 2026). The
<a href="https://www.1point3acres.com/interview/problems/company/meta" target="_blank" rel="noreferrer">1point3acres Meta question bank</a>
lists "Basic Calculator I and II" as one entry with 4 reports between
20 March and 16 September 2026, in phone screens and onsite coding rounds,
for SWE, ML and infra roles. No intern report I found names it, so treat it
as a question the intern loop can draw from rather than one an intern was
seen to get.</p>
<p>The split into levels is this problem's choice: Meta interviewers who ask
227 commonly follow with "now add parentheses", and LeetCode 224 adds the
unary minus. The exact follow-up in those reports is not public.</p>
<p>Tesla asks calculator parsing too. A
<a href="https://leetcode.com/discuss/post/6641335/just-did-an-online-screening-with-tesla-vdzgq/" target="_blank" rel="noreferrer">LeetCode Discuss post</a>
of April 2025 calls a Tesla online screening a variation on Basic Calculator
II and III (the body then shows a small JSONPath evaluator), and the
<a href="https://www.1point3acres.com/interview/problems/company/tesla" target="_blank" rel="noreferrer">1point3acres Tesla bank</a>
lists an extended basic calculator from a SWE phone screen in July 2025.</p>
`

export const metaBasicCalculator: Problem = {
  slug: 'meta-basic-calculator',
  title: 'Basic Calculator: Precedence, Parentheses, Negation',
  difficulty: 'Hard',
  budgetMinutes: 50,
  companies: ['meta', 'tesla'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Stack', 'Strings', 'Parsing'],
  oopFocus: [
    'Let * and / fold into the last term while + and - start a new one, so precedence costs one stack',
    'Treat a parenthesis as a fresh copy of the same state, saved and restored, instead of a second parser',
    'Read a leading minus as 0 minus what follows, so negation needs no special case',
  ],
  summary:
    'One calculate(s) that grows: LeetCode 227 with + - * / and truncating division, then parentheses (LeetCode 772), then a unary minus as in LeetCode 224, all in one O(n) scan.',
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 15,
      title: 'Precedence',
      goal: 'One scan, one stack of terms',
      description: 'LeetCode 227: + - * / with the usual precedence.',
      statement: `
<p>You are given an arithmetic expression <code>s</code>.</p>
<p>Implement <code>calculate(s)</code>. Return its value as an integer.
Anything that evaluates a string for you (<code>eval</code> and the like)
is not allowed.</p>
<ul>
  <li>The expression contains non-negative whole numbers, the four operators <code>+ - * /</code>, and spaces. Spaces are ignored wherever they appear.</li>
  <li><code>*</code> and <code>/</code> are applied before <code>+</code> and <code>-</code>. Operators of the same precedence apply left to right: <code>8/2*2</code> is 8, and <code>5-2+1</code> is 4.</li>
  <li>Division truncates toward zero: <code>7/2</code> is 3.</li>
  <li>The result may be negative.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>s</code> has 1 to 10<sup>5</sup> characters and is always a well formed expression.</li>
  <li>Each number is between 0 and 2<sup>31</sup> - 1, and nothing is ever divided by zero.</li>
  <li>The answer, and every intermediate value, fits in a signed 32 bit integer.</li>
</ul>
<p><strong>Follow-up:</strong> repeatedly finding the first <code>*</code>
and rewriting the string is O(n<sup>2</sup>). The longest hidden case has
about 25,000 characters, with a 1 second limit. Can you do it in O(n)?</p>
`,
    },
    {
      level: 2,
      minutes: 20,
      title: 'Parentheses',
      goal: 'Save the state at "(", restore it at ")"',
      description: 'LeetCode 772: the same operators, now with parentheses.',
      statement: `
<p>The expression may now contain parentheses, always correctly paired. The
contents of a pair are evaluated first, and the result acts as a single
number from outside. All level 1 rules still apply.</p>
<ul>
  <li>Groups may be nested, and may be multiplied or divided like any number: <code>3*(4-1)</code> is 9.</li>
  <li>A group can be negative, so division can now see negative values. It still truncates toward zero: <code>(2-9)/2</code> is -3, not -4.</li>
  <li>Every expression valid at level 1 is still valid and has the same value.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>s</code> has 1 to 10<sup>5</sup> characters. Brackets are balanced, never empty, and nest at most 100 deep.</li>
  <li>Each number is between 0 and 2<sup>31</sup> - 1, nothing is divided by zero, and every intermediate value fits in a signed 32 bit integer.</li>
</ul>
<p><strong>Follow-up:</strong> finding the innermost group, evaluating it
and splicing the result back in is O(n<sup>2</sup>). A hidden case has
3,000 groups, with a 1 second limit. Can your solution pass it?</p>
`,
    },
    {
      level: 3,
      minutes: 15,
      title: 'Negation',
      goal: 'A minus with nothing before it',
      description: 'LeetCode 224\'s rule: - may negate what follows.',
      statement: `
<p>A <code>-</code> can now also mean <strong>negation</strong>: when it has
nothing to subtract from, it flips the sign of what follows. This happens
only at the very beginning of <code>s</code> or directly after a
<code>(</code>, possibly with spaces in between. All level 1 and 2 rules
still apply.</p>
<ul>
  <li><code>-8</code> is minus eight, <code>-(4+6)</code> is -10, and <code>5-(-2)*3</code> is 11.</li>
  <li>Negation behaves like subtracting from zero: <code>-2*3+10</code> means <code>0 - 2*3 + 10</code>, which is 4.</li>
  <li><code>+</code> is never a sign, and two operators never appear next to each other, so <code>2*-3</code> will not appear.</li>
  <li>Everything valid at levels 1 and 2 is still valid and keeps its value.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>s</code> has 1 to 10<sup>5</sup> characters. Brackets are balanced and nest at most 100 deep.</li>
  <li>Each number is between 0 and 2<sup>31</sup> - 1, nothing is divided by zero, and every intermediate value fits in a signed 32 bit integer.</li>
</ul>
`,
    },
  ],
  hints: [
    'Level 1: read the string once, building the current number digit by digit. Remember the operator that came before it.',
    'When the number ends, apply that previous operator: + pushes the number, - pushes its negative, * and / pop the top, combine it with the number, and push the result. The answer is the sum of the stack.',
    'Truncation toward zero: in Python, // floors, so -7 // 2 is -4. Use int(a / b) for small values, or divide the absolute values and fix the sign.',
    'Level 2: on "(", push the current stack and the pending operator somewhere safe and start a fresh stack. On ")", finish the inner expression, sum it, restore the saved state, and treat the sum as the number just read.',
    'Recursion works too: a helper that evaluates from index i and returns (value, index after the closing parenthesis).',
    'Level 3: a minus with no number before it is 0 minus what follows. If the stack starts empty and the pending operator starts as +, that falls out with no extra code.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Integer division?</strong> Yes, truncating toward zero. Ask; it matters once values can be negative.</li>
  <li><strong>Can the input be invalid?</strong> Not here. In the real round, say you assume a valid expression and what you would check if not.</li>
  <li><strong>Spaces?</strong> Anywhere, and they mean nothing. Skip them, but never let a space end an operator's turn: <code>"9 - 4"</code> must still read 4 as the right operand of -.</li>
  <li><strong>Overflow?</strong> Every intermediate value fits in 32 bits here. In Java or C++ you would still say it out loud.</li>
</ul>

<h3>Level 1: a stack of signed terms</h3>
<pre><code>def calculate(self, s):
    terms, op, num = [], "+", 0
    for ch in s + "+":                     # a sentinel flushes the last number
        if ch.isdigit():
            num = num * 10 + int(ch)
        elif ch in "+-*/":
            if op == "+":
                terms.append(num)
            elif op == "-":
                terms.append(-num)
            elif op == "*":
                terms.append(terms.pop() * num)
            else:
                terms.append(int(terms.pop() / num))   # toward zero
            op, num = ch, 0
    return sum(terms)</code></pre>
<p>The expression is a sum of terms, and each term is a run of numbers
joined by <code>*</code> and <code>/</code>. A <code>+</code> or
<code>-</code> starts a new term; <code>*</code> and <code>/</code> keep
working on the newest one. That is all precedence means here. O(n) time,
O(n) space for the stack, which can shrink to O(1) by keeping only the sum
so far and the last term.</p>
<p><code>int(a / b)</code> goes through a float. For values that fit in 32
bits it is exact, but the safe form is to divide the absolute values with
<code>//</code> and put the sign back, which is what the reference does.</p>

<h3>Level 2: a parenthesis is a fresh calculator</h3>
<pre><code>def calculate(self, s):
    def fold(terms, op, num):
        ...                                # the four cases above

    saved = []
    terms, op, num = [], "+", 0
    for ch in s:
        if ch.isdigit():
            num = num * 10 + int(ch)
        elif ch == "(":
            saved.append((terms, op))      # what is waiting outside
            terms, op, num = [], "+", 0
        elif ch in "+-*/)":
            fold(terms, op, num)
            if ch == ")":
                num = sum(terms)           # the group is now just a number
                terms, op = saved.pop()
            else:
                op, num = ch, 0
    fold(terms, op, num)
    return sum(terms)</code></pre>
<p>Inside a group the rules are exactly level 1's, so the group gets its own
<code>terms</code> and <code>op</code>. The outer state waits on a stack.
At <code>)</code> the group collapses to one number, and the outer
expression carries on as if it had just read that number, so
<code>2*(3+4)</code> multiplies by 7 through the normal path. Each
character is handled once: O(n) time.</p>
<p>The recursive version is just as good in an interview: a helper that
evaluates from index <code>i</code> until it meets <code>)</code> or the
end, and returns the value and where it stopped. It uses the call stack
instead of <code>saved</code>, so very deep nesting can hit Python's
recursion limit; here nesting is at most 100, which is fine.</p>
<p>The trap at this level is division. <code>(1-6)/4</code> is -5 / 4.
Python's <code>-5 // 4</code> is -2; the answer is -1.</p>

<h3>Level 3: a minus with nothing before it</h3>
<p>No code changes. At the start of the expression, and right after
<code>(</code>, <code>terms</code> is empty and <code>op</code> is
<code>+</code>. A <code>-</code> there folds a 0 into <code>terms</code>
and sets <code>op</code> to <code>-</code>, so <code>-(4+6)</code> runs as
<code>0 - (4+6)</code>. Because a unary minus can only open an expression
or a group, "0 minus the rest of the term" always gives the same result as
"negate the next operand": <code>-2*3</code> is <code>0 - 6</code> either
way, and truncating division is symmetric, so <code>-7/2</code> is -3
both ways.</p>
<p>If your level 2 code skipped the empty fold at the start, the fix is a
flag "did a number or group come before this minus?" and pushing a 0 when
it did not.</p>

<h3>Complexity</h3>
<ul>
  <li>Every level: O(n) time. O(n) space for the stacks; level 1 can be O(1).</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Applying an operator when you read it instead of when its right operand is complete.</li>
  <li>Dropping the last number because no operator follows it. Fold once more after the loop, or append a sentinel.</li>
  <li>Floor division for negative values, at level 2 and 3.</li>
  <li><code>eval</code>, or Python's <code>//</code> inside <code>eval</code>. Not allowed, and it floors.</li>
  <li>Treating a space as the end of a number and resetting the operator there.</li>
  <li>At level 2, forgetting that the group's value must go through the outer pending operator: <code>2*(3+4)</code> is 14, not 2 + 7.</li>
</ul>

<h3>Follow-ups the interviewer will reach for</h3>
<ul>
  <li><strong>O(1) space at level 1</strong>: keep <code>result</code> and <code>last_term</code> instead of a stack.</li>
  <li><strong>Variables</strong> (LeetCode 770, hard): numbers become names looked up in a map. The scan is the same.</li>
  <li><strong>Exponents</strong>, which bind tighter than <code>*</code> and are right associative: a third level of precedence, easiest with a small recursive descent parser (expression, term, factor, power).</li>
  <li><strong>Reverse Polish notation</strong> (LeetCode 150): one stack, no precedence at all. Converting infix to RPN is the shunting-yard algorithm.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./meta-basic-calculator.tests.json').then((module) => module.default as TestCase[]),
}
