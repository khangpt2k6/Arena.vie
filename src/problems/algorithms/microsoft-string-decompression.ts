import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './microsoft-string-decompression.leetcode.json'
import referenceJavaScript from './microsoft-string-decompression.reference.js?raw'
import referencePython from './microsoft-string-decompression.reference.py?raw'
import starterJavaScript from './microsoft-string-decompression.starter.js?raw'
import starterPython from './microsoft-string-decompression.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>Network configs often name many interfaces at once in a compact form:
<code>Ethernet{1-3}</code> stands for <code>Ethernet1</code>,
<code>Ethernet2</code> and <code>Ethernet3</code>. You are writing the tool
that turns such a pattern back into the full list of names.</p>
<p>Implement the methods in the provided <code>Solution</code> class
(top-level functions in JavaScript). Levels 1 and 2 share one method,
<code>expand</code>; level 2 widens what a pattern may contain.</p>
`

const source = `
<p>Reported from a Microsoft Azure SWE intern final in November 2026, under
the title "String decompression". A candidate shared the prompt in a Discord
study group after being rejected, saying they had given the optimal
solution. No public post of it on Reddit, LeetCode Discuss or Glassdoor
turned up on 5 November 2026.</p>
<p>The prompt listed four delimiters (<code>{}</code> for groups,
<code>-</code> for a range of numbers or letters, <code>,</code> between
values, <code>;</code> between groups), asked for a parser that builds a
structure before expanding, and said to start with numeric ranges. Its
examples covered one range, a comma list, text after the group, and two
groups (<code>Ethernet{1-2}/{1-4}</code>, eight names). Its third example,
<code>Ethernet{1,2,3};etp1,etpb</code>, printed only
<code>Ethernet1, Ethernet2, Ethernet3;</code>, which fits no single reading.
Level 3 fixes one reading of the separators, and asking about that example
is part of the round.</p>
<p>The split into levels is this site's: level 1 is "start with numeric
ranges", level 2 adds letters and several groups, level 3 the separators.
Level 4, the k-th name of a pattern too large to list, is a follow-up added
here and not from the report. The syntax matches interface range commands
on network switches, which Azure networking teams work with.</p>
`

export const microsoftStringDecompression: Problem = {
  slug: 'microsoft-string-decompression',
  title: 'String Decompression: Interface Ranges',
  difficulty: 'Medium',
  budgetMinutes: 35,
  companies: ['microsoft'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Strings', 'Parsing', 'Math'],
  oopFocus: [
    'Parse the pattern into a structure first, then expand the structure',
    'Treat literal text as a group with one value so one loop builds every combination',
    'Split on commas only outside the braces',
    'Count before you build when the answer can be huge',
  ],
  summary:
    'Expand interface patterns like Ethernet{1-2}/{1-4}: one numeric group, then many groups with letter ranges, then ; and , separators, then the k-th name of a pattern too big to list.',
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 10,
      title: 'One numeric group',
      goal: 'Turn Port{1-3} into Port1, Port2, Port3',
      description: 'The prompt said to start with numeric ranges.',
      statement: `
<p>A <strong>pattern</strong> is literal text with exactly one
<strong>group</strong> in curly braces somewhere in it. The group holds
entries separated by commas. Each entry is either:</p>
<ul>
  <li>a single number, such as <code>7</code>, or</li>
  <li>a <strong>range</strong> <code>lo-hi</code>, such as <code>2-5</code>, which stands for every whole number from <code>lo</code> to <code>hi</code>, both included.</li>
</ul>
<p>Implement <code>expand(s)</code>. Return every name the pattern stands
for: the text before the group, then one value, then the text after the
group. List the names in the order the values are written, with each range
counted up from <code>lo</code>.</p>
<ul>
  <li>Text outside the group is copied as it is, including any digits, <code>-</code> or <code>/</code> in it.</li>
  <li>A value written twice appears twice in the answer.</li>
  <li>Numbers have no leading zeros. Write each value in plain decimal.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>3 &lt;= s.length &lt;= 100</code></li>
  <li><code>s</code> holds exactly one <code>{</code> and one <code>}</code> after it, with at least one entry between them.</li>
  <li>Text outside the group is made of letters, digits and the symbols <code>- / . _</code>.</li>
  <li>Entries are separated by single commas, with no spaces. Every number is between 0 and 10<sup>5</sup>, and every range has <code>lo &lt;= hi</code>.</li>
  <li>The answer holds at most 10<sup>4</sup> names.</li>
