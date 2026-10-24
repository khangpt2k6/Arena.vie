import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './notion-nested-todo-list.leetcode.json'
import referenceJavaScript from './notion-nested-todo-list.reference.js?raw'
import referencePython from './notion-nested-todo-list.reference.py?raw'
import starterJavaScript from './notion-nested-todo-list.starter.js?raw'
import starterPython from './notion-nested-todo-list.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>Build the data model behind a bulleted to-do list, like a Notion page full
of to-do blocks. Items can go in at any position, get ticked and unticked,
and later sit nested under other items. Each level adds to the same class,
<code>TodoList</code>.</p>

<p>Each case is two lines: the operations, then their arguments. The judge
builds the object with the first one and calls the rest in order. The answer
is what each call returned, with <code>null</code> for the constructor and for
a method that returns nothing.</p>
`

const source = `
<p>This is the most reported Notion coding question.
<a href="https://www.interviewdb.io/question/notion/todo-list" target="_blank" rel="noreferrer">InterviewDB</a>
lists "TODO List" with 29 reports, the last on 16 September 2026, tagged
coding and onsite. Its text is locked there. The reports that describe it:</p>
<ul>
  <li>A Software Engineer candidate in San Francisco on
  <a href="https://www.glassdoor.com/Interview/Notion-Labs-Software-Engineer-Interview-Questions-EI_IE3304926.0,11_KO12,29.htm" target="_blank" rel="noreferrer">Glassdoor</a>
  (28 August 2026) had 50 minutes to build a bulleted to-do list that takes
  new items at any position and lets items nest under a bullet. Another
  candidate on the same page (2 September 2026) describes a phone screen on
  list features in a Notion setting.</li>
  <li>A 1point3acres full time SWE phone screen,
  <a href="https://www.1point3acres.com/interview/thread/1179482" target="_blank" rel="noreferrer">April to June 2026</a>,
  is summarized as a nested to-do list where items can be marked done and
  undone. The post itself is behind a login.</li>
  <li>A June 2025
  <a href="https://wildwildtech.substack.com/p/notion-interview-experience-2025" target="_blank" rel="noreferrer">Substack write-up</a>
  of a Software Engineer loop had it in two parts: a checklist with inserts
  anywhere, then nesting. The candidate tracked children by index, and the
  interviewer hinted that there was a simpler way to move around the
  tree.</li>
</ul>
<p>Every one of these is a full time loop. Notion's own
<a href="https://notion.notion.site/Software-Engineer-Intern-8e4b4fe36f6144229acc685b06b5bd26" target="_blank" rel="noreferrer">intern interview guide</a>
(edited August 2026) describes the intern coding interview only as 60
minutes on CodeSignal, writing code to solve a problem, and an intern
reviewer on Glassdoor (September 2025) describes theirs as object oriented
design. The
method names, the ids, the text format of each line and level 3 are this
version's choices. Level 3 is not from a report: it is the Tab and
Shift+Tab that a bulleted list in Notion supports.</p>
`

export const notionNestedTodoList: Problem = {
  slug: 'notion-nested-todo-list',
  title: 'Nested Todo List',
  difficulty: 'Medium',
  budgetMinutes: 40,
  companies: ['notion'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Design', 'Tree', 'Hash map'],
  oopFocus: [
    'Keep a map from id to item, so no call has to search for an item',
    'Give every item its own ordered list of children, with one hidden root on top',
    'Walk the tree with an explicit stack when output order is depth first',
  ],
  summary:
    'A Notion style bulleted to-do list: insert at any position and tick items off, then nest items under items, then move them in and out a level.',
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 15,
      title: 'A checklist',
      goal: 'Insert at a position, tick by id, print the list',
      description: 'A flat list where new items go in anywhere and get ticked off.',
      statement: `
<p>Implement the <code>TodoList</code> class:</p>
<ul>
  <li><code>TodoList()</code> starts an empty list.</li>
  <li><code>int add(String text, int position)</code> inserts a new, unticked item so that it ends up at index <code>position</code> of the list, counting from <code>0</code>. If <code>position</code> is greater than the number of items, the item goes at the end. Returns the new item's id.</li>
  <li><code>void markDone(int id)</code> ticks the item.</li>
  <li><code>void markUndone(int id)</code> unticks the item.</li>
  <li><code>String[] render()</code> returns one line per item, in list order. A line is <code>"[x] "</code> for a ticked item or <code>"[ ] "</code> for an unticked one, followed by the item's text.</li>
</ul>
<p>Ids are <code>1, 2, 3, ...</code> in the order items are created. Ticking a
ticked item, or unticking an unticked one, changes nothing.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>At most <code>3 * 10<sup>4</sup></code> calls per case.</li>
  <li><code>text</code> is 1 to 40 characters: letters, digits, spaces and punctuation, never a line break. Two items may have the same text.</li>
  <li><code>0 &lt;= position &lt;= 10<sup>5</sup></code></li>
  <li><code>markDone</code> and <code>markUndone</code> are only called with the id of an item in the list.</li>
