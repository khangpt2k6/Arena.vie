import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './meta-valid-palindrome.leetcode.json'
import referenceJavaScript from './meta-valid-palindrome.reference.js?raw'
import referencePython from './meta-valid-palindrome.reference.py?raw'
import starterJavaScript from './meta-valid-palindrome.starter.js?raw'
import starterPython from './meta-valid-palindrome.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>Three palindrome checks on one string, each a step up from the last. Each
level adds one method to <code>class Solution</code> in Python, or one
function in JavaScript.</p>
<p>The levels are LeetCode 125, 680 and 1216 as they stand. A Meta coding
round is two problems in 45 minutes, so the first two levels are worth doing
against the clock: about 10 minutes each, talking the whole way.</p>
`

const source = `
<p>Valid Palindrome II (LeetCode 680) is one of the most reported Meta
questions. The
<a href="https://www.1point3acres.com/interview/problems/company/meta" target="_blank" rel="noreferrer">1point3acres Meta question bank</a>
lists it with 6 reports between 20 November 2025 and 24 August 2026, in
phone screens and onsite coding rounds, for SWE, ML and infra roles. None of
those reports gives an intern level. On LeetCode's own Meta company list (the
all-time ranking, as mirrored in the
<a href="https://github.com/liquidslr/leetcode-company-wise-problems/tree/main/Meta" target="_blank" rel="noreferrer">liquidslr company-wise lists</a>,
updated 21 October 2026) it ranks third, and Valid Palindrome (LeetCode 125)
ranks twentieth.</p>
<p>Level 1 also has a direct report: a Meta software engineer phone screen
on
<a href="https://www.interviewdb.io/warren/company/meta" target="_blank" rel="noreferrer">InterviewDB</a>,
dated 27 March 2026, opened with a plain palindrome check on a string and
then asked for a <code>cd</code> function. The post does not say whether
punctuation and case were ignored; this level uses LeetCode 125's
rules.</p>
<p>Level 3 is not from a report. It is LeetCode 1216, Valid Palindrome III,
which sits on LeetCode's Meta list as a hard and is the natural "what if you
may delete k characters" follow-up to level 2.</p>
<p>ServiceNow: a palindrome check was one of three online assessment
questions for an Associate Software Engineer candidate in Hyderabad,
interviewed November 2024
(<a href="https://www.glassdoor.com/Interview/ServiceNow-Interview-E403326-RVW99208339.htm" target="_blank" rel="noreferrer">Glassdoor</a>).
The report does not say which palindrome variant.</p>
`

export const metaValidPalindrome: Problem = {
  slug: 'meta-valid-palindrome',
  title: 'Valid Palindrome, Then One Deletion, Then k',
  difficulty: 'Medium',
  budgetMinutes: 35,
  companies: ['meta', 'servicenow'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Two pointers', 'Strings', 'Dynamic programming'],
  oopFocus: [
    'Move two pointers inward and skip characters in place instead of building a cleaned copy',
    'At the first mismatch, branch exactly once and finish each branch in a straight line',
    'Turn "at most k deletions" into the cost of the cheapest fix over substrings, filled bottom up',
  ],
  summary:
    'LeetCode 125, 680 and 1216: a palindrome check that ignores punctuation and case, then one allowed deletion in O(n), then k deletions with an O(n^2) table.',
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 10,
      title: 'Letters and digits only',
      goal: 'Two pointers that skip what does not count',
      description: 'LeetCode 125: ignore case and anything that is not a letter or digit.',
      statement: `
<p>Lowercase every letter of <code>s</code> and throw away everything that
is not a letter or a digit. If what is left is the same read backwards,
<code>s</code> counts as a palindrome.</p>
<p>Write <code>isPalindrome(s)</code>, returning <code>true</code> or
<code>false</code>.</p>
<ul>
  <li>Letters are <code>a</code> to <code>z</code> in either case, and digits are <code>0</code> to <code>9</code>. Spaces, punctuation and every other symbol are skipped.</li>
  <li>Digits are kept and compared like letters, so <code>"4G"</code> is not a palindrome: 4 and g differ.</li>
  <li>If nothing is left after filtering, the answer is <code>true</code>.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>s</code> has 0 to 2 * 10<sup>5</sup> characters, all printable ASCII.</li>
</ul>
<p><strong>Follow-up:</strong> the filtered, lowercased copy costs O(n)
extra memory. Can you compare in place with O(1) extra space?</p>
`,
    },
    {
      level: 2,
      minutes: 10,
      title: 'One deletion',
      goal: 'Branch once at the first mismatch',
      description: 'LeetCode 680: may deleting at most one character make it a palindrome?',
      statement: `