</ul>
<p><strong>Follow-up:</strong> the prompt asked for a parser that turns the
string into a structure before expanding it. What structure would you
parse into, so the next rule you are given is easy to add?</p>
`,
    },
    {
      level: 2,
      minutes: 15,
      title: 'Many groups, letters too',
      goal: 'Turn Gi{1-2}/{1-3} into six names',
      description: 'Several groups give every combination, and entries can be letters or words.',
      statement: `
<p>A pattern may now hold any number of groups, including none, anywhere
in its text. Groups never nest.</p>
<p><code>expand(s)</code> now returns every combination: choose one value
from each group and put each in its group's place. Order the names like an
odometer: the first group changes slowest and the last group fastest.
Within a group, values keep the order from level 1.</p>
<p>Entries can now be letters and words as well:</p>
<ul>
  <li>A letter range <code>a-e</code> stands for every letter from <code>a</code> to <code>e</code>. Both ends are single letters of the same case, and the first is not after the second.</li>
  <li>A single entry can be any word of letters and digits, such as <code>mgmt</code> or <code>0a</code>. It is copied as written.</li>
  <li>One group can mix every kind of entry: <code>{1-2,a-b,lo}</code> stands for <code>1</code>, <code>2</code>, <code>a</code>, <code>b</code>, <code>lo</code>.</li>
  <li>A pattern with no group stands for itself alone.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= s.length &lt;= 100</code></li>
  <li>Braces are balanced and never nested. Every group holds at least one entry, and no entry is empty.</li>
  <li>Number ranges have ends between 0 and 10<sup>5</sup> with no leading zeros, and <code>lo &lt;= hi</code>.</li>
  <li>The answer holds at most 10<sup>4</sup> names.</li>
</ul>
<p><strong>Follow-up:</strong> with <code>g</code> groups of
<code>v</code> values each, how many names are there? What does that mean
for the memory your answer needs?</p>
`,
    },
    {
      level: 3,
      minutes: 10,
      title: 'Separators',
      goal: 'Split on ; and on commas outside the braces',
      description: 'The prompt\'s ; and its comma between whole patterns.',
      statement: `
<p>The input can now hold several patterns. Two separators may appear
outside the braces:</p>
<ul>
  <li><code>;</code> splits the input into <strong>parts</strong>.</li>
  <li><code>,</code> outside any braces splits a part into patterns. A comma inside braces still separates the entries of a group, as before.</li>
</ul>
<p>Implement <code>expandAll(s)</code>. Return one list per part, in order.
A part's list holds the names of its first pattern, then those of its
second, and so on, each exactly as <code>expand</code> returns them.</p>
<ul>
  <li>Spaces may sit next to a separator. They are not part of any pattern.</li>
  <li>A part with no pattern in it, such as the empty part after a trailing <code>;</code>, is skipped and adds no list.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= s.length &lt;= 1000</code></li>
  <li><code>;</code> never appears inside braces. Spaces appear only next to a separator.</li>
  <li>In a part that is not blank, no pattern is empty, so there is no <code>,,</code> and no comma at either end.</li>
  <li>Each pattern follows the level 2 rules. All parts together hold at most 10<sup>4</sup> names.</li>
</ul>
`,
    },
    {
      level: 4,
      minutes: 10,
      stretch: true,
      title: 'The k-th name',
      goal: 'Answer without building the list',
      description: 'A follow-up: the pattern stands for far too many names to list.',
      statement: `
<p>Ranges in a real config can be long. <code>port{1-1000000000}</code>
stands for a billion names, far too many to build.</p>
<p>Implement <code>kthExpansion(s, k)</code>. <code>s</code> is one
pattern under the level 2 rules. Return the name at index <code>k</code>,
counting from 0, of the list <code>expand(s)</code> would return, without
building that list.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= s.length &lt;= 100</code></li>
  <li><code>s</code> follows the level 2 rules, except that numbers go up to 10<sup>9</sup>.</li>
  <li>The pattern stands for at most 10<sup>15</sup> names, and <code>0 &lt;= k</code> is less than that count.</li>
