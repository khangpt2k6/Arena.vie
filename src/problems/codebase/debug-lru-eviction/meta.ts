import { defineCodebase } from '../build'
import { hidden, solution, workspace } from './files.gen'

export const debugLruEviction = defineCodebase({
  slug: 'debug-lru-eviction',
  title: 'Debug: LRU Eviction',
  difficulty: 'Medium',
  companies: ['adobe'],
  budgetMinutes: 35,
  category: 'debug',
  group: 'debugging',
  topics: ['Debugging', 'Linked lists', 'Caching'],
  oopFocus: [
    'Turning a vague production report into a failing test',
    'Checking both directions of a doubly linked list',
    'Noticing when one bug hides another',
  ],
  summary: 'Three bug reports against a profile cache. One of them is a crash that only shows up after a while.',
  source: `
<p>Adobe has started to run this kind of round for interns. A candidate for
the Adobe FY27 Software Engineer internship asked on
<a href="https://leetcode.com/discuss/post/8547573/" target="_blank" rel="noreferrer">LeetCode Discuss</a>
(29 September 2026) about a HackerRank technical interview that had a
bug-fix question and a code-review question. The post does not show the
code, so this round is practice for the format, not the question.</p>
`,
  hints: [
    'Start with pytest and python main.py. Then write a test that evicts twice in a row.',
    'Report 1: what does get do to the recency order? Compare with what the README says.',
    'Report 2: read the capacity check in put and try capacity 0 by hand.',
    'Report 3: unlink repairs the pointer that leads into the node from one side. What about the other side?',
  ],
  editorial: `
<p>Three bugs, and two of them mask each other, which is what makes this one
feel harder than the diff.</p>

<h3>Report 1: get never promotes</h3>
<p><code>get</code> counts a hit and returns the value, but never moves the
node to the front, so the order is write order and a hot key is evicted as if
it were cold. The fix is one call to <code>move_to_front</code>.</p>

<h3>Report 3: the crash</h3>
<p><code>RecencyList.unlink</code> repairs <code>node.prev.next</code> and
forgets <code>node.next.prev</code>. Walking forward still looks right, which
is why <code>keys()</code> passes. <code>pop_back</code> walks backward from
the tail, so the second eviction finds a detached node and crashes.</p>

<h3>Why fixing get alone does nothing</h3>
<p>Promoting a node calls <code>unlink</code>. With the broken
<code>unlink</code> in place, the fix for report 1 corrupts the list itself,
so its test stays red until report 3 is fixed too. That is the moment to fix
the lower layer first rather than keep poking at <code>get</code>.</p>

<h3>Report 2: capacity 0</h3>
<p>The guard reads <code>capacity &lt; 0</code>, so a capacity of 0 falls
through, evicts nothing from an empty list and stores the key.
<code>&lt;= 0</code> is the boundary the README describes.</p>
`,
  files: workspace,
  solution,
  hidden,
  open: ['README.md', 'cache/lru.py'],
})