<p>From here on <code>s</code> is lowercase letters only. You may delete
one character of <code>s</code>, or none. Write
<code>validPalindrome(s)</code>: return <code>true</code> if that is enough
to make <code>s</code> a palindrome, and <code>false</code> if it is
not.</p>
<ul>
  <li>A string that is a palindrome already needs no deletion, so it returns <code>true</code>.</li>
  <li>The deleted character can sit anywhere, the first and last positions included.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>s</code> has 1 to 10<sup>5</sup> characters, each a lowercase letter.</li>
</ul>
<p><strong>Follow-up:</strong> trying every deletion and checking what
remains is O(n<sup>2</sup>). Hidden cases have 50,000 characters with
a 1 second limit. Can you do it in O(n)?</p>
`,
    },
    {
      level: 3,
      minutes: 15,
      title: 'k deletions',
      goal: 'The cheapest fix for every substring',
      description: 'LeetCode 1216: may deleting at most k characters make it a palindrome?',
      statement: `
<p>Now you may delete up to <code>k</code> characters. Write
<code>isValidPalindrome(s, k)</code>: return <code>true</code> if some set of
at most <code>k</code> deletions leaves a palindrome, and
<code>false</code> otherwise.</p>
<ul>
  <li>With <code>k = 0</code>, <code>s</code> has to be a palindrome as it stands.</li>
  <li>Level 2's move, skipping one side at the first mismatch, is not enough on its own any more: with several deletions, an early choice can turn out wrong later.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>s</code> has 1 to 1,000 characters, each a lowercase letter.</li>
  <li><code>k</code> is between 0 and the length of <code>s</code>.</li>
