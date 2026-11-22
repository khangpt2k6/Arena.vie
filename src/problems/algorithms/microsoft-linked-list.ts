import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './microsoft-linked-list.leetcode.json'
import referenceJavaScript from './microsoft-linked-list.reference.js?raw'
import referencePython from './microsoft-linked-list.reference.py?raw'
import starterJavaScript from './microsoft-linked-list.starter.js?raw'
import starterPython from './microsoft-linked-list.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>Implement a singly linked list, <code>LinkedList</code>, from scratch on
top of the <code>ListNode</code> class in the starter. Values are integers
and indexes start at 0. Each level adds methods to the same class.</p>

<p>Each case is two lines: the operations, then their arguments. The judge
builds the object with the first operation and calls the rest in order. The
expected output is each call's return value, with <code>null</code> for the
constructor and for methods that return nothing. The judge inspects the list
through <code>toList()</code>, so it must walk the nodes you built.</p>
`

const glassdoor = (id: string, label: string) =>
  `<a href="https://www.glassdoor.com/Interview/Microsoft-Interview-E1651-RVW${id}.htm" target="_blank" rel="noreferrer">${label}</a>`

const source = `
<p>Linked lists are the topic Microsoft intern reports name most often, and
one candidate's advice was simply to "work on linked lists a lot". A Redmond
SWE intern final in September 2025, on what the candidate called "a more
systems heavy role", asked to implement a linked list from scratch plus a
hash map (${glassdoor('100255157', 'Glassdoor')}). A Redmond intern report
from August 2026 had a "Linked Lists based design question"
(${glassdoor('105017970', 'Glassdoor')}).</p>
<p>Reverse a linked list, level 2 here, came up in intern rounds in Vancouver
in May 2024 (${glassdoor('87709481', 'Glassdoor')}), Tel Aviv in November
2024 (${glassdoor('93045543', 'Glassdoor')}) and Belgrade in July 2026
(${glassdoor('104892447', 'Glassdoor')}).</p>
<p>The reports do not give the exact methods. Level 1 follows LeetCode 707,
Design Linked List, level 2 is LeetCode 206 and 92 on your own list, and
level 3 is LeetCode 876 and 61. Expect the interviewer to forbid copying the
values into an array, and to ask for complexity after every method.</p>
<p>Amazon asks the reversal too. A Seattle SDE intern candidate, interviewed
in January 2024, listed on
<a href="https://www.glassdoor.com/Interview/Amazon-Interview-E6036-RVW92255726.htm" target="_blank" rel="noreferrer">Glassdoor</a>
three short coding questions in a 45 minute final: level order traversal,
zigzag traversal and reversing a linked list.</p>
<p>ServiceNow: an Associate Software Engineer candidate in Hyderabad was
asked to implement a linked list in February 2026
(<a href="https://www.glassdoor.com/Interview/ServiceNow-Interview-E403326-RVW102904389.htm" target="_blank" rel="noreferrer">Glassdoor</a>),
and India intern rounds asked for a segment reversal on one (level 2 here), in August 2025
(<a href="https://leetcode.com/discuss/post/7043950/" target="_blank" rel="noreferrer">LeetCode Discuss</a>)
and in 2026
(<a href="https://devbrainiac.com/blogs/144/servicenow-software-engineer-intern-interview-experience-2-rounds/" target="_blank" rel="noreferrer">DevBrainiac</a>).
A ServiceNow SDE-1 college online assessment in India, January 2026
(<a href="https://leetcode.com/discuss/post/7506091/" target="_blank" rel="noreferrer">LeetCode Discuss</a>),
had Reverse Linked List II (level 2 here), then Remove Duplicates from
Sorted List II and Insertion Sort List, which are level 4.</p>
<p>Morgan Stanley: Glassdoor summaries for Morgan Stanley mention building a
linked list class and reversing it (LeetCode 206), and a 2025 India hiring
drive asked for a stack built by hand. Remove Nth Node From End (LeetCode
19) is on the six month list in the snehasishroy company-wise snapshot. No
dated US intern report.</p>
`

export const microsoftLinkedList: Problem = {
  slug: 'microsoft-linked-list',
  title: 'Linked List From Scratch',
  difficulty: 'Medium',
  budgetMinutes: 40,
  companies: ['microsoft', 'amazon', 'servicenow', 'morganstanley'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Linked list', 'Design', 'Two pointers'],
  oopFocus: [
    'Put a sentinel node in front so index 0 is not a special case',
    'Keep a tail pointer and a size, and keep them right after every rewire',
    'Reverse by moving next pointers, never by copying values out',
  ],
  summary:
    'A singly linked list built from nodes: get, add and delete by index, then reverse the list and a range in place, then find the middle and rotate.',
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 20,
      title: 'Add, delete, read',
      goal: 'Index based operations on nodes, with a sentinel and a tail',
      description: 'Get, insert and delete by index, and add at either end.',
      statement: `
