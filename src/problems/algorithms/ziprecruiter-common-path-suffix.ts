import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './ziprecruiter-common-path-suffix.leetcode.json'
import referenceJavaScript from './ziprecruiter-common-path-suffix.reference.js?raw'
import referencePython from './ziprecruiter-common-path-suffix.reference.py?raw'
import starterJavaScript from './ziprecruiter-common-path-suffix.starter.js?raw'
import starterPython from './ziprecruiter-common-path-suffix.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>A CodeSignal style assessment question in two steps that are each a
LeetCode classic: resolve file paths that contain <code>..</code> (LeetCode
71, Simplify Path), then find the longest suffix the resolved paths share,
one whole directory or file name at a time. Write it as one method of
<code>class Solution</code> in Python, or one function in JavaScript.</p>
`

const source = `
<p>A candidate posted two screenshots of a
<a href="https://leetcode.com/discuss/post/3103006/ziprecruiter-oa-by-makiyuki-0ywe/" target="_blank" rel="noreferrer">ZipRecruiter OA question</a>
on LeetCode Discuss on 26 January 2023. The role is not given. The question
gave a list of absolute paths, some using <code>..</code> for the parent
directory and all of them valid, and asked for the longest suffix path they
share once the special parts are gone, or an empty string when there is
none. The statement and samples here are written for this problem; the
screenshots cut off before the constraints, so the limits are this
problem's own. The original names <code>..</code> and leaves room for other
special parts; treating <code>.</code> as the current directory is this
problem's reading of that.</p>
<p>At the time ZipRecruiter's OA was a four question CodeSignal test. A
Glassdoor review from
<a href="https://www.glassdoor.com/Interview/ZipRecruiter-Interview-E531004-RVW91486808.htm" target="_blank" rel="noreferrer">September 2024</a>
names string and matrix questions, and one from
<a href="https://www.glassdoor.com/Interview/ZipRecruiter-Interview-E531004-RVW80677295.htm" target="_blank" rel="noreferrer">October 2023</a>
rates the four questions easy to medium. Reports from late 2025 on describe
a different OA (the multi-level industry format), so treat this as practice
for the string question of a general coding assessment.</p>
`

export const ziprecruiterCommonPathSuffix: Problem = {
  slug: 'ziprecruiter-common-path-suffix',
  title: 'Longest Common Path Suffix',
  difficulty: 'Medium',
  budgetMinutes: 30,
  companies: ['ziprecruiter'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Strings', 'Stack', 'Parsing'],
  oopFocus: [
    'Resolve each path with a stack before comparing anything',
    'Compare whole names, never characters',
    'Walk from the end with one index shared by every path',
  ],
  summary:
    'A ZipRecruiter OA question: resolve file paths that use .. and ., then return the longest run of trailing names they all share.',
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 30,
      title: 'Resolve, then compare from the end',
      goal: 'Simplify each path with a stack, then match names from the back',
      description: 'The longest suffix path shared by every path once .. is resolved.',
      statement: `
<p>You are given an array of strings <code>paths</code>. Each one is a path
to a file or a directory and starts with <code>/</code>. Its parts are
separated by <code>/</code>, and a part is one of:</p>
<ul>
  <li><code>..</code>, the parent directory: <code>"/a/b/../c"</code> is the same as <code>"/a/c"</code>;</li>
  <li><code>.</code>, the current directory, which changes nothing: <code>"/a/./c"</code> is <code>"/a/c"</code>;</li>
  <li>anything else, which is a name. <code>"leaf.txt"</code>, <code>"v1.2"</code> and even <code>"..."</code> are names.</li>
</ul>
<p>A path may end with a <code>/</code>, which changes nothing. Every path is
valid: <code>..</code> never climbs above the root.</p>
<p>Resolve every path to its plain list of names. The answer is the longest
list of names that every resolved path ends with, written as a path:
<code>"/"</code> followed by the names joined with <code>"/"</code>. If the
paths do not all end with the same name, or if any of them resolves to the
root itself, return <code>""</code>.</p>
<ul>
  <li>Names are compared whole and exactly. <code>"/x/myleaf.txt"</code> and <code>"/y/leaf.txt"</code> share no suffix, even though one string ends with the other.</li>
  <li>With one path, the answer is that path resolved.</li>