</ul>
<p><strong>Follow-up:</strong> branching both ways at every mismatch is
exponential. Hidden cases have 1,000 characters with an 8 second limit, so
the answer has to be O(n<sup>2</sup>). A memoized recursion can go 1,000
calls deep, which is the default Python recursion limit, so raise the limit
or fill a table bottom up.</p>
`,
    },
  ],
  hints: [
    'Level 1: keep two indexes, one at each end. Move whichever one sits on a character that does not count, then compare lowercased characters.',
    'Level 2: walk in from both ends while the characters match. At the first mismatch s[i] != s[j], one of those two characters has to be the deleted one.',
    'So check whether s[i+1..j] or s[i..j-1] is a palindrome, with plain two pointers and no further deletions. That is O(n) in total.',
    'Level 3: let cost(i, j) be the fewest deletions that make s[i..j] a palindrome. If s[i] == s[j], it is cost(i+1, j-1); otherwise it is 1 + min(cost(i+1, j), cost(i, j-1)).',
    'Fill cost for short substrings first: i from the end of the string down to 0, and j from i+1 up. One row of n numbers is enough if you keep the diagonal value in a variable.',
    'Another way to see it: the deletions needed are n minus the length of the longest palindromic subsequence, which is the longest common subsequence of s and its reverse.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Which characters count at level 1?</strong> Letters and digits only, compared case-insensitively. Ask; some interviewers mean the raw string.</li>
  <li><strong>Is the empty string a palindrome?</strong> Yes.</li>
  <li><strong>At level 2, is "already a palindrome" a yes?</strong> Yes: "at most one" deletion includes zero.</li>
  <li><strong>How long can the string be?</strong> 10<sup>5</sup> at level 2 rules out trying every deletion. 1,000 at level 3 is a hint that O(n<sup>2</sup>) is expected.</li>
</ul>

<h3>Level 1: skip in place</h3>
<pre><code>def isPalindrome(self, s):
    i, j = 0, len(s) - 1
    while i &lt; j:
        if not s[i].isalnum():
            i += 1
        elif not s[j].isalnum():
            j -= 1
        elif s[i].lower() != s[j].lower():
            return False
        else:
            i += 1
            j -= 1
    return True</code></pre>
<p>O(n) time and O(1) extra space. The one-liner that filters, lowercases and
compares with the reverse is also O(n) and is fine to mention first, but
Meta interviewers usually ask for the constant space version next. In
JavaScript, test characters with <code>/[A-Za-z0-9]/</code>; there is no
built-in <code>isalnum</code>.</p>

<h3>Level 2: one branch, then straight lines</h3>
<pre><code>def validPalindrome(self, s):
    def is_pal(i, j):
        while i &lt; j:
            if s[i] != s[j]:
                return False
            i, j = i + 1, j - 1
        return True

    i, j = 0, len(s) - 1
    while i &lt; j:
        if s[i] != s[j]:
            return is_pal(i + 1, j) or is_pal(i, j - 1)
        i, j = i + 1, j - 1
    return True</code></pre>
<p>Everything outside <code>[i, j]</code> already matches, so it stays. One
of <code>s[i]</code> and <code>s[j]</code> must go, and after that no more
deletions are allowed, so each branch is a plain check. At most three
linear scans: O(n) time, O(1) space.</p>
<p>The classic bug is picking one side greedily, for example "delete the
right character if <code>s[i] == s[j-1]</code>". In
<code>"aabaaba"</code> the first mismatch is an <code>a</code> against a
<code>b</code>, both neighbours match, and only deleting the left
character works. Check both.</p>

<h3>Level 3: the cheapest fix for every substring</h3>
<p>With k deletions the choices compound, so turn it into a number: the
fewest deletions that make <code>s[i..j]</code> a palindrome.</p>
<pre><code>cost(i, j) = 0                                   if i &gt;= j
           = cost(i+1, j-1)                      if s[i] == s[j]
           = 1 + min(cost(i+1, j), cost(i, j-1)) otherwise</code></pre>
<p>The answer is <code>cost(0, n-1) &lt;= k</code>. Matching ends are free
to keep (keeping them never hurts), and a mismatch costs one deletion on one
side. Filled bottom up with one row:</p>
<pre><code>def isValidPalindrome(self, s, k):
    n = len(s)
    if n &lt;= 1:
        return True
    cost = [0] * n
    for i in range(n - 2, -1, -1):
        inner = 0                     # cost(i+1, j-1)
        for j in range(i + 1, n):
            below = cost[j]           # cost(i+1, j), from the previous row
            if s[i] == s[j]:
                cost[j] = inner
            else:
                cost[j] = 1 + min(below, cost[j - 1])
            inner = below
    return cost[n - 1] &lt;= k</code></pre>
<p>O(n<sup>2</sup>) time and O(n) space. The same number is
<code>n - LPS(s)</code>, where LPS is the longest palindromic subsequence,
and LPS is the longest common subsequence of <code>s</code> and its reverse.
Saying that link out loud is worth points.</p>
<p>A top-down memo with <code>@cache</code> is just as correct and often
quicker to write. Its recursion can go n calls deep, though, which at
n = 1,000 meets Python's default limit of 1,000 frames. Call
<code>sys.setrecursionlimit</code> or go bottom up.</p>

<h3>Complexity</h3>
<ul>
  <li>Level 1: O(n) time, O(1) extra space.</li>
  <li>Level 2: O(n) time, O(1) extra space.</li>
  <li>Level 3: O(n<sup>2</sup>) time, O(n) space with one row (O(n<sup>2</sup>) with the full table).</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Level 1: comparing before skipping, or skipping on one side only, so a run of punctuation on the left throws the pointers out of step.</li>
  <li>Level 1: treating digits as junk. <code>"4G"</code> is false because 4 and g differ, not because 4 is skipped.</li>
  <li>Level 2: building <code>s[:i] + s[i+1:]</code> for every i. Right answer, O(n<sup>2</sup>) time, and it times out at 50,000 characters.</li>
  <li>Level 2: one greedy choice at the mismatch instead of trying both sides.</li>
  <li>Level 2: allowing a second deletion inside the branch, which answers "at most two".</li>
  <li>Level 3: reusing level 2's greedy walk with a counter. <code>"aabbab"</code> with k = 2 is true, and always deleting on the same side at a mismatch says false.</li>
</ul>

<h3>Follow-ups the interviewer will reach for</h3>
<ul>
  <li><strong>Return which character to delete.</strong> Level 2 already knows: the index of the branch that succeeded, or -1 if none was needed.</li>
  <li><strong>Level 2 on the level 1 rules</strong> (skip punctuation, ignore case). Same structure, with the skipping loop inside each scan.</li>
  <li><strong>Longest palindromic substring</strong> (LeetCode 5): expand around each of the 2n - 1 centres, O(n<sup>2</sup>) time and O(1) space.</li>
  <li><strong>Count palindromic substrings</strong> (LeetCode 647): the same centre expansion, counting instead of keeping the longest.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./meta-valid-palindrome.tests.json').then((module) => module.default as TestCase[]),
}
