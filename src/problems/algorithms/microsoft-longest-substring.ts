import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './microsoft-longest-substring.leetcode.json'
import referenceJavaScript from './microsoft-longest-substring.reference.js?raw'
import referencePython from './microsoft-longest-substring.reference.py?raw'
import starterJavaScript from './microsoft-longest-substring.starter.js?raw'
import starterPython from './microsoft-longest-substring.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>You are given a string <code>s</code>. Each level asks for the longest or
shortest substring of <code>s</code> that follows a different rule.</p>
<p>A <strong>substring</strong> is a contiguous part of <code>s</code>.</p>
<p>Implement the following methods in the provided <code>Solution</code>
class (top-level functions in JavaScript). Each level adds one method.</p>
`

const source = `
<p>A Microsoft SWE intern candidate in Redmond listed LeetCode 3, Longest
Substring Without Repeating Characters, among the questions in their final
round on
<a href="https://www.glassdoor.com/Interview/Microsoft-Interview-E1651-RVW100558509.htm" target="_blank" rel="noreferrer">Glassdoor</a>
(October 2025). A Hyderabad report from 2025 names the same question
(<a href="https://www.glassdoor.com/Interview/Microsoft-Interview-E1651-RVW106009986.htm" target="_blank" rel="noreferrer">Glassdoor</a>).
Another US intern review from October 2025 describes "a medium two-pointer
string problem" without naming it.</p>
<p>Levels 2 and 3 are not from a report. They are LeetCode 340 and LeetCode
76, the standard ways to stretch the same window, picked because the intern
loop has 45 minute rounds that often fit one question and a follow-up.</p>
<p>DoorDash asks this pattern of interns. A Software Engineer Intern in New
York who accepted an offer wrote on
<a href="https://www.glassdoor.com/Interview/DoorDash-Interview-E813073-RVW105222508.htm" target="_blank" rel="noreferrer">Glassdoor</a>
in August 2026 that the 1 hour LeetCode round, easy to medium, was a
sliding window question. The post does not name the problem, so treat these
three levels as practice for the pattern, not as the exact question.</p>
<p>Tesla asks it too. A senior Software Engineer in Fremont wrote on
<a href="https://leetcode.com/discuss/post/5085847/tesla-senior-swe-on-site-expierence-by-a-skhs/" target="_blank" rel="noreferrer">LeetCode Discuss</a>
(April 2024) that the phone screen was Longest Substring Without Repeating
Characters and that Top K Frequent Elements came up in both onsite coding
rounds. It is a senior loop, not an intern one.</p>
<p>For Adobe, LeetCode 3 is third on the all time Adobe list in the
<a href="https://github.com/liquidslr/leetcode-company-wise-problems/tree/main/Adobe" target="_blank" rel="noreferrer">liquidslr scrape of LeetCode's company tags</a>
(updated 20 October 2026). A US Adobe intern on
<a href="https://www.jointaro.com/interviews/companies/adobe/experiences/swe-intern-united-states-october-1-2025-accepted-offer-positive-a7ad23db/" target="_blank" rel="noreferrer">Taro</a>
(1 October 2025) got a LeetCode medium substring problem in the technical
round but did not name it.</p>
<p>ServiceNow asks it too. A Hyderabad Software Engineer candidate listed
Longest Substring Without Repeating Characters next to Coin Change on
<a href="https://www.glassdoor.com/Interview/ServiceNow-Interview-E403326-RVW94165790.htm" target="_blank" rel="noreferrer">Glassdoor</a>
(interviewed November 2024, offer). A San Diego intern candidate the same
month got one sliding window medium in a 30 minute round, as they wrote on
<a href="https://leetcode.com/discuss/post/8554414/" target="_blank" rel="noreferrer">LeetCode Discuss</a>,
without naming it. LeetCode 3 tops the
<a href="https://raw.githubusercontent.com/snehasishroy/leetcode-companywise-interview-questions/master/servicenow/all.csv" target="_blank" rel="noreferrer">ServiceNow LeetCode list</a>.</p>
<p>Meta asks this family too. LeetCode 3 ranks ninth on LeetCode's three
month Meta list (as mirrored in the
<a href="https://github.com/liquidslr/leetcode-company-wise-problems/tree/main/Meta" target="_blank" rel="noreferrer">liquidslr lists</a>,
October 2026), and the
<a href="https://www.1point3acres.com/interview/problems/company/meta" target="_blank" rel="noreferrer">1point3acres Meta question bank</a>
has one phone screen report of Minimum Window Substring, level 3 here, from
April 2026.</p>
<p>Morgan Stanley: LeetCode 3 is on Morgan Stanley's three month list in the
<a href="https://github.com/liquidslr/leetcode-company-wise-problems" target="_blank" rel="noreferrer">liquidslr scrape of LeetCode's company tags</a> (October 2026) and eleventh all time. Two India reports from 2025 and
2026 mention an unnamed sliding window question in the first technical
round.</p>
`

export const microsoftLongestSubstring: Problem = {
  slug: 'microsoft-longest-substring',
  title: 'Longest Substring, Then the Window Follow-ups',
  difficulty: 'Medium',
  budgetMinutes: 40,
  companies: ['microsoft', 'doordash', 'tesla', 'adobe', 'servicenow', 'meta', 'morganstanley'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Strings', 'Sliding window', 'Hash map'],
  oopFocus: [
    'Move the left end forward only, so every character enters and leaves once',
    'Keep exactly the state the window rule needs: last index, counts, or what is still owed',
    'Say the invariant out loud before you code the loop',
  ],
  summary:
    'The longest substring with no repeated character, then with at most k distinct characters, then the shortest window that contains every character of another string.',
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 10,
      title: 'No repeats',
      goal: 'One pass, with the last index of each character',
      description: 'LeetCode 3: the longest substring with no repeated character.',
      statement: `
