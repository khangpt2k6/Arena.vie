import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './amazon-autocomplete.leetcode.json'
import referenceJavaScript from './amazon-autocomplete.reference.js?raw'
import referencePython from './amazon-autocomplete.reference.py?raw'
import starterJavaScript from './amazon-autocomplete.starter.js?raw'
import starterPython from './amazon-autocomplete.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>The search box on a shopping site completes what you type. Implement the
<code>Autocomplete</code> class behind it. Each level adds methods to the
same class, and every earlier method keeps working.</p>
<p>Level 1 is the question a US intern candidate reported: a trie with a
<code>find</code> for auto-completion. Level 2 is LeetCode 1268, Search
Suggestions System, which Amazon asks often. Level 3 ranks suggestions by
how often people picked them, the step toward LeetCode 642.</p>
`

const source = `
<p>An Amazon SDE intern candidate for Seattle wrote on
<a href="https://www.glassdoor.com/Interview/Amazon-Interview-E6036-RVW96061562.htm" target="_blank" rel="noreferrer">Glassdoor</a>
that their final round, interviewed in February 2025, was two Leadership
Principle questions and then a trie with a find method for autocomplete.
They accepted an offer. The review gives no
more detail, so the exact methods, the sorted order and the empty prefix
rule of level 1 are this version's choices.</p>
<p>Levels 2 and 3 are not from that report. Level 2 is LeetCode 1268 asked
on a live, growing word list, the usual next step for an autocomplete trie.
Level 3 is a simplified LeetCode 642: rank by how often a word was picked,
which is how a real search box orders suggestions. Ask in the real round
whether results must be sorted, and whether the same word can be inserted
twice.</p>
<p>MongoDB's LeetCode company list (the
<a href="https://github.com/snehasishroy/leetcode-companywise-interview-questions/tree/master/mongodb" target="_blank" rel="noreferrer">GitHub snapshot</a>
updated in August 2026) has LeetCode 208, Implement Trie, and LeetCode 642,
Design Search Autocomplete System. No dated MongoDB report names them.</p>
`

export const amazonAutocomplete: Problem = {
  slug: 'amazon-autocomplete',
  title: 'Search Box Autocomplete',
  difficulty: 'Medium',
  budgetMinutes: 45,
  companies: ['amazon', 'mongodb'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Trie', 'Design', 'Strings', 'Sorting'],
  oopFocus: [
    'One trie node per prefix, the word stored where it ends',
    'List a subtree in letter order to get sorted output for free',
    'Cache a small answer on every node when the same question comes per keystroke',
  ],
  summary:
    'Build a trie that lists every word under a prefix in sorted order, suggests the 3 smallest per keystroke, then ranks by how often each word was picked.',
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 15,
      title: 'Insert and find',
      goal: 'Walk to the prefix, list its subtree',
      description: 'The reported question: a trie with find(prefix) for auto-completion.',
      statement: `
<p>Implement the <code>Autocomplete</code> class:</p>
<ul>
  <li><code>Autocomplete()</code> starts with no words.</li>
  <li><code>void insert(String word)</code> adds <code>word</code>. Adding a word that is already there changes nothing.</li>
  <li><code>List&lt;String&gt; find(String prefix)</code> returns every word added so far that starts with <code>prefix</code>, each once, in lexicographic order. A word starts with itself, and every word starts with the empty prefix <code>""</code>. Return an empty list when nothing matches.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>Words are 1 to 20 lowercase English letters. A prefix is 0 to 20 lowercase letters.</li>
  <li>At most 3 &times; 10<sup>4</sup> calls in total.</li>
  <li>All <code>find</code> calls together return at most 2 &times; 10<sup>5</sup> words.</li>
</ul>
<p><strong>Follow-up:</strong> checking every word with
<code>startswith</code> and sorting the hits costs O(total words) per call.
Hidden cases make 2,000 calls on 2,000 words. Can a call cost only the
prefix length plus the size of its answer?</p>
`,
    },
    {
      level: 2,
      minutes: 15,
      title: 'Suggest as you type',
      goal: 'The 3 smallest words, per keystroke',
      description: 'LeetCode 1268 on a word list that keeps growing.',
      statement: `
