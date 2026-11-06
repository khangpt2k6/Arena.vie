import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './microsoft-string-decompression.leetcode.json'
import referenceJavaScript from './microsoft-string-decompression.reference.js?raw'
import referencePython from './microsoft-string-decompression.reference.py?raw'
import starterJavaScript from './microsoft-string-decompression.starter.js?raw'
import starterPython from './microsoft-string-decompression.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const source = `
<p>Reported from a Microsoft Azure SWE intern final in November 2026. A
candidate shared the prompt in a Discord study group after being rejected,
saying they had given the optimal solution. The statement here is that
prompt word for word, minus its example list. The examples shown are this
site's tests.</p>
<p>The tests judge numeric ranges and comma lists, text around the groups,
several groups with the first one changing slowest, and the <code>;</code>.
The prompt's own <code>;</code> example was cut off after
<code>Ethernet1, Ethernet2, Ethernet3;</code>, so the tests read
<code>Ethernet{1,2,3};etp1,etpb</code> as two parts, the second holding two
plain names: <code>Ethernet1, Ethernet2, Ethernet3; etp1, etpb</code>.
Letters are left to the follow-ups, as the prompt's "initially focus on
handling numeric ranges" suggests.</p>
<p>No public post of it turned up on 5 and 6 November 2026: not on Reddit,
LeetCode Discuss or Glassdoor, not among the 559 Microsoft questions on
PracHub, and no search hit for exact lines of the prompt. A 1point3acres
thread titled "Microsoft Software Engineer Tech Phone Screen: String
Decompression Challenge" (full time) may be the same question, but its body
is behind a paid membership.</p>
<p>The closest real tool is the <code>range_expand</code> filter in Arista
AVD, which network teams use to list switch ports. It turns
<code>Eth1-2/3-5,5/1-2</code> into <code>Eth1/3, Eth1/4, Eth1/5, Eth2/3,
Eth2/4, Eth2/5, Eth5/1, Eth5/2</code>: the same product with the first range
changing slowest, commas separating whole names, and the prefix carried over
to <code>5/1-2</code>. It is a fair guess at what this prompt's
<code>,</code> and <code>;</code> were meant to do.</p>
`

export const microsoftStringDecompression: Problem = {
  slug: 'microsoft-string-decompression',
  title: 'String decompression',
  difficulty: 'Medium',
  budgetMinutes: 30,
  companies: ['microsoft'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Strings', 'Parsing'],
  oopFocus: [
    'Ask about the unclear parts of the prompt before coding',
    'Parse the input into a structure first, then expand the structure',
    'Treat literal text as a group with one value so one loop builds every combination',
    'Split on ; and on commas outside braces before expanding, so a brace list is never cut in half',
  ],
  summary:
    'The Microsoft prompt as the candidate saw it: expand Ethernet{1-2}/{1-4} style strings into every combination, with ; splitting independent parts and a vague spec you have to clarify.',
  source,
  description: '',
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 30,
      title: 'String decompression',
      goal: 'Turn Ethernet{1-3} into Ethernet1, Ethernet2, Ethernet3',
      description: 'The prompt from the intern final, word for word, without its examples.',
      statement: `
<p><strong>Problem Statement:</strong><br>
Develop a string decompression tool capable of handling input strings with
defined delimiters. Input strings adhere to a specific format incorporating
the following delimiters:</p>
<ul>
  <li><code>{}</code> Defines groups of sequences or ranges.</li>
  <li><code>-</code> Indicates a range of numbers or letters.</li>
  <li><code>,</code> Separates individual values or ranges within a group.</li>
  <li><code>;</code> Divides groups.</li>
</ul>
<p>The tool should transform the input string into all possible
combinations of values as per the specified format.<br>
<strong>Requirements:</strong></p>
<ol>
  <li>Implement a parser to convert the input string into a structure that can be decompressed.</li>
  <li>Ensure the output is correctly formatted and includes all possible expanded value combinations.</li>
  <li>Initially focus on handling numeric ranges.</li>
</ol>
<p><strong>How the tests read the open parts</strong></p>
<ul>
  <li><code>;</code> splits the input into independent parts. Each part is expanded on its own, and the parts are joined with <code>"; "</code>.</li>
  <li>Inside a part, a comma outside braces starts a new name, so <code>lo0,lo{5-6}</code> is two names. A comma inside braces separates values of that group.</li>
  <li>The names of a part are joined with <code>", "</code>. With several groups, the first group changes slowest.</li>
  <li>Ranges are numeric and ascending, with no leading zeros. There are no spaces, nested braces or empty parts.</li>
</ul>
<!-- examples -->
`,
    },
  ],
  hints: [
    'Before coding, ask about what the prompt leaves open: what ; does and how its output looks, whether letters matter yet, and whether values are ever repeated or out of order.',
    'Walk the input with an index. At "{", find the matching "}" and split what is between on commas. Anywhere else, read literal text up to the next "{".',
    'An entry with "-" in it is a range. Split it once, turn both ends into integers, and include hi: range(lo, hi + 1) in Python.',
    'Treat a run of literal text as a group with exactly one value. Then the input is just a list of groups, and there is only one thing to expand.',
    'Build the combinations from [""]: for each group, extend every string built so far by every value of the group. Loop over the built strings on the outside so the first group changes slowest, as in the two group example.',
    'For ;, split the input on ";" first. Then split each part on commas only where a brace depth counter is zero: s.split(",") would cut eth{1,3} in half. Expand each name the same way.',
    'Format once at the end: names in a part joined with ", ", parts joined with "; ".',
  ],
  editorial: `
