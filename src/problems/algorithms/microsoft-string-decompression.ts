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
<code>Ethernet2</code> and <code>Ethernet3</code>. Write the tool that turns
such a pattern back into the full list of names. Implement one method on
<code>class Solution</code> in Python, or one function in JavaScript.</p>
`

const source = `
<p>Reported from a Microsoft Azure SWE intern final in November 2026, under
the title "String decompression". A candidate shared the prompt in a Discord
study group after being rejected, saying they had given the optimal
solution. No public post of it turned up on 5 November 2026: not on Reddit,
LeetCode Discuss or Glassdoor, and not among the 559 Microsoft questions on
PracHub. A 1point3acres thread titled "Microsoft Software Engineer Tech
Phone Screen: String Decompression Challenge" (full time) may be the same
question, but its body is behind a paid membership.</p>
<p>The prompt listed four delimiters (<code>{}</code> for groups,
<code>-</code> for a range of numbers or letters, <code>,</code> between
values, <code>;</code> between groups), asked for a parser that builds a
structure before expanding, and said to start with numeric ranges. Its
examples covered one range, a comma list, text after the group, and two
groups (<code>Ethernet{1-2}/{1-4}</code>, eight names). Its third example,
<code>Ethernet{1,2,3};etp1,etpb</code>, printed only
<code>Ethernet1, Ethernet2, Ethernet3;</code>, which fits no single reading.
This version codes the numeric part. Letters, the <code>;</code> separator
and a pattern too large to list are follow-ups in the editorial. The syntax
matches interface range commands on network switches, which Azure
networking teams work with.</p>
`

export const microsoftStringDecompression: Problem = {
  slug: 'microsoft-string-decompression',
  title: 'String Decompression: Interface Ranges',
  difficulty: 'Medium',
  budgetMinutes: 30,
  companies: ['microsoft'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Strings', 'Parsing'],
  oopFocus: [
    'Parse the pattern into a structure first, then expand the structure',
    'Treat literal text as a group with one value so one loop builds every combination',
    'Ask about the unclear parts of the prompt before coding',
  ],
  summary:
    'Expand interface patterns like Ethernet{1-2}/{1-4} into every name, numeric ranges and lists in any number of groups, then talk through letters, ; separators and huge ranges.',
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 30,
      title: 'Expand the pattern',
      goal: 'Turn Gi{1-2}/{1-3} into six names',
      description: 'The reported intern final question.',
      statement: `
<p>A <strong>pattern</strong> is literal text with any number of
<strong>groups</strong> in curly braces, including none. A group holds
entries separated by commas. Each entry is either:</p>
<ul>
  <li>a single number, such as <code>7</code>, or</li>
  <li>a <strong>range</strong> <code>lo-hi</code>, such as <code>2-5</code>, which stands for every whole number from <code>lo</code> to <code>hi</code>, both included.</li>
</ul>
<p>Implement <code>expand(s)</code>. Return every name the pattern stands
for: choose one value from each group and put it in the group's place.</p>
<ul>
  <li>Order the names like an odometer: the first group changes slowest and the last group fastest.</li>
  <li>Within a group, values come in the order they are written, each range counted up from <code>lo</code>. A value written twice appears twice.</li>
  <li>Text outside the groups is copied as it is, including any digits, <code>-</code> or <code>/</code> in it.</li>
  <li>A pattern with no group stands for itself alone.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= s.length &lt;= 100</code></li>
  <li>Braces are balanced and never nested. Every group holds at least one entry, and no entry is empty.</li>
  <li>Text outside the groups is made of letters, digits and the symbols <code>- / . _</code>.</li>
  <li>Entries are separated by single commas, with no spaces. Numbers are between 0 and 10<sup>5</sup> with no leading zeros, and every range has <code>lo &lt;= hi</code>.</li>
  <li>The answer holds at most 10<sup>4</sup> names.</li>
</ul>
<p><strong>Follow-up:</strong> be ready to talk through letter ranges such
as <code>{a-c}</code>, several patterns separated by <code>;</code> and by
commas outside the braces, and a pattern like
<code>port{1-1000000000}</code> that is too large to list.</p>
`,
    },
  ],
  hints: [
    'Before coding, ask about the parts the prompt leaves open: the order with two groups, duplicates, and what ; does. Then say the structure you will parse into.',
    'Walk the pattern with an index. At "{", find the matching "}" and split what is between on commas. Anywhere else, read literal text up to the next "{".',
    'An entry with "-" in it is a range. Split it once, turn both ends into integers, and include hi: range(lo, hi + 1) in Python.',
    'Treat a run of literal text as a group with exactly one value. Then the pattern is just a list of groups, and there is only one thing to expand.',
    'Build the product from [""]: for each group, extend every name built so far by every value of the group. Loop over the built names on the outside so the first group changes slowest.',
  ],
  editorial: `
