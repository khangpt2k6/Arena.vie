import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './rippling-parentheses-depth.leetcode.json'
import referenceJavaScript from './rippling-parentheses-depth.reference.js?raw'
import referencePython from './rippling-parentheses-depth.reference.py?raw'
import starterJavaScript from './rippling-parentheses-depth.starter.js?raw'
import starterPython from './rippling-parentheses-depth.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>You are given a string that contains brackets. Each level asks how the
brackets nest.</p>
<p>Implement the following methods in the provided <code>Solution</code> class
(top-level functions in JavaScript). Each level adds one method. Every method
takes a string and returns an integer.</p>
`

const source = `
<p>Two reports. A San Francisco SWE intern candidate wrote on
<a href="https://www.jointaro.com/interviews/companies/rippling/experiences/software-engineer-intern-san-francisco-california-october-1-2025-no-offer-positive-fdb2262c/" target="_blank" rel="noreferrer">Jointaro</a>
(October 1, 2025) that one of the two questions in a 50 minute round asked
for "the deepest level of nesting" in a string, with parentheses marking the
levels. That is level 1, which is LeetCode 1614.</p>
<p>An SDE-1 on-campus candidate wrote on
<a href="https://leetcode.com/discuss/post/6389562/rippling-sde-1-interview-experience-on-c-vvow/" target="_blank" rel="noreferrer">LeetCode Discuss</a>
(December 2024) that round 2 was LeetCode 1614, then a merge intervals
question, then LeetCode 32, Longest Valid Parentheses, which is level 3. The
code had to run against hidden tests.</p>
<p>Level 2 is not from either report. It is the follow-up that sits between
them: the same depth, once the input may be invalid and holds more than one
kind of bracket.</p>
<p>Morgan Stanley: Longest Valid Parentheses (LeetCode 32) was in a 2022 India
intern assessment (LeetCode Discuss), and it is in Morgan Stanley's
LeetCode company list in the snehasishroy company-wise snapshot.</p>
`

export const ripplingParenthesesDepth: Problem = {
  slug: 'rippling-parentheses-depth',
  title: 'Parentheses Depth, Then Longest Valid Run',
  difficulty: 'Medium',
  budgetMinutes: 35,
  companies: ['rippling', 'morganstanley'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Strings', 'Stack', 'Dynamic programming'],
  oopFocus: [
    'Use the least state that answers the question: a counter, then a stack',
    'Store indexes on the stack when the answer is a length',
    'Seed the stack with a sentinel instead of special-casing the start',
  ],
  summary:
    'Nesting depth of a valid parentheses string, then of any string with three bracket kinds that may be invalid, then the longest valid parentheses substring.',
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 5,
      title: 'Depth of a valid string',
      goal: 'The most pairs open at once',
      description: 'Return the nesting depth of a balanced string.',
      statement: `
<p>You are given a string <code>s</code> of digits, operators and
parentheses. Its parentheses are balanced and properly nested.</p>
<p>Implement <code>maxDepth(s)</code>. Return the <strong>nesting
depth</strong> of <code>s</code>.</p>
<ul>
  <li>Read <code>s</code> from left to right. A pair of parentheses is open from its <code>(</code> up to its matching <code>)</code>.</li>
  <li>The nesting depth is the largest number of pairs open at the same moment.</li>
  <li>If <code>s</code> has no parentheses, the depth is <code>0</code>.</li>
  <li>Digits and operators can appear anywhere and do not change the depth.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>s</code> is 1 to 100 characters long.</li>
  <li>Its characters are digits, the operators <code>+ - * /</code>, and parentheses.</li>
  <li>The parentheses always balance: every <code>(</code> has a matching <code>)</code> after it, and pairs never cross.</li>
</ul>
`,
    },
    {
      level: 2,
      minutes: 10,
      title: 'Depth, checked',
      goal: 'Three bracket kinds, and -1 for an invalid string',
      description: 'The same depth when the input may be invalid.',
      statement: `
