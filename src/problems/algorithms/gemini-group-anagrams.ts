import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './gemini-group-anagrams.leetcode.json'
import referenceJavaScript from './gemini-group-anagrams.reference.js?raw'
import referencePython from './gemini-group-anagrams.reference.py?raw'
import starterJavaScript from './gemini-group-anagrams.starter.js?raw'
import starterPython from './gemini-group-anagrams.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>Part of the Gemini online assessment set. Group wallet tags that are
anagrams of each other, in LeetCode's format. It is LeetCode 49, Group
Anagrams, and the whole question is choosing a key that every member of a
group shares.</p>
`

export const geminiGroupAnagrams: Problem = {
  slug: 'gemini-group-anagrams',
  title: 'Group Anagram Wallet Tags',
  difficulty: 'Medium',
  budgetMinutes: 30,
  companies: ['gemini'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Strings', 'Hashing', 'Sorting'],
  oopFocus: [
    'Pick a canonical key so equal things hash together',
    'Prefer a letter count key over a sort when strings are long',
    'Know which parts of the answer the judge treats as unordered',
  ],
  summary:
    'Given a list of lowercase wallet tags, group together the tags that use exactly the same letters the same number of times.',
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      title: 'Group the tags',
      goal: 'Put every tag in the group of tags with the same letter counts',
      description: 'Group wallet tags that are anagrams of each other.',
      statement: `
<p>Users label their wallets with short lowercase tags, and a fraud review
wants to see tags that are rearrangements of one another together.</p>
<p>Two tags are anagrams when one can be turned into the other by reordering
its letters: the same letters, each used the same number of times. Given
<code>tags</code>, return the tags grouped so that two tags are in the same
group exactly when they are anagrams.</p>
<ul>
  <li>Every tag appears in exactly one group, including tags with no anagram partner, which form a group of one.</li>
  <li>A tag that appears more than once in the input appears that many times in its group.</li>
  <li>The empty tag <code>""</code> is an anagram only of itself.</li>
</ul>
<p>Write <code>groupAnagrams(tags)</code>. You may return the groups in any
order, and the tags inside a group in any order. The judge sorts both before
comparing.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= tags.length &lt;= 10<sup>4</sup></code></li>
  <li><code>0 &lt;= tags[i].length &lt;= 100</code></li>
  <li>Tags hold only lowercase letters <code>a</code> to <code>z</code>.</li>
</ul>
<p><strong>Follow-up:</strong> comparing each tag with one member of every
group so far is O(n<sup>2</sup>) comparisons when most groups are small. Can
you place each tag with one hash map lookup?</p>
<p><strong>Where this comes from</strong></p>
<p>From prep-site lists (TechPrep, Dataford) that collect questions for
Gemini's online assessment. No round report quotes this exact prompt, so treat
it as likely practice rather than a known question.</p>
`,
    },
  ],
  hints: [
    'Two tags are anagrams exactly when they look the same after sorting their letters. That sorted string can be a dictionary key.',
    'A dictionary from key to list of tags builds the groups in one pass. Return its values.',
    'Sorting each tag costs O(k log k). Counting its 26 letters costs O(k), and the tuple of counts is also a valid key.',
    'In JavaScript an array is not a usable Map key, since two equal arrays are different objects. Join the counts or the sorted letters into a string.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Does order matter?</strong> No, neither the order of groups nor the order inside a group. Ask, because some versions want sorted output.</li>
  <li><strong>Duplicates?</strong> Kept. <code>["ab","ab"]</code> is one group with both copies.</li>
  <li><strong>Empty tags?</strong> Allowed, and they group with each other.</li>
  <li><strong>Alphabet?</strong> Lowercase only here, which is what makes a fixed array of 26 counts work.</li>
</ul>

<h3>Approach 1: sorted letters as the key</h3>
<pre><code>groups = defaultdict(list)
for tag in tags:
    groups["".join(sorted(tag))].append(tag)
return list(groups.values())</code></pre>
<p>Short and what most interviewers expect first. O(n x k log k) for n tags of
length up to k.</p>

<h3>Approach 2: letter counts as the key</h3>
<pre><code>for tag in tags:
    counts = [0] * 26
    for ch in tag:
        counts[ord(ch) - ord('a')] += 1
    groups[tuple(counts)].append(tag)</code></pre>
<p>O(n x k) time. For 100 letter tags this saves the log factor. In
JavaScript, join the counts with a separator: without one, the counts
<code>1, 11</code> and <code>11, 1</code> both turn into <code>"111"</code>.</p>

<h3>Complexity</h3>
<ul>
  <li>Time O(n x k log k) with sorting, O(n x (k + 26)) with counting.</li>
  <li>Space O(n x k) for the keys and the groups.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Using a list or array as a key. Python refuses a list (convert to a tuple). JavaScript accepts an array as a Map key but compares it by identity, so every tag lands in its own group.</li>
  <li>Joining counts without a separator in JavaScript, which merges groups that are not anagrams.</li>
  <li>Deduplicating tags, which drops the repeated copies the answer needs.</li>
  <li>Comparing every tag against a representative of every group. That is O(n<sup>2</sup>) in the worst case, and the 10,000 tag hidden case, with about 5,000 groups, is built to make it slow.</li>
</ul>

<h3>Follow-ups</h3>
<ul>
  <li><strong>Unicode tags.</strong> A fixed 26 array no longer works. Use a sorted string or a counter keyed by character, and decide whether case and accents matter.</li>
  <li><strong>Only the largest group.</strong> Track the size as you insert, no second pass needed.</li>
  <li><strong>Tags arrive in a stream.</strong> The same map works online. Each new tag is one key computation and one append.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./gemini-group-anagrams.tests.json').then((module) => module.default as TestCase[]),
}