<p>Implement the following methods in the <code>LinkedList</code> class:</p>
<ul>
  <li><code>LinkedList()</code> starts empty.</li>
  <li><code>int get(int index)</code> returns the value at <code>index</code>, or <code>-1</code> if the index is not in the list.</li>
  <li><code>void addAtHead(int val)</code> inserts a node with <code>val</code> before the first node, so it becomes the first node.</li>
  <li><code>void addAtTail(int val)</code> appends a node with <code>val</code> after the last node.</li>
  <li><code>void addAtIndex(int index, int val)</code> inserts a node with <code>val</code> before the node at <code>index</code>. If <code>index</code> equals the length, the node goes at the end. If it is greater than the length, or negative, nothing happens.</li>
  <li><code>void deleteAtIndex(int index)</code> deletes the node at <code>index</code> if that index is in the list. Otherwise does nothing.</li>
  <li><code>int[] toList()</code> returns the values from first to last, or an empty list if there are none.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>0 &lt;= val &lt;= 1000</code></li>
  <li><code>-1 &lt;= index &lt;= 3 * 10<sup>4</sup></code></li>
  <li>At most <code>3 * 10<sup>4</sup> + 10</code> calls per case.</li>
  <li>Use your own nodes. Do not keep the values in a built in list or array.</li>
</ul>
<p><strong>Follow-up:</strong> a hidden case adds 15,000 nodes at the tail
and then 15,000 at the head, with a 400 ms limit. Walking from the head to
find the end on every <code>addAtTail</code> is O(n) per call and is too
slow. Can <code>addAtHead</code> and <code>addAtTail</code> both be
O(1)?</p>
`,
    },
    {
      level: 2,
      minutes: 10,
      title: 'Reverse',
      goal: 'Rewire next pointers in place',
      description: 'Reverse the whole list, then only the nodes between two indexes.',
      statement: `
<p>Add two methods. Both must change the list in place by relinking
<code>next</code> pointers. Do not copy the values into an array and write
them back.</p>
<ul>
  <li><code>void reverse()</code> reverses the whole list. The old last node becomes the first.</li>
  <li><code>void reverseBetween(int left, int right)</code> reverses the nodes from index <code>left</code> to index <code>right</code>, inclusive, and leaves every other node in place.</li>
</ul>
<p>All level 1 methods must keep working afterward. In particular,
<code>addAtTail</code> must add after the current last node, not the one that
was last before the reverse.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>The level 1 constraints hold.</li>
  <li><code>0 &lt;= left &lt;= right &lt; length</code> on every <code>reverseBetween</code> call.</li>
</ul>
<p><strong>Follow-up:</strong> can you do <code>reverseBetween</code> in one
pass with O(1) extra memory?</p>
`,
    },
    {
      level: 3,
      minutes: 10,
      title: 'Middle and rotate',
      goal: 'Fast and slow pointers, and cutting a list in two',
      description: 'Find the middle value, and rotate the list right by k.',
      statement: `