<p><code>s</code> can now contain three kinds of brackets, <code>( )</code>,
<code>[ ]</code> and <code>{ }</code>, among any other characters. It is no
longer guaranteed to be valid.</p>
<p>Implement <code>maxDepthChecked(s)</code>. Return the nesting depth of
<code>s</code>, counting all three kinds together, or <code>-1</code> if
<code>s</code> is not valid.</p>
<ul>
  <li><code>s</code> is <strong>valid</strong> when every closing bracket closes the most recent opening bracket that is still open, that bracket is of the same kind, and nothing is left open at the end.</li>
  <li>Kinds nest inside each other and all count toward the depth: <code>"{[()]}"</code> has depth 3.</li>
  <li>Every other character is ignored, including <code>&lt;</code>, <code>&gt;</code>, quotes and spaces.</li>
  <li>A string with no brackets, including the empty string, is valid and has depth <code>0</code>.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>0 &lt;= s.length &lt;= 10<sup>4</sup></code></li>
  <li><code>s</code> holds printable ASCII characters (codes 32 to 126).</li>
</ul>
<p><strong>Follow-up:</strong> can you find an invalid string that a separate
counter per bracket kind would accept?</p>
`,
    },
    {
      level: 3,
      minutes: 20,
      title: 'Longest valid run',
      goal: 'The longest well-formed substring',
      description: 'Return the length of the longest valid substring.',
      statement: `