<p>Add one method:</p>
<ul>
  <li><code>List&lt;List&lt;String&gt;&gt; typeAhead(String query)</code> simulates a user typing <code>query</code> one letter at a time. After each letter, the box shows the 3 lexicographically smallest words that start with what has been typed so far, or all of them if fewer than 3 match. Return one list per letter, so <code>query.length</code> lists in total.</li>
</ul>
<p><code>insert</code> calls can come between <code>typeAhead</code> calls,
and every call sees the words added before it.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= query.length &lt;= 20</code>, lowercase letters.</li>
  <li>The level 1 limits still hold.</li>
</ul>
<p><strong>Follow-up:</strong> listing the whole subtree at every keystroke
is wasteful when a short prefix matches thousands of words. What can each
trie node remember so that a keystroke is O(1) work beyond the copy?</p>
`,
    },
    {
      level: 3,
      minutes: 15,
      title: 'Rank by picks',
      goal: 'Most picked first, ties in sorted order',
      description: 'Suggestions ranked by how often each word was chosen.',
      statement: `
<p>Add two methods:</p>
<ul>
  <li><code>void select(String word)</code> records that a user picked <code>word</code> from the box. Each call adds 1 to the word's pick count. If the word was never inserted, it is inserted first, and from then on <code>find</code> and <code>typeAhead</code> see it too.</li>
  <li><code>List&lt;String&gt; top(String prefix, int k)</code> returns up to <code>k</code> words that start with <code>prefix</code>, the most picked first. Words with the same count, including words never picked (count 0), come in lexicographic order.</li>
</ul>
<p><code>typeAhead</code> does not change: it still ranks by letters
only.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= k &lt;= 10</code></li>
  <li>The level 1 limits still hold.</li>
