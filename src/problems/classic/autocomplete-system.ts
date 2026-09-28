import type { Problem, TestCase } from '../types'
import referencePython from './autocomplete-system.reference.py?raw'
import runnerPython from './autocomplete-system.runner.py?raw'
import starterPython from './autocomplete-system.starter.py?raw'

const description = `
<h3>Objective</h3>
<p>Implement an autocomplete index. It keeps a count for each phrase and, given a prefix, suggests the most counted phrases that start with it.</p>

<p>Implement the following class:</p>

<pre><code>class Autocomplete:
    def __init__(self)
    def add(self, phrase, count=1) -&gt; int
    def suggest(self, prefix) -&gt; list[str]
    def remove(self, phrase) -&gt; bool</code></pre>

<p>The starter also includes a <code>TrieNode</code> class for one node of a trie. What it stores is up to you. The tests never create one.</p>

<h3>Phrases</h3>
<ul>
  <li><code>Autocomplete()</code> creates an index with no phrases.</li>
  <li>A phrase is a string of lowercase letters <code>a</code> to <code>z</code> and spaces, for example <code>'i love you'</code>.</li>
  <li>A stored phrase has a count of 1 or more. A phrase that is not stored has no count.</li>
</ul>

<h3>Matching and order</h3>
<ul>
  <li>A stored phrase matches a prefix if it starts with that prefix, character for character, spaces included.</li>
  <li>A phrase matches a prefix equal to itself: <code>'car'</code> matches the prefix <code>'car'</code>.</li>
  <li>The empty prefix <code>''</code> matches every stored phrase.</li>
  <li>Matches are ordered by count, highest first.</li>
  <li>Equal counts are ordered by comparing the phrases as plain strings, smallest first. A space sorts before every letter, so <code>'i love coding'</code> comes before <code>'ironman'</code>.</li>
</ul>

<h3>Autocomplete.add(phrase, count=1)</h3>
<p>Add <code>count</code> to the phrase's count and return the new count.</p>
<p>Requirements:</p>
<ul>
  <li>If the phrase is not stored, store it with a count of <code>count</code>.</li>
  <li>If the phrase is stored, add <code>count</code> to its count.</li>
  <li>When <code>count</code> is not passed, it is 1.</li>
</ul>

<h3>Autocomplete.suggest(prefix)</h3>
<p>Return up to 3 stored phrases that match <code>prefix</code>, in the order above.</p>
<p>Requirements:</p>
<ul>
  <li>If more than 3 phrases match, return the first 3 in that order.</li>
  <li>If 3 or fewer match, return all of them. If none match, return <code>[]</code>.</li>
  <li><code>suggest</code> never changes a count.</li>
</ul>

<h3>Autocomplete.remove(phrase)</h3>
<p>Delete the phrase and its count. Return <code>True</code> if the phrase was stored, <code>False</code> if it was not.</p>
<p>Requirements:</p>
<ul>
  <li>A removed phrase never appears in <code>suggest</code> until it is added again.</li>
  <li>Adding a removed phrase again starts its count from 0, so <code>add(phrase, 2)</code> returns <code>2</code>.</li>
  <li>Every other phrase stays stored with its count. Removing <code>'car'</code> keeps <code>'cart'</code>, and removing <code>'cart'</code> keeps <code>'car'</code>.</li>
  <li>The start of a stored phrase is not itself stored. With only <code>'cart'</code> stored, <code>remove('car')</code> returns <code>False</code> and changes nothing.</li>
</ul>

<h3>Constraints</h3>
<ul>
  <li>Phrases are 1 to 50 characters long. A prefix is 0 to 50 characters from the same alphabet.</li>
  <li><code>count</code> is an integer from 1 to 1,000.</li>
  <li>At most 10,000 phrases are stored at once.</li>
  <li><code>add</code> and <code>remove</code> run in O(L) time for a phrase of L characters.</li>
  <li><code>suggest</code> runs in O(p + m) time for a prefix of p characters that m stored phrases match. It never looks at a phrase that does not match.</li>
</ul>

<h3>Important</h3>
<p>The tests check the return value of every <code>add</code>, <code>suggest</code> and <code>remove</code> call, including the order of the list <code>suggest</code> returns.</p>
<p>Checking every stored phrase with <code>startswith</code> costs O(n * p) per <code>suggest</code> call for n stored phrases, however few of them match. A trie reaches the node for a prefix in p steps, and only the phrases below that node match. The trie makes <code>suggest</code> cheaper, and <code>add</code> and <code>remove</code> pay O(L) to keep it up to date.</p>
<p>Removing a phrase must not delete trie nodes that another phrase still passes through. Removing <code>'car'</code> must leave <code>'cart'</code> suggestible.</p>

<h3>Example</h3>
<pre><code>auto = Autocomplete()
auto.add('i love you', 5)     # 5
auto.add('island', 3)         # 3
auto.add('ironman', 2)        # 2
auto.add('i love coding', 2)  # 2
auto.add('island')            # 4
auto.suggest('i')             # ['i love you', 'island', 'i love coding']
auto.suggest('i love')        # ['i love you', 'i love coding']
auto.remove('island')         # True
auto.suggest('is')            # []
auto.remove('island')         # False</code></pre>
`

