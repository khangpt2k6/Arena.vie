import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './rippling-alien-dictionary.leetcode.json'
import referenceJavaScript from './rippling-alien-dictionary.reference.js?raw'
import referencePython from './rippling-alien-dictionary.reference.py?raw'
import starterJavaScript from './rippling-alien-dictionary.starter.js?raw'
import starterPython from './rippling-alien-dictionary.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>An alien script uses the 26 lowercase English letters, but its alphabet
runs in some order nobody has told you. What you do have is
<code>words</code>, a stretch of word list copied out of one of its
dictionaries, so the words should already be in that alphabet's sorted
order.</p>
<p>Two words compare the way a dictionary compares them. Find the first
position where they differ: the word whose letter there comes earlier in the
alien alphabet is the smaller one. If one word runs out before any
difference shows up, the shorter word is the smaller one.</p>
<p>Return a string holding every distinct letter that appears in
<code>words</code>, in an order under which the list is sorted. If no order
makes the list sorted, return <code>""</code>.</p>
<p>The list may say nothing about some pairs of letters, so several orders
can be valid. Return the one that comes first in English alphabetical order:
at each position, place the earliest English letter that the list still
allows there.</p>
<p>Write <code>alienOrder(words)</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>words</code> holds between 1 and 10<sup>4</sup> words.</li>
  <li>Each word is 1 to 100 letters long, every letter lowercase <code>a</code> to <code>z</code>.</li>