<p><code>s</code> now contains only <code>(</code> and <code>)</code>, and it
may be unbalanced.</p>
<p>Implement <code>longestValidParentheses(s)</code>. Return the length of the
longest valid substring of <code>s</code>.</p>
<ul>
  <li>A substring is a contiguous part of <code>s</code>.</li>
  <li>A substring is <strong>valid</strong> when every <code>(</code> in it is matched by a later <code>)</code> in it, and every <code>)</code> in it matches an earlier <code>(</code> in it.</li>
  <li>Return <code>0</code> if there is no valid substring.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>s</code> is empty or up to 3 * 10<sup>4</sup> characters long.</li>
  <li>Every character of <code>s</code> is a parenthesis.</li>
</ul>
<p><strong>Follow-up:</strong> hidden cases have 30,000 characters. Can you
solve it in one pass, and then with O(1) extra space?</p>
`,
    },
  ],
  hints: [
    'Level 1: the string is valid, so one counter is enough. Add one on "(", subtract one on ")", and keep the largest value it reaches.',
    'Level 2: a counter per kind says "[(])" is fine. Keep a stack of the open brackets instead. A closer must match the one on top.',
    'The height of that stack is the current depth, so take the max as you push. Return -1 as soon as a closer finds an empty stack or the wrong kind, and also if anything is still open at the end.',
    'Level 3: push the index of every "(". When a ")" pops one, the valid run that ends here starts right after the index that is now on top.',
    'Put -1 at the bottom of the stack before you start. When a ")" empties the stack, push its own index: no valid run can cross an unmatched ")".',
    'For O(1) space, count opens and closes left to right, reset both when closes pass opens, and record 2 * opens whenever they are equal. Then repeat right to left with the roles swapped, to catch runs like the "()()" in "((()()" that never balance from the left.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Is the input always valid?</strong> At level 1 yes, and that is what lets a counter replace the stack. Ask, because the answer changes the code.</li>
  <li><strong>Which characters are brackets?</strong> At level 2, three kinds. Angle brackets and quotes are not, and everything else is ignored.</li>
  <li><strong>What comes back for invalid input?</strong> <code>-1</code> at level 2, an impossible depth, so it cannot be confused with a real answer.</li>
  <li><strong>Substring or subsequence at level 3?</strong> Substring. A subsequence answer is just twice the number of matched pairs.</li>
</ul>

<h3>Level 1: one counter</h3>
<pre><code>def maxDepth(self, s):
    depth = best = 0
    for ch in s:
        if ch == "(":
            depth += 1
            best = max(best, depth)
        elif ch == ")":
            depth -= 1
    return best</code></pre>
<p>Update <code>best</code> on the way in, not on the way out. O(n) time,
O(1) space. Say it, write it, and move on: this level is worth five
minutes.</p>

<h3>Level 2: a stack, because kinds must match</h3>
<pre><code>CLOSER_TO_OPENER = {")": "(", "]": "[", "}": "{"}

def maxDepthChecked(self, s):
    stack, best = [], 0
    for ch in s:
        if ch in "([{":
            stack.append(ch)
            best = max(best, len(stack))
        elif ch in CLOSER_TO_OPENER:
            if not stack or stack.pop() != CLOSER_TO_OPENER[ch]:
                return -1
    return -1 if stack else best</code></pre>
<p>This is LeetCode 20 with the depth read off the stack's height. Counters
fail on <code>"[(])"</code>: each kind balances on its own, but the
<code>]</code> arrives while <code>(</code> is the innermost open bracket.
Only the order of the open brackets catches that, and a stack is that
order.</p>

<h3>Level 3: a stack of indexes</h3>
<pre><code>def longestValidParentheses(self, s):
    stack = [-1]
    best = 0
    for i, ch in enumerate(s):
        if ch == "(":
            stack.append(i)
            continue
        stack.pop()
        if stack:
            best = max(best, i - stack[-1])
        else:
            stack.append(i)
    return best</code></pre>
<p>The stack holds the indexes of <code>(</code> not matched yet, sitting on
top of a floor: the index just before the current run could start. When a
<code>)</code> matches, the valid run ending at <code>i</code> starts right
after the new top, so its length is <code>i - stack[-1]</code>. An unmatched
<code>)</code> becomes the new floor. Seeding the floor with <code>-1</code>
means a run that starts at index 0 needs no special case.</p>
<p>Trace <code>"())(())"</code>: the first pair gives 2, the unmatched
<code>)</code> at index 2 pops the floor and becomes the new one, and the two
closes at the end give 2 and then 6 - 2 = 4. The answer is 4.</p>

<h3>Two other ways to do level 3</h3>
<ul>
  <li><strong>Two counters, two passes, O(1) space.</strong> Left to right, count opens and closes; when they are equal record twice the count, when closes pass opens reset both. That misses runs inside an excess of <code>(</code>, like the <code>"()()"</code> in <code>"((()()"</code>, so run it again right to left with the roles swapped.</li>
  <li><strong>DP.</strong> <code>dp[i]</code> is the longest valid run ending at <code>i</code>. On a <code>)</code> after <code>(</code> it is <code>dp[i-2] + 2</code>; on <code>))</code> look at <code>j = i - dp[i-1] - 1</code> and, if <code>s[j]</code> is <code>(</code>, take <code>dp[i-1] + 2 + dp[j-1]</code>. Forgetting the <code>dp[j-1]</code> term is the usual bug: it joins <code>"()"</code> with the <code>"(())"</code> after it.</li>
</ul>

<h3>Complexity</h3>
<ul>
  <li>Level 1: O(n) time, O(1) space.</li>
  <li>Level 2: O(n) time, O(n) space for the stack.</li>
  <li>Level 3: O(n) time; O(n) space for the stack or the DP, O(1) for the two passes.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Level 2 with counters, which accepts <code>"[(])"</code> and <code>"{(})"</code>.</li>
  <li>Popping an empty stack on a leading closer. In Python that raises; in JavaScript <code>pop()</code> returns <code>undefined</code> and the mismatch check has to catch it.</li>
  <li>Forgetting the final check that nothing is left open, so <code>"((("</code> returns 3.</li>
  <li>Level 3: pushing characters instead of indexes, which tells you a run is valid but not how long it is.</li>
  <li>Level 3: counting every pair matched since the last unmatched <code>)</code>. On <code>"()(()"</code> that gives 4, but the <code>(</code> left open in the middle splits the runs and the answer is 2.</li>
</ul>

<h3>Follow-ups the interviewer will reach for</h3>
<ul>
  <li><strong>Return the substring, not its length.</strong> Remember the start along with <code>best</code>: it is <code>stack[-1] + 1</code> at the moment you record it.</li>
  <li><strong>Make the string valid with the fewest removals.</strong> LeetCode 1249: the indexes left on the stack, plus every unmatched closer, are exactly what to delete.</li>
  <li><strong>Depth per kind.</strong> Keep a counter per kind next to the stack and take each one's max.</li>
  <li><strong>The rest of the round.</strong> The SDE-1 report put merge intervals between these two questions, so be ready to switch topics fast: sort by start, then extend or append.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./rippling-parentheses-depth.tests.json').then((module) => module.default as TestCase[]),
}
