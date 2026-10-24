import type { Problem, TestCase } from '../types'
import referencePython from './accept-language.reference.py?raw'
import runnerPython from './accept-language.runner.py?raw'
import starterPython from './accept-language.starter.py?raw'

const description = `
<h3>Objective</h3>
<p>A browser sends an <code>Accept-Language</code> header that lists the languages its user reads, best first:</p>
<pre><code>Accept-Language: fr-CH, fr;q=0.9, en;q=0.8, *;q=0.5</code></pre>
<p>Implement a matcher that reads such a header and returns which of the languages the server supports the user accepts, in the order the server should try them.</p>

<p>Implement the following class:</p>

<pre><code>class LanguageMatcher:
    def __init__(self, supported)
    def parse(self, header) -&gt; list[tuple[str, float]]
    def match(self, header) -&gt; list[str]</code></pre>

<h3>Reading the header</h3>
<ul>
  <li>The header is split on commas into <strong>parts</strong>. Spaces and tabs at either end of a part are ignored. A part that is empty after that is skipped.</li>
  <li>A part is a <strong>tag</strong>, optionally followed by <code>;</code> and a q parameter: <code>fr</code> or <code>fr;q=0.5</code>. Spaces and tabs around the <code>;</code> and the <code>=</code> are ignored, so <code>fr ; q = 0.5</code> is the same part.</li>
  <li>A tag is either <code>*</code>, or one or more subtags joined by <code>-</code>. The first subtag is 1 to 8 letters. Every later subtag is 1 to 8 letters or digits. Only the ASCII letters <code>a</code> to <code>z</code> and <code>A</code> to <code>Z</code> and the digits <code>0</code> to <code>9</code> count.</li>
  <li>A q value is <code>0</code> or <code>1</code>, or <code>0.</code> followed by 1 to 3 digits, or <code>1.</code> followed by 1 to 3 zeros. So <code>0.5</code>, <code>0.125</code> and <code>1.000</code> are valid, and <code>1.5</code>, <code>.5</code>, <code>0.1234</code> and <code>0.</code> are not. A part with no q has q = 1.</li>
  <li>The parameter name is <code>q</code> in either case: <code>Q=0.5</code> is fine.</li>
  <li>A part is <strong>malformed</strong> when its tag breaks the rules above (<code>en_US</code>, <code>en-</code>, <code>e n</code>), when its q value is invalid, or when anything other than one <code>q=value</code> follows the tag (<code>fr;level=1</code>, <code>fr;</code>, <code>fr;q=0.5;q=0.6</code>). A malformed part is skipped. The rest of the header still counts.</li>
  <li>Tags are compared without regard to case. <code>EN-us</code> and <code>en-US</code> are the same tag.</li>
</ul>

<h3>Matching</h3>
<ul>
  <li>A tag <strong>matches</strong> a supported tag when they are equal, or when the supported tag starts with the tag followed by <code>-</code>. So <code>en</code> matches <code>en</code>, <code>en-US</code> and <code>en-GB</code>, but not <code>eng</code>. A longer tag never matches a shorter one: <code>en-US</code> does not match a supported <code>en</code>.</li>
  <li><code>*</code> matches every supported tag that no part other than a <code>*</code> matches, whatever that part's q. Malformed parts do not count, since they are skipped.</li>
  <li>The parts are taken from the highest q to the lowest. Parts with equal q are taken in header order. <code>0.5</code>, <code>0.50</code> and <code>0.500</code> are equal.</li>
  <li>Each part adds the supported tags it matches, in the server's order, skipping any that are already in the result.</li>
  <li>q = 0 means "not acceptable". A part with q = 0 adds nothing. It still matches its tags, so <code>*</code> leaves them out: <code>*, fr;q=0</code> is every supported tag except French ones. A q = 0 part does not remove a tag that another part with a higher q adds: <code>en-US, en;q=0</code> still returns <code>en-US</code>.</li>
</ul>

<h3>LanguageMatcher(supported)</h3>
<p>Create a matcher for the list of tags the server supports, in the server's order of preference.</p>
<p>Requirements:</p>
<ul>
  <li><code>supported</code> can be empty. Then every <code>match</code> returns <code>[]</code>.</li>
</ul>

<h3>LanguageMatcher.parse(header)</h3>
<p>Return the well-formed parts of <code>header</code> as <code>(tag, q)</code> pairs, in header order.</p>
<p>Requirements:</p>
<ul>
  <li>The tag is in lower case. <code>*</code> stays <code>*</code>.</li>
  <li><code>q</code> is a float, <code>1.0</code> when the part has none.</li>
  <li>Malformed parts are left out. Parts with q = 0 and repeated parts are kept.</li>
  <li>An empty header returns <code>[]</code>.</li>
</ul>

<h3>LanguageMatcher.match(header)</h3>
<p>Return the supported tags the header accepts, following the Matching rules.</p>
<p>Requirements:</p>
<ul>
  <li>Each tag in the result is spelled exactly as it was in <code>supported</code>, not as the header wrote it.</li>
  <li>A supported tag appears at most once, at the position of the first part that adds it.</li>
  <li>Return <code>[]</code> when nothing matches, including for an empty header.</li>
  <li><code>match</code> changes nothing. Each header is matched on its own.</li>
</ul>

<h3>Constraints</h3>
<ul>
  <li>Every tag in <code>supported</code> is a well-formed tag other than <code>*</code>, and no two are equal ignoring case.</li>
  <li>The header has no newline in it and at most 50 parts.</li>
  <li><code>supported</code> holds at most 50 tags.</li>
</ul>

<h3>Important</h3>
<p>The tests check the return value of every call. The runner prints each <code>parse</code> pair as <code>tag:q</code> with <code>%g</code>, so <code>('fr', 0.5)</code> prints as <code>fr:0.5</code> and <code>('en', 1.0)</code> as <code>en:1</code>.</p>
<p>A sort on q has to be stable. Python's <code>sorted</code> is, so sorting the parts by q alone keeps equal ones in header order. Sorting by <code>(q, tag)</code> breaks that.</p>
<p>The wildcard is the easiest rule to get wrong. It does not mean "everything not added yet". It means "everything no other part names", and that is decided over the whole header before any part is taken.</p>

<h3>Example</h3>
<pre><code>matcher = LanguageMatcher(['en-US', 'en-GB', 'fr-FR', 'de-DE'])
matcher.parse('fr-FR;q=0.8, EN, *;q=0.1, en_US')
# [('fr-fr', 0.8), ('en', 1.0), ('*', 0.1)]   (en_US is malformed)
matcher.match('fr-FR;q=0.8, EN, *;q=0.1, en_US')
# ['en-US', 'en-GB', 'fr-FR', 'de-DE']
#   en (q=1) adds both English tags in the server's order,
#   fr-FR (q=0.8) adds fr-FR, and * (q=0.1) adds what is left
matcher.match('de;q=0, *')
# ['en-US', 'en-GB', 'fr-FR']   (de is not acceptable, so * skips de-DE)</code></pre>
`

