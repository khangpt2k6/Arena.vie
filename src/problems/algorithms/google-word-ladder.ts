import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './google-word-ladder.leetcode.json'
import referenceJavaScript from './google-word-ladder.reference.js?raw'
import referencePython from './google-word-ladder.reference.py?raw'
import starterJavaScript from './google-word-ladder.starter.js?raw'
import starterPython from './google-word-ladder.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>Turn one word into another by changing one letter at a time, where every
word along the way has to be in a given list. Each level adds one method to
<code>class Solution</code> in Python, or one function in JavaScript.</p>
<p>Level 1 counts the changes (LeetCode 127, counted in changes rather than
in words). Level 2 returns the words themselves, which is the reported
follow-up.</p>
`

const source = `
<p>A Google SDE intern candidate posted round 1 of their virtual onsite on
LeetCode Discuss on 17 March 2026,
<a href="https://leetcode.com/discuss/post/7654954/google-sde-intern-vo-r1-by-oavo-wvk9/" target="_blank" rel="noreferrer">GOOGLE SDE INTERN VO R1</a>.
In short: turn a source word into a target word one letter at a time, where
every intermediate word has to be in a given array, and report the fewest
changes. The candidate asked four clarifying questions and got yes to each:
only lowercase letters, all words the same length, the source may equal the
target, and the target may be missing from the array. The follow-up asked
for the path itself, which the candidate built by recording each word's
predecessor during the search.</p>
<p>The post gives no example and no constraints; the examples and limits here
are this version's. So is level 2's rule when several shortest paths exist
(the smallest, word by word), which gives the judge one right answer. In the
real round, ask: "any shortest path" is the more likely answer.</p>
<p>Tesla asks it too: the
<a href="https://www.1point3acres.com/interview/problems/company/tesla" target="_blank" rel="noreferrer">1point3acres Tesla bank</a>
lists Word Ladder variants from two SWE phone screens, June and August
2025, tagged BFS and hard.</p>
`

export const googleWordLadder: Problem = {
  slug: 'google-word-ladder',
  title: 'Word Ladder Steps',
  difficulty: 'Medium',
  budgetMinutes: 35,
  companies: ['google', 'tesla'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Breadth-first search', 'Graphs', 'Strings', 'Hash set'],
  oopFocus: [
    'Model words as nodes and one-letter changes as edges, then search by layers',
    'Generate neighbours by changing each letter against a set instead of comparing every pair',
    'Search back from the target so the forward walk can choose the next word greedily',
  ],
  summary:
    'The fewest one-letter changes from a source word to a target through a word list (LeetCode 127), then the path itself, the smallest one when several tie.',
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 15,
      title: 'How many changes',
      goal: 'Breadth first search on an implicit graph',
      description: 'The reported question: the minimum number of one-letter changes.',
      statement: `
<p>You are given a <code>source</code> word, a <code>target</code> word and a
list <code>words</code>. In one step you change exactly one letter of the
current word, and the word you get must be in <code>words</code>. Return the
fewest steps that turn <code>source</code> into <code>target</code>, or
<code>-1</code> if it cannot be done.</p>
<ul>
  <li>All words are lowercase and have the same length.</li>
  <li><code>source</code> does not have to be in <code>words</code>.</li>
  <li>If <code>source == target</code>, the answer is 0.</li>
  <li>If <code>target</code> is not in <code>words</code>, it cannot be reached.</li>
  <li>The answer counts changes, not words: one change is 1.</li>
</ul>
<p>Write <code>minSteps(source, target, words)</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>Words are 1 to 8 letters long, and <code>source</code> and <code>target</code> share that length.</li>
  <li><code>words</code> holds up to 4,000 words, possibly none and possibly with repeats, all of that same length.</li>
</ul>
<p><strong>Follow-up:</strong> comparing every pair of words to build the
graph is O(n<sup>2</sup> L). Hidden cases have 4,000 words with a time
limit. Can you find a word's neighbours in O(26 L) set lookups instead?</p>
`,
    },
    {
      level: 2,
      minutes: 20,
      title: 'The path',
      goal: 'Return the words, and break ties the same way every time',
      description: 'The reported follow-up: return the transformation path.',
      statement: `
<p>Same rules. Return the words of a shortest transformation, from
<code>source</code> to <code>target</code>, both included.</p>
<ul>
  <li>If several shortest transformations exist, return the smallest one,
  compared word by word: the one whose first differing word comes first in
  alphabetical order.</li>
  <li>If <code>source == target</code>, return <code>[source]</code>.</li>
  <li>If <code>target</code> cannot be reached, return an empty list.</li>