</ul>
<p><strong>Follow-up:</strong> comparing every pair of words is
O(n<sup>2</sup> &middot; L), and a hidden case has 10,000 words. Can you do it
with one pass over neighbouring words, and say why that is enough?</p>
`

const source = `
<p>LeetCode 269, Alien Dictionary. InterviewDB lists it for Rippling as a
free question
(<a href="https://www.interviewdb.io/question/rippling/alien-dictionary" target="_blank" rel="noreferrer">rippling/alien-dictionary</a>),
tagged Coding and Onsite, with frequency 3. The listing has no report date,
and InterviewDB does not tag the level, so it is not known whether it was
asked of interns, new grads or experienced hires.</p>
<p>The listing carries the LeetCode 269 task rather than a prompt of its own.
In short: a word list sorted by an unknown order of the Latin letters, recover
that order, return <code>""</code> when no order fits, and accept any order
when several fit. The statement and examples on this page are our own.</p>
<p>Two choices are this version's own. The judge compares exact output, so
the answer is pinned to the valid order that comes first in English
alphabetical order. And the listing's note that a prefix always appears
before the longer word is not assumed: a list that breaks it has no valid
order, the way LeetCode 269 itself treats it.</p>
<p>Intuit asks it too. Two LeetCode posts on an Intuit SWE intern OA at an
Indian campus, from
<a href="https://leetcode.com/discuss/post/8428105/intuit-oa-questions-on-campus-by-ishowco-m7cr/" target="_blank" rel="noreferrer">July 2026</a>
and
<a href="https://leetcode.com/discuss/post/8502025/intuit-swe-intern-2026-oncampus-intervie-keaj/" target="_blank" rel="noreferrer">September 2026</a>,
list Alien Dictionary among four questions on Glider. That version returns
"INVALID" instead of an empty string when there is a cycle. The July post
also returns it when the order cannot be worked out, which may mean an
ambiguous order; ask.</p>
<p>Meta asks it too: the
<a href="https://www.1point3acres.com/interview/problems/company/meta" target="_blank" rel="noreferrer">1point3acres Meta question bank</a>
lists Alien Dictionary with 2 reports from March and April 2026, in phone
screens and onsites, rated hard, no level given.</p>
`

export const ripplingAlienDictionary: Problem = {
  slug: 'rippling-alien-dictionary',
  title: 'Alien Dictionary',
  difficulty: 'Hard',
  budgetMinutes: 45,
  companies: ['rippling', 'intuit', 'meta'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Graph', 'Topological sort', 'Strings', 'Heap'],
  oopFocus: [
    'Read only what a sorted list can prove: neighbouring words, first difference',
    'Turn "a before b" rules into a graph of at most 26 letters and sort it with Kahn',
    'Spot both ways the input is invalid: a cycle, and a word before its own prefix',
  ],
  summary:
    'LeetCode 269 as Rippling lists it: recover the letter order of a sorted alien dictionary from neighbouring words, with Kahn\'s algorithm over 26 letters and the prefix trap.',
  source,
  description,
  functional: true,
  leetcode,
  levels: [],
  hints: [
    'Compare neighbouring words only. Each pair says at most one thing: at the first position where they differ, the upper word\'s letter comes before the lower word\'s.',
    'Nothing after that first difference counts. "by" before "ax" says b comes before a, and says nothing about y and x.',
    'Build a graph on the letters, at most 26 of them, with an edge a -> b for every "a before b". The answer is a topological order of it, and it holds every letter from every word, constrained or not.',
    'Kahn\'s algorithm: count each letter\'s incoming edges, start from the letters with none, and when a letter is placed, lower the count of every letter after it. For the alphabetically first order, always take the smallest ready letter, with a min-heap or a scan over 26.',
    'If fewer letters come out than went in, the ones left over sit on a cycle and the answer is "".',
    'One more way to be invalid: a word followed by its own proper prefix, like "abc" then "ab". No order puts "abc" first, so return "" right there.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Is the list always valid?</strong> No. It fails in two ways: the rules it implies form a cycle, or a word comes right before its own proper prefix. Both give <code>""</code>.</li>
  <li><strong>Which letters go in the answer?</strong> Every distinct letter in any word, including ones no pair of words says anything about.</li>
  <li><strong>What if several orders are valid?</strong> In the real round any one is accepted, and a plain queue is the usual answer. This judge compares exact output, so it asks for the alphabetically first valid order. That only means swapping the queue for a min-heap.</li>
  <li><strong>Can words repeat?</strong> Yes. Two equal neighbours say nothing.</li>
  <li><strong>How big?</strong> 10<sup>4</sup> words of up to 100 letters, so up to 10<sup>6</sup> characters, but only 26 possible letters.</li>
</ul>

<h3>Rules from neighbours, then Kahn</h3>
<pre><code>def alienOrder(self, words):
    after = {letter: set() for letter in set("".join(words))}
    for first, second in zip(words, words[1:]):
        for a, b in zip(first, second):
            if a != b:
                after[a].add(b)          # the only thing this pair says
                break
        else:
            if len(first) &gt; len(second):
                return ""                # "abc" before "ab"
    waiting = {letter: 0 for letter in after}
    for later in after.values():
        for letter in later:
            waiting[letter] += 1
    ready = [letter for letter in waiting if waiting[letter] == 0]
    heapq.heapify(ready)
    order = []
    while ready:
        letter = heapq.heappop(ready)    # smallest free letter first
        order.append(letter)
        for later in after[letter]:
            waiting[later] -= 1
            if waiting[later] == 0:
                heapq.heappush(ready, later)
    return "".join(order) if len(order) == len(after) else ""</code></pre>
<ul>
  <li>The <code>else</code> on the inner loop runs only when it found no difference, so one word is a prefix of the other. That is fine when the shorter one comes first and fatal when it comes second.</li>
  <li>Storing the edges in a set keeps a rule that many pairs repeat from being counted twice. If you use lists, count every copy in <code>waiting</code> too, and it still works.</li>
  <li>In JavaScript there is no heap, but with 26 letters a scan for the smallest ready letter is just as fast.</li>
</ul>

<h3>Why neighbours and first differences are enough</h3>
<p><strong>Only the first difference.</strong> Lexicographic order is
decided at the first position where two words differ. Whatever comes after
it had no say in which word sorts first, so it proves nothing. In
<code>["by","ax"]</code> the list says b before a, and y and x stay free.
Reading y before x as well gives a different answer, and on
<code>["ab","ba","bb"]</code> it invents a cycle.</p>
<p><strong>Only neighbours.</strong> Take any order that satisfies every
neighbouring pair. Under a fixed letter order, lexicographic comparison of
words is a total order, so if each word is no larger than the next, the whole
list is sorted and every pair <code>i &lt; j</code> is in order too. So the
rule a far apart pair would add already holds in every order the neighbours
allow. Comparing all pairs gives the same answer at O(n<sup>2</sup> &middot; L)
cost, which is too slow for 10,000 words.</p>

<h3>Why a short order means a cycle</h3>
<p>Kahn's algorithm places a letter once every letter before it is placed. If
the graph has no cycle, some unplaced letter always has nothing left to wait
for, so every letter comes out. If there is a cycle, no letter on it can be
the first of the cycle to come out, so none ever does, and the order ends up
shorter than the letter count. That length check is the whole cycle test.</p>

<h3>Why the heap gives the alphabetically first order</h3>
<p>All valid answers have the same length, so the alphabetically first one is
the one with the smallest first letter, then the smallest second letter, and
so on. The letters allowed in the first position are exactly the ready ones,
so taking the smallest is never wrong, and the same argument repeats for each
position after it.</p>

<h3>Complexity</h3>
<p>O(C + 26<sup>2</sup>) time, where C is the total number of characters.
Reading the pairs touches each character at most twice. The graph has at most
26 letters and 26 &middot; 25 edges, and the heap holds at most 26 letters,
so Kahn's part is a constant. O(26<sup>2</sup>) extra space for the graph.</p>

<h3>Common traps</h3>
<ul>
  <li>Assuming the prefix rule always holds. <code>["abc","ab"]</code> has no valid order, and returning <code>"abc"</code> is wrong.</li>
  <li>Reading letters past the first difference, which adds rules the list never stated.</li>
  <li>Leaving out letters that no rule mentions. <code>["banana"]</code> must return <code>"abn"</code>, every letter once.</li>
  <li>Returning the partial order when there is a cycle, instead of <code>""</code>.</li>
  <li>Putting letters in the order they first appear in the words, instead of the alphabetically first valid order.</li>
  <li>Storing edges in a set but bumping the incoming count for every pair that repeats a rule. The count never reaches zero and a valid list comes back as <code>""</code>.</li>
  <li>Comparing every pair of words. It is correct, and it is quadratic.</li>
</ul>

<h3>Follow-ups</h3>
<ul>
  <li><strong>Verifying an alien dictionary (LeetCode 953).</strong> Given the order, check that the list is sorted. Map each letter to its rank and compare each pair of neighbours with the same two rules: first difference, then the prefix check. O(C).</li>
  <li><strong>Is the order unique?</strong> It is exactly when Kahn's algorithm has one ready letter at every step. Two ready at once means they can be swapped.</li>
  <li><strong>Return every valid order.</strong> Backtrack over the ready letters: place one, recurse, put it back. The count can explode, 26 unrelated letters have 26! orders, so ask for a limit or just the count.</li>
  <li><strong>DFS with three colours.</strong> Mark a letter grey while its descendants are visited and black when done. Meeting a grey letter means a cycle, and reversed finishing order is a valid order. The depth is at most 26, so recursion is safe here. Getting the alphabetically first order out of DFS is awkward, which is one reason Kahn fits this judge better.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./rippling-alien-dictionary.tests.json').then((module) => module.default as TestCase[]),
}