</ul>
<p><strong>Follow-up:</strong> a hidden case adds 2,500 items and then makes
3,000 calls by id, with a 250 ms limit. Scanning the list for the id on
every call is O(n) per call, millions of steps here, and that is what the
case is there to catch. How do you find an item by id in O(1)?</p>
`,
    },
    {
      level: 2,
      minutes: 25,
      title: 'Nesting',
      goal: 'Items under items, depth first output, delete a subtree',
      description: 'Items can sit under other items, and deleting a bullet takes its children with it.',
      statement: `
<p>Items can now be nested. Every item has its own ordered list of children,
and the list from level 1 is the top level. Add two methods:</p>
<ul>
  <li><code>int addChild(int parentId, String text, int position)</code> inserts a new, unticked item at index <code>position</code> of item <code>parentId</code>'s children, or at the end of them if <code>position</code> is greater than their number. Returns the new id. Ids keep counting across <code>add</code> and <code>addChild</code>.</li>
  <li><code>boolean removeItem(int id)</code> deletes the item and everything nested under it, at any depth, and returns <code>true</code>. If there is no item with that id in the list, it changes nothing and returns <code>false</code>. That covers an id never handed out, one already deleted, and one that went away with a deleted ancestor.</li>
</ul>
<p><code>render</code> now lists an item, then everything nested under it in
the same way, then its next sibling. Each line starts with two spaces per
level of nesting: none for a top level item, two for its children, four for
theirs.</p>
<ul>
  <li>Ids are never reused after a delete.</li>
  <li>Ticking or unticking an item never changes the items under it or above it.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>The level 1 constraints hold.</li>
  <li><code>addChild</code> is only called with the id of an item in the list. <code>removeItem</code> may get any id from <code>0</code> to <code>10<sup>5</sup></code>.</li>
  <li>Nesting is at most 500 levels deep.</li>
</ul>
<p><strong>Follow-up:</strong> a hidden case builds a tree of 2,500 items
and then makes 2,500 calls by id, with a 400 ms limit. Walking the tree
from the top to find each id is O(n) per call and runs past it. Does your id
lookup from level 1 still work once items are nested?</p>
`,
    },
    {
      level: 3,
      minutes: 15,
      stretch: true,
      title: 'Indent and outdent',
      goal: 'Move a subtree one level in or out',
      description: 'Move an item in under the item above it, or out next to its parent.',
      statement: `
<p>In Notion, Tab moves a bullet in under the bullet above it and Shift+Tab
moves it back out. Add both. An item always moves together with everything
nested under it, and keeps its tick.</p>
<ul>
  <li><code>boolean indent(int id)</code>: if the item is the first among its siblings, return <code>false</code> and change nothing. Otherwise move it to the end of the children of the sibling just before it, and return <code>true</code>.</li>
  <li><code>boolean outdent(int id)</code>: if the item is at the top level, return <code>false</code> and change nothing. Otherwise take it out of its parent's children and put it right after its parent, among the parent's siblings, and return <code>true</code>. Siblings that came after it stay under the old parent.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>The level 2 constraints hold.</li>
  <li><code>indent</code> and <code>outdent</code> are only called with the id of an item in the list.</li>