</ul>
<p><strong>Follow-up:</strong> can you do it in time linear in the length
of <code>s</code>, however long the ranges are?</p>
`,
    },
  ],
  hints: [
    'Level 1: find the braces with index("{") and index("}"). Everything before is the prefix, everything after is the suffix, and the inside splits on commas.',
    'An entry with "-" in it is a range. Split it once, turn both ends into integers, and include hi: range(lo, hi + 1) in Python.',
    'Level 2: parse the whole pattern into a list of groups, and treat a run of literal text as a group with exactly one value. Then there is only one kind of thing to expand.',
    'Build the product from [""]: for each group, extend every string built so far by every value of the group. Loop over the built strings on the outside so the first group changes slowest.',
    'Tell a letter range from a number range by checking whether lo is all digits. Letters step with ord and chr (charCodeAt and String.fromCharCode).',
    'Level 3: a comma means two things now. Split with a scan that tracks whether you are inside braces, trim each piece, skip empty ones, and reuse expand.',
    'Level 4: count each group without listing it, hi - lo + 1 per range. Then read k as a number in mixed radix with the last group as the lowest digit: k % size picks the value in the last group, and k // size moves one group left.',
    'Inside a group, walk the entries and subtract each one\'s size from the offset until the offset fits inside an entry.',
  ],
  editorial: `
<h3>What this round grades</h3>
<p>The prompt is short and partly broken, and its first requirement is a
parser that builds a structure. A one-pass string hack that prints the
right names can be optimal and still miss what the interviewer listens for:</p>
<ul>
  <li>Questions about the unclear example before any code.</li>
  <li>A parse step that produces data (groups of entries) and a separate step that expands it.</li>
  <li>Code that takes letters, a second group or a new separator without a rewrite.</li>
  <li>Tests you list yourself, edge cases included, and the output size stated out loud.</li>
</ul>

<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>What does the <code>;</code> example mean?</strong> It printed only the first part. Ask whether <code>;</code> separates independent patterns and whether the output keeps them apart. This version returns one list per part.</li>
  <li><strong>Is a comma inside braces the same as one outside?</strong> No. Inside, it separates values. Outside, it separates whole patterns.</li>
  <li><strong>Which order?</strong> The prompt's two-group example puts every <code>Ethernet1/...</code> before <code>Ethernet2/...</code>, so the first group changes slowest.</li>
  <li><strong>Duplicates, descending ranges, leading zeros?</strong> Here duplicates stay, ranges always go up, and numbers have no leading zeros. Each is a fair question in the real round.</li>
  <li><strong>What does a pattern with no braces return?</strong> Itself.</li>
</ul>

<h3>Parse once into groups</h3>
<pre><code>def parse_entry(entry):
    if "-" in entry:
        lo, hi = entry.split("-")
        if lo.isdigit():
            return ("num", int(lo), int(hi) - int(lo) + 1)
        return ("chr", ord(lo), ord(hi) - ord(lo) + 1)
    return ("word", entry, 1)

def value_at(entry, offset):
    kind, start, _ = entry
    if kind == "num":
        return str(start + offset)
    if kind == "chr":
        return chr(start + offset)
    return start

def parse(pattern):
    groups, i = [], 0
    while i &lt; len(pattern):
        if pattern[i] == "{":
            close = pattern.index("}", i)
            groups.append([parse_entry(e) for e in pattern[i + 1:close].split(",")])
            i = close + 1
        else:
            end = i
            while end &lt; len(pattern) and pattern[end] != "{":
                end += 1
            groups.append([("word", pattern[i:end], 1)])
            i = end
    return groups</code></pre>
<p>An entry is stored as a start and a size, not as its list of values.
That costs nothing at levels 1 to 3 and is exactly what level 4 needs.
Literal text becomes a group with one value, so the expander never has to
ask whether a piece is text or a group.</p>