</ul>
<p><strong>Follow-up:</strong> this level only asks <code>top</code> for
prefixes with modest subtrees. Say what you would store per node if
<code>top("")</code> had to be fast on millions of words.</p>
`,
    },
  ],
  hints: [
    'Level 1: a trie node holds a map from letter to child and, if a word ends there, that word. insert walks the word, creating nodes as needed.',
    'find walks the prefix. If it falls off the trie, the answer is empty. Otherwise collect the subtree with a DFS that visits a node before its children and the children in letter order: that order is exactly sorted order.',
    'Level 2: give every node a list of the 3 smallest words in its subtree. On insert, every node on the word’s path may need the new word in its list, and that is the only time the lists change.',
    'Then typeAhead walks the query one letter at a time and copies each node’s list. Once the walk falls off the trie, every remaining keystroke gets an empty list.',
    'Level 3: keep a map from word to pick count. top can collect the subtree as in level 1 and take the k best by (-count, word).',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>What order does find return?</strong> Sorted here. Some interviewers accept any order, which removes the need to sort children. Ask.</li>
  <li><strong>Duplicates?</strong> A second insert of the same word changes nothing. At level 3 the picks are what repeat, not the words.</li>
  <li><strong>Empty prefix?</strong> Matches every word. It is an easy edge case to forget in the walk.</li>
  <li><strong>Character set?</strong> Lowercase a to z, so a child array of 26 works as well as a map.</li>
</ul>

<h3>Level 1: walk, then list the subtree</h3>
<pre><code>def find(self, prefix):
    node = self.root
    for ch in prefix:
        node = node.children.get(ch)
        if node is None:
            return []
    out, stack = [], [node]
    while stack:
        cur = stack.pop()
        if cur.word is not None:
            out.append(cur.word)
        for ch in sorted(cur.children, reverse=True):
            stack.append(cur.children[ch])
    return out</code></pre>
<p>A node is a prefix. A word is listed before any longer word that
extends it, and the subtree under <code>a</code> comes before the one under
<code>b</code>. A pre-order DFS with children in letter order therefore
produces sorted output without a sort. Pushing children in reverse onto a
stack pops them in letter order.</p>
<p>Insert is O(L) for a word of length L. Find is O(P + size of the
subtree) for a prefix of length P. The alternative, a sorted list and
binary search for the first word with the prefix, answers find just as fast
but makes every insert O(n) to keep the list sorted.</p>

<h3>Level 2: cache the 3 smallest on every node</h3>
<pre><code>def insert(self, word):
    ...
    for ch in word:
        node = node.children.setdefault(ch, TrieNode())
        if len(node.best) &lt; 3 or word &lt; node.best[-1]:
            bisect.insort(node.best, word)
            del node.best[3:]

def typeAhead(self, query):
    result, node = [], self.root
    for ch in query:
        node = node.children.get(ch) if node else None
        result.append(list(node.best) if node else [])
    return result</code></pre>
<p>Every node on a word's path is a prefix of that word, so those are the
only lists the word can enter. Keeping 3 words per node is O(L) extra work
per insert and makes each keystroke a single step plus a copy of at most 3
words. This is the trie answer to LeetCode 1268. The other classic answer
sorts the products and binary searches each prefix, which is just as good
when the list does not change, but not when inserts keep arriving.</p>

<h3>Level 3: rank the subtree by picks</h3>
<pre><code>def select(self, word):
    self.insert(word)
    self.picks[word] += 1

def top(self, prefix, k):
    node = self._node(prefix)
    if node is None:
        return []
    return heapq.nsmallest(k, self._words(node), key=lambda w: (-self.picks[w], w))</code></pre>
<p>The sort key does the tie rule: more picks first, then the word itself.
Collecting the subtree costs its size, and <code>nsmallest</code> keeps the
selection at O(m log k) for m words in the subtree.</p>
<p>The level 2 trick does not carry over directly. A cached top list on
each node would have to change whenever a pick reorders words below it, so
every <code>select</code> updates the cached lists along the word's path.
That is LeetCode 642's design, and it is the right answer when reads vastly
outnumber picks, which they do for a search box.</p>

<h3>Complexity</h3>
<ul>
  <li><code>insert</code>: O(L) at level 1, O(L) plus a 3 element insert per node at level 2.</li>
  <li><code>find</code>: O(P + m log 26) for a subtree of m nodes, the log for sorting children (O(P + m) with a 26 slot array).</li>
  <li><code>typeAhead</code>: O(Q) for a query of length Q.</li>
  <li><code>select</code>: O(L). <code>top</code>: O(P + m log k).</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Marking the end of a word with a boolean but not storing the word, then rebuilding strings letter by letter on every DFS step, which turns find quadratic in the word length.</li>
  <li>Returning nothing for the prefix <code>""</code> because the walk loop never runs and the code assumes it did.</li>
  <li>Level 2: stopping the typeAhead walk when it falls off the trie and returning fewer lists than letters typed.</li>
  <li>Level 2: inserting a duplicate word into the cached lists, so one word fills two of the three spots.</li>
  <li>Level 3: forgetting that a picked word that was never inserted must show up in find and typeAhead afterwards.</li>
  <li>JavaScript's default sort compares strings by UTF-16 code units, which is fine for lowercase letters. A comparator that returns a boolean instead of a number is not.</li>
</ul>

<h3>Follow-ups the interviewer will reach for</h3>
<ul>
  <li><strong>Delete a word.</strong> Clear the word at its node, prune nodes left with no children and no word, and rebuild the cached lists along the path.</li>
  <li><strong>Typos.</strong> Allow one edit while walking: branch into children that differ by one letter, a bounded DFS with an edit budget.</li>
  <li><strong>Millions of products.</strong> The trie no longer fits one host. Shard by the first letter or two, and precompute the top suggestions per prefix offline, since they change slowly.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./amazon-autocomplete.tests.json').then((module) => module.default as TestCase[]),
}