</ul>
<p><strong>Follow-up:</strong> how would you add undo for these moves?</p>
`,
    },
  ],
  hints: [
    'Keep a dictionary from id to item. A list alone means scanning for the id on every markDone, and that is the O(n) the first follow-up is about.',
    'Model each item as a node with its text, its tick, its parent and an ordered list of children. A hidden root node whose children are the top level means add is just addChild on the root.',
    'Inserting into a Python list or a JavaScript array at an index past its end already appends: list.insert clamps, and so does splice. Still say out loud that you checked.',
    'render is a depth first walk. Recursion is the natural way to write it; with an explicit stack, push the children in reverse so the first child comes out first.',
    'Deleting an item has to delete its whole subtree from the id map too, or a later removeItem on a child returns true for an item that is gone.',
    'For indent, find the item\'s index among its siblings. The sibling at index - 1 is the new parent, and the item goes to the end of its children. Remember to update the item\'s parent pointer.',
    'For outdent, the grandparent\'s children get the item at the index right after the old parent.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>How are items named?</strong> Here by an id the list hands out. In the real round you may be asked to pick: ids, node references or indexes. Indexes break as soon as something is inserted above, which is why the candidate in the June 2025 report got stuck at the nesting step.</li>
  <li><strong>Where does a position past the end go?</strong> To the end. Ask, since raising an error is just as reasonable.</li>
  <li><strong>Does ticking a parent tick its children?</strong> Not here. In Notion it does not, but an interviewer may add it as a follow-up.</li>
  <li><strong>What does deleting a parent do to its children?</strong> They go too. The other choice, lifting them up a level, is a real product decision worth naming.</li>
  <li><strong>What does a line look like?</strong> Two spaces per level and a box. Pin the exact format down before writing render, because every test reads it.</li>
</ul>

<h3>Level 1: a list plus a map</h3>
<p>The order lives in a list and the lookup lives in a dictionary from id to
item. Both point at the same item object, so ticking through the map shows up
in the list.</p>
<pre><code>class TodoList:
    def __init__(self):
        self.items = []        # in display order
        self.by_id = {}        # id -&gt; item
        self.next_id = 1

    def add(self, text, position):
        item = {"id": self.next_id, "text": text, "done": False}
        self.next_id += 1
        self.items.insert(position, item)   # clamps past the end
        self.by_id[item["id"]] = item
        return item["id"]

    def markDone(self, id):
        self.by_id[id]["done"] = True</code></pre>
<p>Insert is O(n) because the list shifts, and that is fine: a linked list
would make the insert O(1) only after an O(n) walk to the position. Lookup
by id is O(1).</p>

<h3>Level 2: a tree with a hidden root</h3>
<p>Give every item a <code>children</code> list and a <code>parent</code>
pointer, and make the top level the children of one root item that is never
rendered. Then <code>add</code> is <code>addChild</code> on the root, and
nothing else needs a special case. This is the simpler navigation the
interviewer hinted at: keep a reference to the node, not a path of indexes.</p>
<pre><code>def addChild(self, parentId, text, position):
    parent = self.by_id[parentId]
    item = Item(self.next_id, text, parent)
    self.next_id += 1
    parent.children.insert(position, item)
    self.by_id[item.id] = item
    return item.id

def removeItem(self, id):
    item = self.by_id.get(id)
    if item is None:
        return False
    item.parent.children.remove(item)
    stack = [item]
    while stack:                       # forget the whole subtree
        node = stack.pop()
        del self.by_id[node.id]
        stack.extend(node.children)
    return True

def render(self):
    lines = []
    def walk(item, depth):
        for child in item.children:
            box = "[x] " if child.done else "[ ] "
            lines.append("  " * depth + box + child.text)
            walk(child, depth + 1)
    walk(self.root, 0)
    return lines</code></pre>
<ul>
  <li>The recursive <code>render</code> is the clearest version. Python's default recursion limit is 1,000, so at 500 levels it is fine; a list nested thousands deep needs the explicit stack the reference uses.</li>
  <li><code>removeItem</code> is O(size of the subtree) plus O(siblings) to take the item out of its parent's list.</li>
</ul>

<h3>Level 3: re-parenting</h3>
<pre><code>def indent(self, id):
    item = self.by_id[id]
    siblings = item.parent.children
    i = siblings.index(item)
    if i == 0:
        return False
    above = siblings[i - 1]
    del siblings[i]
    above.children.append(item)
    item.parent = above
    return True

def outdent(self, id):
    item = self.by_id[id]
    parent = item.parent
    if parent is self.root:
        return False
    grand = parent.parent
    parent.children.remove(item)
    grand.children.insert(grand.children.index(parent) + 1, item)
    item.parent = grand
    return True</code></pre>
<p>The children move for free because they hang off the item. Both moves
are O(number of siblings) for the index lookups.</p>

<h3>Complexity</h3>
<ul>
  <li><code>markDone</code>, <code>markUndone</code>: O(1).</li>
  <li><code>add</code>, <code>addChild</code>: O(siblings) for the list insert.</li>
  <li><code>removeItem</code>: O(subtree + siblings).</li>
  <li><code>render</code>: O(n) for n items.</li>
  <li><code>indent</code>, <code>outdent</code>: O(siblings).</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Storing items by index. An insert above shifts every index after it.</li>
  <li>Searching the tree for an id on every call instead of keeping the map.</li>
  <li>Deleting an item but leaving its children in the id map, so a later <code>removeItem</code> on a child returns <code>true</code>.</li>
  <li>Reusing ids after a delete, for example with <code>len(items) + 1</code>.</li>
  <li>Forgetting to update the parent pointer after a move, so the next <code>outdent</code> moves the item out of the wrong parent.</li>
  <li>In <code>outdent</code>, appending to the end of the grandparent's children instead of right after the old parent.</li>
</ul>

<h3>Follow-ups the interviewer may reach for</h3>
<ul>
  <li><strong>Undo.</strong> Notion asks undo in other rounds too. Record each change with what reverses it: an insert is undone by a delete at the same place, a delete by re-inserting the saved subtree at its old parent and index, an indent by an outdent. Keep the records on a stack.</li>
  <li><strong>Tick a parent, tick the subtree.</strong> Walk the subtree on <code>markDone</code>. Then ask whether a parent should show as done when all its children are, which needs a count of done children per item kept up to date.</li>
  <li><strong>Move to any position.</strong> <code>move(id, newParentId, position)</code> generalises both moves. Reject a move into the item's own subtree by walking up the parent pointers from the new parent.</li>
  <li><strong>Render only open items.</strong> Skip a ticked item and its subtree, or show ticked items at the bottom of each list.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./notion-nested-todo-list.tests.json').then((module) => module.default as TestCase[]),
}