<h3>Levels 1 and 2: the product of the groups</h3>
<pre><code>def expand(self, s):
    results = [""]
    for group in parse(s):
        values = [value_at(e, o) for e in group for o in range(e[2])]
        results = [prefix + v for prefix in results for v in values]
    return results</code></pre>
<p>Level 1 alone can be three lines (slice at the braces, loop the
entries), and that is fine for the first ten minutes. The parse above is
what makes level 2 a non-event: more groups and letter entries change
<code>parse_entry</code> and nothing else. Putting the built strings in the
outer loop is what makes the first group change slowest. Swap the two loops
and the order flips.</p>

<h3>Level 3: split outside the braces</h3>
<pre><code>def split_outside_braces(s, sep):
    pieces, depth, start = [], 0, 0
    for i, ch in enumerate(s):
        if ch == "{":
            depth += 1
        elif ch == "}":
            depth -= 1
        elif ch == sep and depth == 0:
            pieces.append(s[start:i])
            start = i + 1
    pieces.append(s[start:])
    return pieces

def expandAll(self, s):
    answer = []
    for part in s.split(";"):
        names = []
        for pattern in split_outside_braces(part, ","):
            if pattern.strip():
                names.extend(self.expand(pattern.strip()))
        if names:
            answer.append(names)
    return answer</code></pre>
<p><code>s.split(",")</code> would cut <code>eth{1,3}</code> in half. A
depth counter is the fix, and it keeps working if groups ever nest.</p>

<h3>Level 4: k as a mixed radix number</h3>
<pre><code>def kthExpansion(self, s, k):
    pieces = []
    for group in reversed(parse(s)):
        size = sum(e[2] for e in group)
        k, offset = divmod(k, size)
        for entry in group:
            if offset &lt; entry[2]:
                pieces.append(value_at(entry, offset))
                break
            offset -= entry[2]
    return "".join(reversed(pieces))</code></pre>
<p>The odometer order is a number system where group <code>i</code> is a
digit with base equal to its size. The last group is the lowest digit, so
<code>k % size</code> is its value index and <code>k // size</code> is what
remains for the groups to its left. JavaScript numbers are exact up to
2<sup>53</sup>, about 9 x 10<sup>15</sup>, which is why the count is capped
at 10<sup>15</sup>.</p>

<h3>Complexity</h3>
<ul>
  <li>Parsing: O(length of s), since each range is stored as two numbers.</li>
  <li>Levels 1 to 3: O(total length of the answer). Nothing faster exists, because every name has to be written.</li>
  <li>Level 4: O(length of s) time and space, whatever the size of the ranges.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Splitting a range on <code>"-"</code> anywhere in the pattern, so text like <code>a-{1-2}-b</code> breaks. Only entries inside braces hold ranges.</li>
  <li><code>range(lo, hi)</code> without the <code>+ 1</code>, which drops the last value.</li>
  <li>Splitting the input on every comma at level 3.</li>
  <li>Comparing range ends as strings, so <code>9-11</code> looks empty. Turn them into integers first.</li>
  <li>The loops of the product the wrong way round, so the last group changes slowest.</li>
  <li>Building a billion strings at level 4 just to index into them.</li>
</ul>

<h3>Follow-ups the interviewer will reach for</h3>
<ul>
  <li><strong>Zero padding.</strong> <code>{01-10}</code> should probably give <code>01</code> to <code>10</code>. Keep the width of <code>lo</code> and pad with <code>zfill</code> or <code>padStart</code>.</li>
  <li><strong>Descending ranges.</strong> <code>{5-1}</code>: count down, or reject it. Ask.</li>
  <li><strong>Nested braces.</strong> <code>{eth{1-2},lo}</code> is LeetCode 1096, Brace Expansion II. Parse recursively: a group's entries become patterns themselves.</li>
  <li><strong>Bad input.</strong> An unclosed brace, an empty entry or a mixed range like <code>a-5</code>. Report the index of the first error instead of crashing.</li>
  <li><strong>Lazy output.</strong> Return a generator (<code>yield</code>, or an iterator in JavaScript) so a caller can stream a huge expansion. Level 4 is the random access version of the same idea.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./microsoft-string-decompression.tests.json').then((module) => module.default as TestCase[]),
}