<h3>What this round grades</h3>
<p>The prompt is short and partly broken, and its first requirement is a
parser that builds a structure. A one-pass string hack that prints the
right output can be optimal and still miss what the interviewer listens
for:</p>
<ul>
  <li>Questions about the unclear example before any code.</li>
  <li>A parse step that produces data (a list of groups) and a separate step that expands it.</li>
  <li>Code that takes the <code>;</code> and later letters without a rewrite.</li>
  <li>Tests you list yourself, edge cases included, and the output size stated out loud.</li>
</ul>

<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>What does <code>;</code> do?</strong> The prompt says it divides groups, and its own <code>;</code> example was cut off after <code>Ethernet1, Ethernet2, Ethernet3;</code>. Ask whether it separates independent parts, whether <code>etp1,etpb</code> is two plain names, and how the parts are joined. The tests take yes, yes, and <code>"; "</code>.</li>
  <li><strong>Letters now or later?</strong> The prompt allows letter ranges but says to start with numbers. Confirm, and say how letters would slot in.</li>
  <li><strong>Which order with two groups?</strong> The two group example puts every <code>Fa1/</code> value before every <code>Fa2/</code> value, so the first group changes slowest. Arista's <code>range_expand</code> uses the same order.</li>
  <li><strong>Duplicates, unsorted lists, descending ranges, leading zeros?</strong> None of them is in the examples. Ask, or state what you assume.</li>
  <li><strong>The output format.</strong> The examples print one string, values separated by a comma and a space. Build a list and join it once at the end.</li>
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

def split_names(part):
    names, depth, start = [], 0, 0
    for i, ch in enumerate(part):
        if ch == "{":
            depth += 1
        elif ch == "}":
            depth -= 1
        elif ch == "," and depth == 0:
            names.append(part[start:i])
            start = i + 1
    names.append(part[start:])
    return names

def expand(pattern):
    results = [""]
    for values in parse(pattern):
        results = [prefix + v for prefix in results for v in values]
    return results

def decompress(self, s):
    parts = []
    for part in s.split(";"):
        names = []
        for pattern in split_names(part):
            names.extend(expand(pattern))
        parts.append(", ".join(names))
    return "; ".join(parts)</code></pre>
<p>Literal text becomes a group with one value, so the expander never asks
whether a piece is text or a group. Putting the built strings in the outer
loop is what makes the first group change slowest. Swap the two loops and
the order flips. A recursive version (expand the first group, recurse on
the rest) is just as good and some interviewers expect it.</p>
<p>The <code>;</code> and the outer commas are split off before any
expanding, so <code>expand</code> only ever sees one name. Splitting on
<code>;</code> is safe with a plain <code>split</code> because it never
appears inside braces. Commas do, which is why <code>split_names</code>
counts brace depth.</p>

<h3>Complexity</h3>
<ul>
  <li>Parsing: O(length of s plus the number of values).</li>
  <li>Expanding: O(total length of the output). Nothing faster exists, because every value has to be written. With <code>g</code> groups of <code>v</code> values each there are <code>v<sup>g</sup></code> of them, so say that number out loud.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Handling only one group, or only text before the group. The examples have text after the group and two groups.</li>
  <li><code>range(lo, hi)</code> without the <code>+ 1</code>, which drops the last value.</li>
  <li>Comparing range ends as strings, so <code>9-11</code> looks empty. Turn them into integers first.</li>
  <li>The loops of the product the wrong way round, so the last group changes slowest.</li>
  <li>Building the output string with <code>+=</code> inside the loops, then trimming a trailing comma. Join once.</li>
  <li><code>s.split(",")</code> on the whole input, which cuts <code>eth{1,3}</code> in half. Only commas outside braces separate names.</li>
  <li>Joining the parts with <code>", "</code> like the names, which loses the <code>;</code> the prompt's output keeps.</li>
</ul>

<h3>Follow-ups the interviewer will reach for</h3>
<ul>
  <li><strong>Letter ranges.</strong> <code>{a-c}</code>. If <code>lo</code> is not all digits, step with <code>ord</code> and <code>chr</code> (<code>charCodeAt</code> and <code>String.fromCharCode</code>). Only <code>parse_entry</code> changes, which is the payoff of parsing first.</li>
  <li><strong>Prefix carry over.</strong> In Arista's <code>range_expand</code>, <code>Eth1-2/3-5,5/1-2</code> ends with <code>Eth5/1, Eth5/2</code>: a comma item with no name of its own borrows the last one. Keep the last prefix seen and put it in front of any item that starts with a digit.</li>
  <li><strong>Too large to list.</strong> <code>port{1-1000000000}</code>. Store each range as a start and a size instead of its values. Return a generator (<code>yield</code>) so a caller can stream values, or count with a product of group sizes. The k-th value needs no list at all: read <code>k</code> as a mixed radix number with the last group as the lowest digit, <code>k % size</code> picks its value, <code>k // size</code> moves one group left.</li>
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