const source = `
<p>Stripe asks this in phone screens. A
<a href="https://leetcode.com/discuss/post/4742657/" target="_blank" rel="noreferrer">LeetCode Discuss post from February 2024</a>
gives a Stripe phone screen whose first part takes an Accept-Language header
and the set of languages a server supports, and returns the supported tags in
the header's order of preference, with tests expected. The level is not
stated, and the post shows only that first part. InterviewDB lists a Stripe
question named Header Parsing, last reported August 2024, with the text
locked. The prefixes, wildcard and q-factors here go past what the post
shows.</p>
`

export const acceptLanguage: Problem = {
  slug: 'accept-language',
  title: 'Accept-Language Matching',
  difficulty: 'Medium',
  companies: ['stripe'],
  budgetMinutes: 35,
  category: 'classic',
  group: 'parsing',
  topics: ['Parsing', 'HTTP headers', 'Validation', 'Stable sort'],
  oopFocus: [
    'Parse into clean values first, then apply rules to the values',
    'Turn a loose grammar into explicit checks',
    'Lean on a stable sort for tie-breaks instead of extra keys',
  ],
  summary:
    "Parse a browser's Accept-Language header, skipping malformed parts, and match it against the server's languages with prefixes, a wildcard and q-factors.",
  source,
  description,
  levels: [],
  hints: [
    'Write parse first and make match call it. Once parse hands back clean (tag, q) pairs, match never has to think about whitespace, case or broken parts again.',
    "For one part: split on ';', strip each piece, check the tag, then expect either nothing more or exactly one piece that partitions on '=' into q and a value.",
    'Check the q value as text before converting it. float() happily accepts 1.5, .5, 1e-1 and 0.1234, and none of those are valid here.',
    'A tag t matches a supported tag s when s.lower() == t or s.lower().startswith(t + "-"). The hyphen is what keeps en from matching eng.',
    'Collect every non-wildcard tag in the header before you start adding anything. The wildcard stands in only for supported tags none of them match.',
    'sorted(parts, key=lambda part: -part[1]) is stable, so equal q values keep header order with no extra work. Keep a set of tags already added.',
  ],
  editorial: `
<p>The problem is two problems. Parsing turns a string into a list of <code>(tag, q)</code> pairs and throws away whatever is malformed. Matching applies the rules to those pairs. Keeping them apart is what keeps each one short: the matcher never sees a space, an upper case letter or a broken part.</p>

<h3>Parsing one part</h3>
<pre><code>pieces = [piece.strip(' \\t') for piece in part.split(';')]
tag = pieces[0]
if not is_language_range(tag) or len(pieces) &gt; 2:
    return None
if len(pieces) == 1:
    return (tag.lower(), 1.0)
key, sep, value = pieces[1].partition('=')
if not sep or key.strip(' \\t').lower() != 'q':
    return None
q = parse_q(value.strip(' \\t'))
return None if q is None else (tag.lower(), q)</code></pre>
<p>The tag check splits on <code>-</code> and looks at each subtag's length and characters. An empty subtag, which is what <code>en-</code>, <code>-en</code> and <code>en--US</code> produce, fails the length check without a special case. The q check works on the text: the part before the dot must be <code>0</code> or <code>1</code>, the part after it 1 to 3 digits, and all zeros after a <code>1</code>. Only then is it converted. Calling <code>float()</code> first and checking the range is the common mistake, because <code>float</code> accepts <code>.5</code>, <code>1e-1</code> and <code>0.1234</code>.</p>

<h3>Matching</h3>
<pre><code>ranges = self.parse(header)
named = [tag for tag, _ in ranges if tag != '*']
for tag, q in sorted(ranges, key=lambda entry: -entry[1]):
    if q == 0:
        continue
    for candidate in self._supported:
        if candidate not in taken and self._wants(tag, candidate, named):
            result.append(candidate)
            taken.add(candidate)</code></pre>
<p>Three rules fall out of this loop with no extra code. Equal q values keep header order because <code>sorted</code> is stable. A tag that several parts ask for lands where the best of them puts it, because the best part is taken first and the set stops the rest. And q = 0 adds nothing, because it is skipped.</p>
<p>The wildcard is the one rule that needs the whole header. <code>named</code> is built before the loop, and <code>*</code> wants a supported tag only when nothing in <code>named</code> matches it. That is how <code>*, fr;q=0</code> keeps French out: the q = 0 part never adds anything, but it is still in <code>named</code>. It is also why <code>*;q=0.5, fr;q=0.1</code> puts French last rather than letting the wildcard grab it at 0.5.</p>

<h3>Common traps</h3>
<ul>
  <li>Prefix matching with <code>startswith(tag)</code> and no hyphen, so <code>en</code> matches <code>eng</code>.</li>
  <li>Matching the other way round, so <code>en-US</code> in the header matches a supported <code>en</code>.</li>
  <li>Treating <code>*</code> as "everything not added yet", which lets it add tags a later or q = 0 part names.</li>
  <li>Returning the header's spelling instead of the server's.</li>
  <li>Splitting on <code>"="</code> without stripping, so <code>q = 0.5</code> becomes the key <code>"q "</code>.</li>
</ul>

<h3>Follow-ups</h3>
<ul>
  <li><strong>A single best language.</strong> Return the first element, with a server default when the list is empty.</li>
  <li><strong>Many requests.</strong> Cache the parsed header, since browsers send the same few strings over and over.</li>
</ul>
`,
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  loadTests: () =>
    import('./accept-language.tests.json').then((module) => module.default as TestCase[]),
}