</ul>
<p>Write <code>commonSuffixPath(paths)</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= paths.length &lt;= 1000</code></li>
  <li><code>1 &lt;= paths[i].length &lt;= 3000</code></li>
  <li>Names are made of ASCII letters, digits, <code>.</code>, <code>_</code> and <code>-</code>. No path contains two slashes in a row.</li>
</ul>
`,
    },
  ],
  hints: [
    'Do not compare the raw strings. "/srv/app/../web/logo.png" and "/opt/web/logo.png" share "/web/logo.png" only after the first one is resolved.',
    'Split each path on "/". Skip empty parts and ".". On "..", pop the last name. Otherwise push the part. What is left is the resolved path as a list of names.',
    'Now compare the lists from the back. Index k = 0 is every list\'s last name, k = 1 the one before it, and so on. Stop at the first k where some list disagrees with the first one, or where the shortest list runs out.',
    'The common part is the last k names of any of the lists. Build "/" + "/".join(...) from them, or return "" when k is 0.',
    'A path that resolves to the root is an empty list. The shortest length is then 0, the loop never runs, and the answer is "".',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Suffix of what, characters or names?</strong> Names. <code>"/x/myleaf.txt"</code> and <code>"/y/leaf.txt"</code> have no common suffix path. A character based answer would say <code>"leaf.txt"</code>, which is not a path either of them ends in.</li>
  <li><strong>Which special parts exist?</strong> The original lists <code>..</code> and "etc."; here <code>.</code> is the other one. Ask about <code>~</code> or <code>*</code> masks if they come up.</li>
  <li><strong>Can <code>..</code> leave the root?</strong> Not here; the input is valid. In LeetCode 71 it stays at the root, which you can get with "pop only if not empty".</li>
  <li><strong>What does an empty answer look like?</strong> <code>""</code>, not <code>"/"</code>.</li>
</ul>

<h3>Step 1: resolve with a stack</h3>
<pre><code>def resolve(path):
    names = []
    for part in path.split("/"):
        if part in ("", "."):
            continue
        if part == "..":
            names.pop()
        else:
            names.append(part)
    return names</code></pre>
<p>The leading <code>/</code> and a trailing one both produce an empty part,
which is skipped. <code>"..."</code> is not <code>".."</code>, so it is pushed
like any other name. O(length of the path).</p>

<h3>Step 2: match from the end</h3>
<pre><code>resolved = [resolve(p) for p in paths]
shortest = min(len(r) for r in resolved)
k = 0
while k &lt; shortest and all(r[-1 - k] == resolved[0][-1 - k] for r in resolved):
    k += 1
return "/" + "/".join(resolved[0][len(resolved[0]) - k:]) if k else ""</code></pre>
<p>This is longest common prefix (LeetCode 14) read backwards, on lists of
names instead of characters. Be careful with <code>resolved[0][-k:]</code>
in Python: when <code>k</code> is 0 it is the whole list, not an empty one,
which is why the slice above starts at <code>len - k</code>.</p>

<h3>Complexity</h3>
<p>O(total length of all paths) to resolve them, plus O(n &times; k) to
compare, which is bounded by the same total. O(total length) space for the
resolved lists.</p>

<h3>Common traps</h3>
<ul>
  <li>Comparing characters from the end of the raw strings, which both skips the resolving and matches partial names.</li>
  <li>Comparing only the first two paths, or each path only with the next one, and then reporting the suffix of the first pair.</li>
  <li><code>[-0:]</code> in Python, which returns everything and turns "nothing in common" into the whole first path.</li>
  <li>Returning <code>"/"</code> when nothing matches.</li>
  <li>Treating <code>"..."</code> as a parent directory because it starts with two dots.</li>
</ul>

<h3>Follow-ups the interviewer will reach for</h3>
<ul>
  <li><strong>Longest common prefix directory instead.</strong> The same loop from the front: the deepest directory every path is inside.</li>
  <li><strong>Symbolic links.</strong> Resolving needs the file system now, not just the string, and a link can point anywhere. Mention that real path resolution (<code>realpath</code>) does this and pure string resolution cannot.</li>
  <li><strong>Group paths by their file name.</strong> A hash map from the last resolved name to the paths, then run this per group.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./ziprecruiter-common-path-suffix.tests.json').then((module) => module.default as TestCase[]),
}