export const autocompleteSystem: Problem = {
  slug: 'autocomplete-system',
  title: 'Autocomplete System',
  difficulty: 'Medium',
  budgetMinutes: 40,
  category: 'classic',
  group: 'modelling',
  topics: ['Trie', 'Data structures', 'Ranking'],
  oopFocus: [
    'Pick the structure that makes the frequent call cheap',
    'Keep the prefix index and the counts in separate structures',
    'Keep both structures in step on add and remove',
  ],
  summary:
    'Suggest the three most counted phrases for a prefix, using a trie so a keystroke never scans every phrase.',
  description,
  levels: [],
  hints: [
    'Start with a dict from phrase to count. It answers add and remove, and it is what suggest ranks by.',
    'A trie turns a prefix into a path of nodes, one per character. The node at the end of the path sits above every phrase that matches, and above nothing else.',
    'Either give every node the set of phrases that pass through it, or mark where each phrase ends and walk the subtree under the prefix node. Both keep suggest away from phrases that do not match.',
    'Rank by the key `(-count, phrase)`. `heapq.nsmallest(3, phrases, key=...)` takes the top three without sorting all the matches.',
    'On remove, cut a branch only when no phrase passes through it any more. Removing "car" must keep "cart".',
  ],
  editorial: `
<h3>Scanning versus a trie</h3>
<p>The plain answer keeps a dict of phrase to count and, on every <code>suggest</code>, tests every phrase with <code>startswith</code>. That is O(n * p) per call, and autocomplete calls <code>suggest</code> on every keystroke, far more often than <code>add</code>.</p>
<p>A trie turns the prefix into a path, one node per character, so finding the node for a prefix costs O(p) however many phrases are stored. Every phrase below that node matches, and no phrase outside it does.</p>

<h3>Where the candidates live</h3>
<p>There are two standard layouts. The reference stores, at each node, the set of phrases that pass through it, so <code>suggest</code> reads the set straight off the prefix node and ranks it. The other layout marks only the node where each phrase ends and walks the subtree under the prefix node to collect them. The first spends memory to skip the walk. The second is smaller and pays for every node under the prefix.</p>
<p>Counts stay in a plain dict keyed by phrase. The trie answers which phrases match and the dict answers how often each was added, so <code>add</code> on a phrase that is already stored never touches the trie.</p>

<h3>Removal is the trap</h3>
<pre><code>def _unindex(self, phrase):
    node = self._root
    node.phrases.discard(phrase)
    for char in phrase:
        child = node.children[char]
        child.phrases.discard(phrase)
        if not child.phrases:
            del node.children[char]
            return
        node = child</code></pre>
<p>A branch can be cut only once no phrase passes through it. Deleting the whole path of <code>'car'</code> would take <code>'cart'</code> with it. Checking the dict before touching the trie is what makes <code>remove('car')</code> return <code>False</code> when only <code>'cart'</code> is stored.</p>

<h3>Complexity</h3>
<ul>
  <li><code>add</code>: O(L) for a new phrase of L characters, one set insert per node. A phrase already stored only updates the dict.</li>
  <li><code>remove</code>: O(L), the same path walked again.</li>
  <li><code>suggest</code>: O(p + m) for a prefix of p characters with m matches. <code>heapq.nsmallest(3, ...)</code> keeps three at a time, so it never sorts all m.</li>
  <li>The trie makes <code>suggest</code> cheaper, from O(n * p) to O(p + m). <code>add</code> and <code>remove</code> pay for it: a new phrase touches L nodes instead of one dict entry.</li>
  <li>Memory: each phrase is referenced once per character, so O(total characters stored).</li>
</ul>

<h3>Follow-ups</h3>
<ul>
  <li><strong>Cache the top 3 at each node.</strong> <code>suggest</code> becomes O(p), but every <code>add</code> has to update the cache along the whole path, and a <code>remove</code> can force a node to rebuild its list from its subtree.</li>
  <li><strong>Typing one character at a time.</strong> Keep the current node between keystrokes, so each new character costs one step instead of walking the prefix again.</li>
</ul>
`,
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  loadTests: () =>
    import('./autocomplete-system.tests.json').then((module) => module.default as TestCase[]),
}