<p>Implement <code>lengthOfLongestSubstring(s)</code>. Return the length of
the longest substring of <code>s</code> in which every character is
different.</p>
<ul>
  <li>Characters compare exactly: <code>'a'</code> and <code>'A'</code> are different.</li>
  <li>A space is a character like any other.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>s</code> is empty or up to 5 * 10<sup>4</sup> characters long.</li>
  <li><code>s</code> holds characters from the Basic Multilingual Plane: English letters, digits, symbols, spaces, and in one hidden case CJK characters.</li>
</ul>
<p><strong>Follow-up:</strong> with printable ASCII only, no answer is longer
than 95. One hidden case cycles through 5,000 different characters. Can you
solve it in O(n)?</p>
`,
    },
    {
      level: 2,
      minutes: 10,
      title: 'At most k distinct',
      goal: 'A window that shrinks until a character leaves completely',
      description: 'LeetCode 340, the same window with a count rule.',
      statement: `
<p>Implement <code>lengthOfLongestSubstringKDistinct(s, k)</code>. Return the
length of the longest substring of <code>s</code> that contains at most
<code>k</code> different characters. Each character may appear any number of
times.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>s</code> is empty or up to 5 * 10<sup>4</sup> English letters long, case sensitive.</li>
  <li><code>k</code> is between 0 and 50.</li>
</ul>
<p><strong>Follow-up:</strong> a hidden case has 50,000 letters and
<code>k = 26</code>, so the answer is the whole string. Can you solve it in
better than O(n<sup>2</sup>)?</p>
`,
    },
    {
      level: 3,
      minutes: 20,
      title: 'Minimum window',
      goal: 'Grow until the window covers t, then shrink while it still does',
      description: 'LeetCode 76: the shortest substring that covers t.',
      statement: `
<p>You are also given a string <code>t</code>. A substring of <code>s</code>
<strong>covers</strong> <code>t</code> if it contains every character of
<code>t</code>, including repeats: if <code>t</code> has two
<code>'a'</code>, the substring needs at least two.</p>
<p>Implement <code>minWindow(s, t)</code>. Return the shortest substring of
<code>s</code> that covers <code>t</code>.</p>
<ul>
  <li>If no substring covers <code>t</code>, return the empty string <code>""</code>.</li>
  <li>If several shortest substrings cover <code>t</code>, return the one that starts first.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>s</code> and <code>t</code> are each 1 to 5 * 10<sup>4</sup> English letters long, case sensitive.</li>
