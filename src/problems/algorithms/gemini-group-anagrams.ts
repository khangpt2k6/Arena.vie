import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './gemini-group-anagrams.leetcode.json'
import referenceJavaScript from './gemini-group-anagrams.reference.js?raw'
import referencePython from './gemini-group-anagrams.reference.py?raw'
import starterJavaScript from './gemini-group-anagrams.starter.js?raw'
import starterPython from './gemini-group-anagrams.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>You are given an array of strings <code>tags</code>, the short lowercase
labels users put on their wallets.</p>
<p>Implement <code>groupAnagrams(tags)</code>. Group the anagrams together
and return the groups. An <strong>anagram</strong> is a string formed by
rearranging the letters of another, using every original letter exactly
once.</p>
<ul>
  <li>Every tag belongs to exactly one group. A tag with no anagram partner forms a group of one.</li>
  <li>A tag that appears more than once in the input appears that many times in its group.</li>
  <li>The empty tag <code>""</code> is an anagram only of itself.</li>
  <li>You may return the groups in any order, and the tags inside each group in any order.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= tags.length &lt;= 10<sup>4</sup></code></li>
  <li><code>0 &lt;= tags[i].length &lt;= 100</code></li>
  <li><code>tags[i]</code> consists of lowercase English letters.</li>
</ul>
<p><strong>Follow-up:</strong> most groups are small. Can you avoid
O(n<sup>2</sup>) comparisons?</p>
`

const source = `
<p>LeetCode 49, Group Anagrams, framed as wallet tags.</p>
<p>From prep-site lists (TechPrep, Dataford) that collect questions for
Gemini's online assessment. No round report quotes this exact prompt, so treat
it as likely practice rather than a known question.</p>
<p>Adobe asks it too: Group Anagrams is fourth on the all time Adobe list in
the
<a href="https://github.com/liquidslr/leetcode-company-wise-problems/tree/main/Adobe" target="_blank" rel="noreferrer">liquidslr scrape of LeetCode's company tags</a>
(updated 20 October 2026), and the
<a href="https://www.1point3acres.com/interview/problems/company/adobe" target="_blank" rel="noreferrer">1point3acres Adobe page</a>
lists it as well. No level is given in either.</p>
<p>MongoDB asks it too. A full time candidate in New York wrote on
<a href="https://www.glassdoor.com/Interview/MongoDB-Interview-E433703-RVW99836096.htm" target="_blank" rel="noreferrer">Glassdoor</a>
that the first technical round, interviewed in July 2025 on CoderPad, was
group anagrams.</p>
<p>ServiceNow rounds use anagrams as well. An Associate Software Engineer
online assessment in Hyderabad (November 2024) had an anagram question next
to merge intervals and a palindrome check, per
<a href="https://www.glassdoor.com/Interview/ServiceNow-Interview-E403326-RVW99208339.htm" target="_blank" rel="noreferrer">Glassdoor</a>,
and an IC2 candidate got an anagram check in their first round in March 2025
(<a href="https://leetcode.com/discuss/post/6508672/" target="_blank" rel="noreferrer">LeetCode Discuss</a>).
A US intern round in November 2024 was a medium on strings and hash maps,
not named.</p>
<p>The
<a href="https://www.1point3acres.com/interview/problems/company/meta" target="_blank" rel="noreferrer">1point3acres Meta question bank</a>
has one Meta phone screen report of Group Anagrams from May 2026, no level
given.</p>
<p>Morgan Stanley: a Hong Kong software engineering intern candidate on
<a href="https://www.jointaro.com/interviews/companies/morgan-stanley/experiences/software-engineerinternship-september-1-2025-no-offer-positive-7e35e217/" target="_blank" rel="noreferrer">Taro</a>
got grouping anagrams in the first live round (September 2025), and an
experienced hire in India got it in January 2026 (LeetCode Discuss). LeetCode
49 is also in Morgan Stanley's all-time list in the <a href="https://github.com/liquidslr/leetcode-company-wise-problems" target="_blank" rel="noreferrer">liquidslr scrape of LeetCode's company tags</a>.</p>
`

export const geminiGroupAnagrams: Problem = {
  slug: 'gemini-group-anagrams',
  title: 'Group Anagram Wallet Tags',
  difficulty: 'Medium',
  budgetMinutes: 30,
  companies: ['gemini', 'adobe', 'mongodb', 'servicenow', 'meta', 'morganstanley'],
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
  source,
  description,
  functional: true,
  leetcode,
  levels: [],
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