<p>Add two methods. All level 1 and 2 rules still apply.</p>
<ul>
  <li><code>int middle()</code> returns the value of the middle node, or <code>-1</code> if the list is empty. With an even length there are two middle nodes; return the second one, the node at index <code>length / 2</code>.</li>
  <li><code>void rotate(int k)</code> rotates the list right by <code>k</code> places: the last <code>k</code> nodes, in order, move to the front. <code>k</code> may be larger than the length, and rotating by the length changes nothing.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>The level 1 and 2 constraints hold.</li>
  <li><code>0 &lt;= k &lt;= 2 * 10<sup>9</sup></code></li>
</ul>
<p><strong>Follow-up:</strong> if the list were given to you as a bare head
node with no stored length, could you find the middle in one pass?</p>
`,
    },
    {
      level: 4,
      minutes: 15,
      stretch: true,
      title: 'Sorted lists',
      goal: 'Splice nodes into place, skip runs of copies',
      description: 'Insertion sort by moving nodes, then drop every value that repeats.',
      statement: `
<p>Add two methods. Both work by relinking nodes, never by copying values
into an array. All earlier rules still apply.</p>
<ul>
  <li><code>void insertionSort()</code> sorts the list in ascending order the way insertion sort sorts cards: take the nodes one at a time and splice each into its place among the nodes already sorted. Equal values keep their order.</li>
  <li><code>void deleteDuplicates()</code> is only called on a sorted list. It removes every node whose value appears more than once, so only the values that were unique stay.</li>
</ul>
<p>Both can change which node is last and how many nodes there are, so
<code>addAtTail</code>, <code>get</code> and the rest must keep working
afterward.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>The level 1 to 3 constraints hold.</li>
  <li><code>deleteDuplicates</code> is only called when the list is sorted in ascending order.</li>