<h3>What this round grades</h3>
<p>The prompt is short and partly broken, and its first requirement is a
parser that builds a structure. A one-pass string hack that prints the
right names can be optimal and still miss what the interviewer listens for:</p>
<ul>
  <li>Questions about the unclear example before any code.</li>
  <li>A parse step that produces data (a list of groups) and a separate step that expands it.</li>
  <li>Code that takes letters or a new separator without a rewrite.</li>
  <li>Tests you list yourself, edge cases included, and the output size stated out loud.</li>
</ul>

<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>What does the <code>;</code> example mean?</strong> It printed only the first part. Ask whether <code>;</code> separates independent patterns and how the output keeps them apart.</li>
  <li><strong>Which order with two groups?</strong> The prompt's example puts every <code>Ethernet1/</code> name before every <code>Ethernet2/</code> name, so the first group changes slowest.</li>
  <li><strong>Duplicates, descending ranges, leading zeros?</strong> Here duplicates stay, ranges always go up, and numbers have no leading zeros. Each is a fair question.</li>
  <li><strong>Should the output be a list or one formatted string?</strong> The prompt printed <code>Ethernet1, Ethernet2, Ethernet3</code>. Return a list and join it at the edge.</li>
</ul>

<h3>Parse, then expand</h3>
<pre><code>def parse_entry(entry):
    if "-" in entry:
        lo, hi = entry.split("-")
        return [str(v) for v in range(int(lo), int(hi) + 1)]
    return [entry]

def parse(pattern):
    groups, i = [], 0
    while i &lt; len(pattern):
        if pattern[i] == "{":
            close = pattern.index("}", i)
            values = []
            for entry in pattern[i + 1:close].split(","):
                values.extend(parse_entry(entry))
            groups.append(values)
            i = close + 1
        else:
            end = i
            while end &lt; len(pattern) and pattern[end] != "{":
                end += 1
            groups.append([pattern[i:end]])
            i = end
    return groups

def expand(self, s):
    results = [""]
    for values in parse(s):
        results = [prefix + v for prefix in results for v in values]
    return results</code></pre>
<p>Literal text becomes a group with one value, so the expander never asks
whether a piece is text or a group. Putting the built names in the outer
loop is what makes the first group change slowest. Swap the two loops and
the order flips. A recursive version (expand the first group, recurse on
the rest) is just as good and some interviewers expect it.</p>

<h3>Complexity</h3>
<ul>
  <li>Parsing: O(length of s plus the number of values).</li>
  <li>Expanding: O(total length of the answer). Nothing faster exists, because every name has to be written. With <code>g</code> groups of <code>v</code> values each there are <code>v<sup>g</sup></code> names, so say that number out loud.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Treating every <code>-</code> in the pattern as a range, so <code>a-{1-2}-b</code> breaks. Only entries inside braces hold ranges.</li>
  <li><code>range(lo, hi)</code> without the <code>+ 1</code>, which drops the last value.</li>
  <li>Comparing range ends as strings, so <code>9-11</code> looks empty. Turn them into integers first.</li>
  <li>Handling only one group, or only text before the group. The prompt's own examples have text after the group and two groups.</li>
  <li>The loops of the product the wrong way round, so the last group changes slowest.</li>
</ul>

<h3>Follow-ups the interviewer will reach for</h3>
<ul>
  <li><strong>Letter ranges.</strong> <code>{a-c}</code>. If <code>lo</code> is not all digits, step with <code>ord</code> and <code>chr</code> (<code>charCodeAt</code> and <code>String.fromCharCode</code>). Only <code>parse_entry</code> changes, which is the payoff of parsing first.</li>
  <li><strong>The <code>;</code> and a comma outside braces.</strong> <code>Port{1-2};lo0,lo{5-6}</code>. Split on <code>;</code> into parts, then split each part on commas only where a brace depth counter is zero, trim, and expand each piece. <code>s.split(",")</code> would cut <code>eth{1,3}</code> in half.</li>
  <li><strong>Too large to list.</strong> <code>port{1-1000000000}</code>. Store each range as a start and a size instead of its values. Return a generator (<code>yield</code>) so a caller can stream names, or count with a product of group sizes. The k-th name needs no list at all: read <code>k</code> as a mixed radix number with the last group as the lowest digit, <code>k % size</code> picks its value, <code>k // size</code> moves one group left.</li>
  <li><strong>Zero padding.</strong> <code>{01-10}</code> should probably give <code>01</code> to <code>10</code>. Keep the width of <code>lo</code> and pad with <code>zfill</code> or <code>padStart</code>.</li>
  <li><strong>Descending ranges.</strong> <code>{5-1}</code>: count down, or reject it. Ask.</li>
  <li><strong>Nested braces.</strong> <code>{eth{1-2},lo}</code> is LeetCode 1096, Brace Expansion II. Parse recursively: a group's entries become patterns themselves.</li>
  <li><strong>Bad input.</strong> An unclosed brace, an empty entry, or a range like <code>a-5</code>. Report the index of the first error instead of crashing.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./microsoft-string-decompression.tests.json').then((module) => module.default as TestCase[]),
}