</ul>
<p>Write <code>shortestPath(source, target, words)</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>Same as level 1.</li>
</ul>
<p><strong>Follow-up:</strong> keeping one predecessor per word gives a
shortest path, but not always the smallest. Can you get the smallest without
listing every shortest path, which can be exponentially many?</p>
`,
    },
  ],
  hints: [
    'Each word is a node, and two words are joined when they differ in exactly one position. The fewest changes is a breadth first search from the source.',
    'Put the words in a set. The neighbours of a word are found by replacing each position with each of the 26 letters and checking the set: 26 L lookups, no pairwise comparison.',
    'Mark a word visited when you add it to the queue, not when you take it out, or the same word is queued many times.',
    'Level 2: search from the target first and record every word\'s distance to it. Then walk from the source. At each step, among the neighbours exactly one step closer to the target, take the alphabetically smallest.',
    'The walk is greedy and still right: the first word of the path decides the comparison, so the smallest word that keeps a shortest path open is always the right choice.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Steps or words?</strong> LeetCode 127 counts words in the sequence, the report counts operations. They differ by one. Here it is changes.</li>
  <li><strong>Is the source in the list?</strong> Not necessarily, and it does not need to be.</li>
  <li><strong>Same length?</strong> Yes. If lengths could differ, add and delete become operations and this is edit distance on a graph.</li>
  <li><strong>Several shortest paths?</strong> Ask which one to return.</li>
</ul>

<h3>Level 1: breadth first search, neighbours from a set</h3>
<pre><code>def minSteps(self, source, target, words):
    if source == target:
        return 0
    allowed = set(words)
    if target not in allowed:
        return -1
    seen, frontier, steps = {source}, [source], 0
    while frontier:
        steps += 1
        following = []
        for word in frontier:
            for i in range(len(word)):
                for c in 'abcdefghijklmnopqrstuvwxyz':
                    nxt = word[:i] + c + word[i + 1:]
                    if nxt in allowed and nxt not in seen:
                        if nxt == target:
                            return steps
                        seen.add(nxt)
                        following.append(nxt)
        frontier = following
    return -1</code></pre>
<p>Each word is expanded once, with 26 L candidates of length L each: O(n L<sup>2</sup>)
time with string building, O(n L) space. Comparing all pairs instead costs
O(n<sup>2</sup> L), about 6 x 10<sup>7</sup> character comparisons for 4,000
words of length 8.</p>
<p>A second way to find neighbours is wildcard buckets: map
<code>"l*ad"</code>, <code>"le*d"</code> and so on to the words that match.
It avoids the 26 factor when the alphabet is large, at the cost of
O(n L<sup>2</sup>) memory.</p>

<h3>Level 2: distances from the target, then a greedy walk</h3>
<p>Keeping a predecessor per word, as the candidate did, returns a shortest
path, but which one depends on queue order. To get the smallest, first run
the search from the target and store <code>dist[w]</code>, the changes from
<code>w</code> to the target. A neighbour <code>w</code> of the current word
lies on a shortest path exactly when <code>dist[w]</code> is one less than
the current word's.</p>
<pre><code>dist = bfs_from(target)                 # word -&gt; changes to the target
options = [w for w in neighbours(source) if w in dist]
if not options:
    return []
left = min(dist[w] for w in options)
path = [source, min(w for w in options if dist[w] == left)]
while path[-1] != target:
    left -= 1
    path.append(min(w for w in neighbours(path[-1]) if dist.get(w) == left))
return path</code></pre>
<p>Why greedy is enough: two paths are compared at their first different
word. Choosing the smallest next word that still has a shortest path to the
target can never lose to a path that chose a larger word there. Both
searches are O(n L<sup>2</sup>), the walk is O(d L<sup>2</sup>) for a path
of d changes.</p>

<h3>Common traps</h3>
<ul>
  <li>Returning the LeetCode 127 count (words) instead of changes, or the other way round.</li>
  <li>Forgetting <code>source == target</code>: the answer is 0 even when the list is empty.</li>
  <li>Marking visited on dequeue, which queues the same word once per neighbour.</li>
  <li>Building all pairs of words up front.</li>
  <li>Level 2: sorting the candidate list once at the start and trusting BFS order to give the smallest path. Predecessor links pick the first discovery, which is not always on the smallest path.</li>
  <li>Level 2: listing every shortest path (LeetCode 126 style) and sorting them. That is correct but can blow up exponentially.</li>
</ul>

<h3>Follow-ups the interviewer will reach for</h3>
<ul>
  <li><strong>Bidirectional search.</strong> Expand the smaller frontier from both ends. It cuts the explored area from about b<sup>d</sup> to 2 b<sup>d/2</sup>.</li>
  <li><strong>Count the shortest paths.</strong> One BFS with a count per word: a word's count is the sum of the counts of its neighbours one layer back.</li>
  <li><strong>Changes have costs</strong> (say, some letters cost more). Then it is Dijkstra, not BFS.</li>
  <li><strong>Many queries on one dictionary.</strong> Build the wildcard buckets once and reuse them.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () => import('./google-word-ladder.tests.json').then((module) => module.default as TestCase[]),
}