</ul>
<p><strong>Follow-up:</strong> insertion sort is O(n<sup>2</sup>). Which sort
gets a linked list to O(n log n), and how much extra memory does it need?</p>
`,
    },
  ],
  hints: [
    'Start with a dummy node whose next is the real head. The node before index i is then i steps from the dummy for every i, including 0, and inserting or deleting never needs an "is this the head" branch.',
    'Store the size so out of range checks are O(1), and store a pointer to the last node so addAtTail does not walk the list. Every method that can change which node is last has to update that pointer.',
    'deleteAtIndex on the last node moves the tail back to the node before it. Forgetting this is the usual bug: the next addAtTail hangs the new node off a node that is no longer in the list.',
    'To reverse, walk with three pointers: prev, node and the saved next. Point node.next at prev, then step all three forward. For a range, stop the node before left first, reverse right - left + 1 nodes, and reconnect both ends.',
    'For middle, move slow one step and fast two steps until fast or fast.next is null. For rotate, reduce k modulo the length, cut after node length - k - 1, and join the old tail to the old head.',
    'Level 4: build the result off a second dummy node. Insertion sort walks that sorted chain to find where each node goes. deleteDuplicates looks at whole runs of equal values and keeps a node only when its run has length one. Then hang the new chain back on your dummy and recount the size and the tail.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Singly or doubly linked?</strong> Singly here. Doubly linked makes deleting a node you already hold O(1), which is what an LRU cache needs, and costs one more pointer per node.</li>
  <li><strong>What happens on a bad index?</strong> <code>get</code> returns <code>-1</code>, the others do nothing. Ask; throwing is just as reasonable in real code.</li>
  <li><strong>Can <code>addAtIndex</code> take the length?</strong> Yes, and it appends. One past that is ignored.</li>
  <li><strong>Can I use an array underneath?</strong> No. The whole question is the pointer work.</li>
  <li><strong>Which middle on an even length?</strong> The second, index <code>length / 2</code>, which is what plain fast and slow pointers give.</li>
</ul>

<h3>A sentinel and a tail</h3>
<p>Most linked list bugs are at the head. A dummy node in front of the real
head removes them: the node before index <code>i</code> is always
<code>i</code> steps from the dummy, so insert and delete are the same three
lines for every index.</p>
<pre><code>class LinkedList:
    def __init__(self):
        self.dummy = ListNode()   # dummy.next is the head
        self.tail = self.dummy    # the last node, the dummy when empty
        self.size = 0

    def _before(self, index):
        node = self.dummy
        for _ in range(index):
            node = node.next
        return node

    def get(self, index):
        if index &lt; 0 or index &gt;= self.size:
            return -1
        return self._before(index).next.val

    def addAtTail(self, val):
        self.tail.next = ListNode(val)
        self.tail = self.tail.next
        self.size += 1

    def addAtIndex(self, index, val):
        if index &lt; 0 or index &gt; self.size:
            return
        if index == self.size:
            return self.addAtTail(val)
        before = self._before(index)
        before.next = ListNode(val, before.next)
        self.size += 1

    def deleteAtIndex(self, index):
        if index &lt; 0 or index &gt;= self.size:
            return
        before = self._before(index)
        if before.next is self.tail:
            self.tail = before        # deleting the last node
        before.next = before.next.next
        self.size -= 1</code></pre>
<ul>
  <li><code>addAtHead(val)</code> is <code>addAtIndex(0, val)</code>. With the dummy, that needs no branch at all.</li>
  <li>Routing <code>addAtIndex(size, val)</code> through <code>addAtTail</code> means only one place creates a last node, so only one place has to move <code>tail</code> forward.</li>
  <li><code>tail</code> starts as the dummy, so <code>addAtTail</code> on an empty list hangs the node off the dummy, which is exactly where the head belongs.</li>
</ul>

<h3>Level 2: reverse by rewiring</h3>
<pre><code>def reverseBetween(self, left, right):
    before = self._before(left)
    first = before.next              # becomes the last node of the run
    prev, node = None, first
    for _ in range(right - left + 1):
        nxt = node.next
        node.next = prev
        prev, node = node, nxt
    before.next = prev               # prev is the new first node of the run
    first.next = node                # node is whatever came after the run
    if node is None:
        self.tail = first

def reverse(self):
    if self.size &gt; 1:
        self.reverseBetween(0, self.size - 1)</code></pre>
<p>When the loop ends, <code>prev</code> is the old node at <code>right</code>
and <code>node</code> is the one after it. Two assignments stitch the run
back in. If the run reached the end of the list, its old first node is the
new tail. Writing <code>reverse</code> as a call to
<code>reverseBetween</code> keeps the tail update in one place.</p>
<p>Why not copy the values into an array, reverse it and write them back? It
gives the right <code>toList</code>, and it is still the wrong answer in an
interview. It uses O(n) extra memory, and it does not move nodes. Any caller
holding a reference to a node now sees a different value in it. That breaks
an LRU cache whose hash map points at nodes. It is also not the skill the
question is checking.</p>

<h3>Level 3: two pointers and a cut</h3>
<pre><code>def middle(self):
    slow = fast = self.dummy.next
    if slow is None:
        return -1
    while fast and fast.next:
        slow, fast = slow.next, fast.next.next
    return slow.val

def rotate(self, k):
    if self.size &lt; 2:
        return
    k %= self.size
    if k == 0:
        return
    new_tail = self._before(self.size - k)   # node size - k - 1
    new_head = new_tail.next
    self.tail.next = self.dummy.next         # old tail to old head
    self.dummy.next = new_head
    new_tail.next = None
    self.tail = new_tail</code></pre>
<ul>
  <li><code>fast</code> covers two nodes per step, so when it falls off the end <code>slow</code> has covered half. On 6 nodes it stops at index 3, the second middle. Starting <code>fast</code> one node ahead gives the first middle instead.</li>
  <li>Reduce <code>k</code> first. <code>k</code> can be two billion, and stepping that many times around a short list is the classic time limit failure.</li>
  <li>Rotation joins the list into a ring and cuts it somewhere else. Set <code>new_tail.next = None</code> last, or the list stays a ring and <code>toList</code> never ends.</li>
</ul>

<h3>Level 4: rebuild off a second dummy</h3>
<pre><code>def insertionSort(self):
    sorted_front = ListNode()
    node = self.dummy.next
    while node:
        following = node.next
        spot = sorted_front
        while spot.next and spot.next.val &lt;= node.val:
            spot = spot.next
        node.next, spot.next = spot.next, node
        node = following
    self._relink(sorted_front.next)

def deleteDuplicates(self):
    kept = ListNode()
    last = kept
    node = self.dummy.next
    while node:
        run_end = node
        while run_end.next and run_end.next.val == node.val:
            run_end = run_end.next
        if run_end is node:          # a run of one: the value was unique
            last.next = node
            last = node
        node = run_end.next
    last.next = None
    self._relink(kept.next)</code></pre>
<p>A second dummy node gives both methods a fixed place to build the new
chain, the same trick as the first dummy. <code>&lt;=</code> in the insertion
walk puts a node after equal values, which keeps the sort stable. Removing a
whole run is easier than removing copies one by one: find where the run ends,
then keep its node only if the run has length one. <code>_relink</code> hangs
the new chain on the real dummy and recounts <code>size</code> and
<code>tail</code>, the two fields every earlier level relies on.</p>

<h3>Complexity</h3>
<p><code>addAtHead</code> and <code>addAtTail</code> are O(1).
<code>get</code>, <code>addAtIndex</code> and <code>deleteAtIndex</code> are
O(index). <code>reverseBetween</code> is O(right) time and O(1) memory, and
<code>reverse</code>, <code>middle</code>, <code>rotate</code> and
<code>toList</code> are O(n). Memory is one node per value.</p>

<h3>Common traps</h3>
<ul>
  <li>No tail pointer. Every <code>addAtTail</code> walks the list, and the hidden case with 15,000 appends runs out of time.</li>
  <li>A tail pointer that goes stale. Deleting the last node, reversing, and rotating all change which node is last. A stale tail makes the next <code>addAtTail</code> attach to a node that is no longer reachable, and the value silently disappears.</li>
  <li>Special-casing the head without a dummy, and getting one of the cases wrong: deleting the only node, inserting at 0 into an empty list.</li>
  <li>Losing the rest of the list during a reverse by overwriting <code>node.next</code> before saving it.</li>
  <li>Not decrementing <code>size</code> on delete, or incrementing it on an ignored <code>addAtIndex</code>.</li>
  <li>Forgetting <code>k %= size</code> in <code>rotate</code>, or dividing by zero on an empty list.</li>
</ul>

<h3>Follow-ups</h3>
<ul>
  <li><strong>Plus a hash map.</strong> The 2025 report paired this with a hash map from scratch. A chained hash map is an array of these lists: hash the key to a bucket, then search, insert or delete in that bucket's list. Talk through the load factor and resizing when buckets get long.</li>
  <li><strong>Doubly linked.</strong> Add <code>prev</code> pointers and a dummy at each end. <code>get</code> can then walk from whichever end is closer, and removing a node you already hold is O(1). That is the structure inside an LRU cache.</li>
  <li><strong>Cycle detection.</strong> If a bug could leave a ring, Floyd's algorithm (the same fast and slow pointers) finds it in O(n) time and O(1) memory.</li>
  <li><strong>Why storage systems still use lists.</strong> Free block lists, the run of blocks in a file, and the order of entries in a write ahead log are all lists. The question is less about the textbook structure than about whether you can keep a few pointers and a size consistent through every edit.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./microsoft-linked-list.tests.json').then((module) => module.default as TestCase[]),
}