</ul>
<p><strong>Follow-up:</strong> can you solve it in O(m + n), where m and n
are the lengths of <code>s</code> and <code>t</code>?</p>
`,
    },
  ],
  hints: [
    'Level 1: keep a window [left, right] with no repeats. Move right one step at a time. When s[right] is already inside the window, the window has to start after its earlier copy.',
    'Store the last index of each character. On a repeat, set left to max(left, last + 1): an earlier copy that is already behind left must not pull the window back. "abba" is the case that catches it.',
    'Level 2: a map from character to how many times it sits in the window. When the map has more than k keys, move left forward and decrement, and delete a key when its count hits 0. Only then is the window valid again.',
    'Level 3: count what t needs, and keep one number for the total still missing. Moving right pays a debt only when that character was still owed.',
    'Once nothing is missing, move left while the character there is a spare (its count of what is owed is below 0). The window is now as short as it can be for this right end. Record it, then give up the left character and keep going.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Substring or subsequence?</strong> Substring, contiguous. On <code>"abcbde"</code> a subsequence answer would be 5.</li>
  <li><strong>What is the character set?</strong> It decides whether a 26 or 128 slot array works, or a hash map is needed. Here the hidden cases go past ASCII, so a map.</li>
  <li><strong>Case sensitive? Spaces?</strong> Yes, and spaces count. Ask anyway: it is a cheap question and shows you thought about the input.</li>
  <li><strong>Empty input, k = 0, t longer than s?</strong> 0, 0 and <code>""</code>. Settle these before you start so the loop does not need special cases.</li>
</ul>

<h3>Level 1: the window and the last index</h3>
<pre><code>def lengthOfLongestSubstring(self, s):
    last_seen = {}
    left = best = 0
    for right, ch in enumerate(s):
        if last_seen.get(ch, -1) &gt;= left:
            left = last_seen[ch] + 1
        last_seen[ch] = right
        best = max(best, right - left + 1)
    return best</code></pre>
<p>The invariant is that <code>s[left:right + 1]</code> has no repeats. A new
character breaks it only if its last copy is inside the window, at an index of
at least <code>left</code>. Then the window must start right after that copy.
The check <code>&gt;= left</code> is the whole trick: on <code>"abba"</code>,
the last <code>a</code> sees the first one at index 0, but <code>left</code>
is already 2, so nothing moves and the answer stays 2.</p>
<p>The version with a set works too: on a repeat, remove
<code>s[left]</code> and step <code>left</code> forward until the repeat is
gone. It is still O(n), because <code>left</code> only moves forward, and it
is easier to get right under pressure. Say which one you are writing.</p>

<h3>Level 2: counts, and shrink until a key disappears</h3>
<pre><code>def lengthOfLongestSubstringKDistinct(self, s, k):
    counts = Counter()
    left = best = 0
    for right, ch in enumerate(s):
        counts[ch] += 1
        while len(counts) &gt; k:
            counts[s[left]] -= 1
            if counts[s[left]] == 0:
                del counts[s[left]]
            left += 1
        best = max(best, right - left + 1)
    return best</code></pre>
<p>A character can sit in the window many times, so a set is not enough: the
window only loses a character when its count reaches 0. Delete the key at
that moment, or <code>len(counts)</code> keeps counting characters that are
gone.</p>

<h3>Level 3: what the window still owes</h3>
<pre><code>def minWindow(self, s, t):
    need = Counter(t)
    missing = len(t)
    left = 0
    best_start, best_len = 0, 0
    for right, ch in enumerate(s):
        if need[ch] &gt; 0:
            missing -= 1
        need[ch] -= 1
        if missing:
            continue
        while need[s[left]] &lt; 0:
            need[s[left]] += 1
            left += 1
        if best_len == 0 or right - left + 1 &lt; best_len:
            best_start, best_len = left, right - left + 1
        need[s[left]] += 1
        missing += 1
        left += 1
    return s[best_start:best_start + best_len]</code></pre>
<ul>
  <li><code>need[c]</code> is how many more <code>c</code> the window owes. It goes negative when the window holds spares, including characters <code>t</code> never needed.</li>
  <li><code>missing</code> is the sum of the positive debts. Keeping it as one number means "does the window cover t" is O(1), instead of comparing two maps every step.</li>
  <li>After the shrink, the left character is one <code>t</code> needs and the window holds no spare of it. Giving it up makes the window miss exactly one character, and the search moves on.</li>
  <li>Updating the best only on a strictly shorter window keeps the first one on a tie.</li>
</ul>

<h3>Complexity</h3>
<p>Every level is O(n) time, plus O(m) to count <code>t</code> at level 3:
<code>right</code> visits each index once and <code>left</code> never moves
back, so the inner loops add at most n steps in total. Space is O(size of the
character set) for the map.</p>

<h3>Common traps</h3>
<ul>
  <li>Level 1: <code>left = last_seen[ch] + 1</code> without the check against <code>left</code>. It moves the window backwards on <code>"abba"</code> and returns 3.</li>
  <li>Level 1: restarting the window at the repeated character instead of after its first copy, which loses <code>"vdf"</code> in <code>"dvdf"</code>.</li>
  <li>Level 2: removing a character from a set when it leaves once, though another copy is still inside.</li>
  <li>Level 2: forgetting <code>del</code>, so <code>len(counts)</code> never shrinks.</li>
  <li>Level 3: checking coverage by comparing whole maps on every step. It is correct and O(52 n), fine here, but say so; with a large alphabet it is the slow part.</li>
  <li>Level 3: treating <code>t</code> as a set and losing the repeats in <code>"aaa"</code>.</li>
</ul>

<h3>Follow-ups the interviewer will reach for</h3>
<ul>
  <li><strong>Return the substring, not the length.</strong> Remember <code>left</code> whenever <code>best</code> improves.</li>
  <li><strong>A stream that does not fit in memory.</strong> The window only needs the characters inside it and the map, so level 1 and 2 run on a stream with memory bounded by the answer and the alphabet. For a storage team, this is the same shape as scanning a log too big to load.</li>
  <li><strong>Exactly k distinct.</strong> At most k minus at most k - 1, if the question counts substrings. For the longest, it is level 2 with a check that the window has exactly k keys before recording.</li>
  <li><strong>Longest repeating character replacement</strong> (LeetCode 424). The same window: it stays valid while its length minus its most common count is at most k.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./microsoft-longest-substring.tests.json').then((module) => module.default as TestCase[]),
}
