import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './rippling-task-list.leetcode.json'
import referenceJavaScript from './rippling-task-list.reference.js?raw'
import referencePython from './rippling-task-list.reference.py?raw'
import starterJavaScript from './rippling-task-list.starter.js?raw'
import starterPython from './rippling-task-list.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>A task list arrives as a list of dictionaries, one per task, exported from
a tool that is not careful. A key can be missing, and a value can be
<code>""</code> or <code>None</code> (<code>null</code> in JavaScript). Both
mean the field is not set.</p>
<pre><code>{"id": 3, "description": "Fix login bug", "due_date": "2026-06-05",
 "create_time": "1200", "is_high_priority": "true", "status": None}</code></pre>
<ul>
  <li><code>id</code>: always present. A positive integer, unique in the list.</li>
  <li><code>description</code>: always present. Free text, may contain spaces and punctuation.</li>
  <li><code>due_date</code>: a date written <code>YYYY-MM-DD</code>, or not set: the task has no due date.</li>
  <li><code>create_time</code>: always present. A non-negative integer, or the same number as a string of digits.</li>
  <li><code>is_high_priority</code>: <code>True</code> or <code>False</code>, or the strings <code>"true"</code> or <code>"false"</code>. Not set means not high priority.</li>
  <li><code>assignee</code>: who picked the task up. Not set means nobody has.</li>
  <li><code>status</code>: <code>"pending"</code>, <code>"started"</code> or <code>"completed"</code>. Not set means pending.</li>
  <li><code>parent_id</code>: the id of the task this one belongs to, as a number or a string of digits. Not set means it has no parent.</li>
</ul>
<p>A printed task is one line: a status mark, the id, the description and
the due date in brackets, then <code> !</code> at the end when the task is
high priority. The mark is <code>[ ]</code> for a pending task and
<code>[~]</code> for a started one. A task with no due date prints
<code>(no due date)</code>. Single spaces separate the parts:</p>
<pre><code>[ ] 2 Write spec (due 2026-06-01)
[~] 3 Fix login bug (no due date) !</code></pre>
<p>Each level adds one method to <code>class TaskManager</code> (one function
in JavaScript). Each takes the list of tasks and returns the printed lines in
order.</p>
`

const source = `
<p>The most reported Rippling coding question of 2026. PracHub lists it for
Software Engineer phone screens on July 3, August 17 and September 29, 2026,
and for a senior backend onsite held in July and posted in September 2026.
An SDE-2 candidate in
Bangalore (LeetCode Discuss post 7908132, onsite in March 2026) got a list of
tasks, some depending on others, and first had to print the list in a set
format, with a follow-up about DAGs. A
1point3acres post from October 2026 calls it a phone screen "complex task
scheduler". Several of these rounds allowed an AI assistant, and the reports
agree the problem is not hard: the interviewer's list of conditions is long,
and missing one is how candidates fail.</p>
<p>The candidates' own notes give the fields (id, description, due date,
create time, is_high_priority, assignee, status, an optional parent id), the
order (due date, then high priority, then create time), parents one level
deep with no cycles, and a parent printed before its child. The senior onsite
deduplicated on description and due date, dropped completed tasks and put
every subtask right after its parent. The August report shared the test case
that is level 3's first example: an assigned grandparent hides its child and
grandchild. The candidate warned that code taken straight from the AI
assistant misses that case.</p>
<p>An October 2026 phone screen sent to this site had the tasks as a list of
dictionaries, with keys missing and values left empty, and the candidate said
parsing them was the hard part. That is the shape here. The exact defaults
(which fields can be missing, digit strings, the string
<code>"false"</code>), the print format, the status names, the final tie on
id, what happens under a completed or duplicate parent, and the order of the
filter, the completed check and the dedupe are this problem's choices. Ask
about each of them in the real round.</p>
`

export const ripplingTaskList: Problem = {
  slug: 'rippling-task-list',
  title: 'Task List: Sort, Nest, Filter',
  difficulty: 'Medium',
  budgetMinutes: 45,
  companies: ['rippling'],
  category: 'classic',
  group: 'parsing',
  topics: ['Parsing', 'Sorting', 'Tree', 'DFS'],
  oopFocus: [
    'Write the whole order as one sort key, ties broken down to the id',
    'Decide what is printed first, then build the tree from what is left',
    'Walk a deep tree with an explicit stack, and filter a subtree in one pass',
  ],
  summary:
    "Rippling's most reported 2026 question: print a task list sorted by due date, priority and create time, with duplicates and completed tasks dropped, then nest subtasks under parents, then filter out assigned tasks and everything below them.",
  source,
  description,
  functional: true,
  leetcode,
  padClass: 'TaskManager',
  levels: [
    {
      level: 1,
      minutes: 15,
      title: 'Sort and print',
      goal: 'One comparator, no completed tasks, no duplicates',
      description: 'Print the open tasks in order, each pair of duplicates once.',
      statement: `
<p>Given <code>tasks</code>, return the lines to print, one per task, in
print order.</p>
<ul>
  <li>Completed tasks are not printed.</li>
  <li>Print order: the earlier <code>due_date</code> first, and every task with no due date after every task that has one. On the same due date (or none), high priority tasks come first. Then the smaller <code>create_time</code>, then the smaller <code>id</code>.</li>
  <li><code>create_time</code> and <code>id</code> compare as numbers, so <code>"950"</code> comes before <code>1000</code>.</li>
  <li>Two tasks are duplicates when their <code>description</code> and their <code>due_date</code> are exactly equal, and two tasks with no due date have equal due dates. Case and spaces count. Of a set of duplicates, only the first in print order is printed.</li>
  <li>Completed tasks are set aside before looking for duplicates, so a completed task never hides an open one.</li>
</ul>
<p>In this level no task has a <code>parent_id</code> or an
<code>assignee</code> set.</p>
<p>Write <code>printTasks(tasks)</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>0 &lt;= tasks.length &lt;= 10<sup>4</sup></code></li>
  <li>Every task follows the field rules above. Numbers, as numbers or digit strings, have no leading zeros.</li>
  <li><code>1 &lt;= id &lt;= 10<sup>9</sup></code> and <code>0 &lt;= create_time &lt;= 10<sup>9</sup></code></li>
</ul>
<p><strong>Follow-up:</strong> the interviewer reads your comparator before
running anything. Can you state the whole order as one sort key, and drop
the duplicates in the same pass that prints?</p>
`,
    },
    {
      level: 2,
      minutes: 15,
      title: 'Subtasks',
      goal: 'Print each subtask right after its parent',
      description: 'Nest one level of subtasks under their parents.',
      statement: `
<p>Now a task can be a subtask: its <code>parent_id</code> is the id of
another task. Return the lines to print with every subtask right after its
parent.</p>
<ul>
  <li>Everything from level 1 still holds: completed tasks are not printed, duplicates print once, and print order is the same.</li>
  <li>Top-level tasks print in print order. Right after each one come its printed subtasks, in print order, each line starting with two spaces.</li>
  <li>A subtask prints under its parent even when it would sort before its parent, or before other top-level tasks.</li>
  <li>When a subtask's parent is not printed, because the parent is completed or was dropped as a duplicate, or because <code>parent_id</code> names no task in the list, the subtask prints as a top-level task: no indent, in print order among the other top-level tasks.</li>
  <li>Which of two duplicates prints depends only on print order, wherever the two sit.</li>
</ul>
<p>Write <code>printTaskTree(tasks)</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>0 &lt;= tasks.length &lt;= 10<sup>4</sup></code></li>
  <li>Subtasks are one level deep: a task that has a <code>parent_id</code> is never the parent of another task.</li>
  <li>No task has an <code>assignee</code> set.</li>
</ul>
<p><strong>Follow-up:</strong> a subtask whose parent is not printed has to
land among the top-level tasks in the right place. Can you get that for free
from the order you already sorted in?</p>
`,
    },
    {
      level: 3,
      minutes: 15,
      title: 'Unassigned work',
      goal: 'Any depth, and an assigned task takes its whole subtree with it',
      description: 'Deep trees, and a filter that removes every descendant of an assigned task.',
      statement: `
<p>Now subtasks can have subtasks of their own, to any depth, and the list
shows only the work nobody has picked up. Return the lines to print.</p>
<ul>
  <li>A task whose <code>assignee</code> is set is filtered out, and so is every task below it: its subtasks, their subtasks, and so on to any depth, whatever their own fields say.</li>
  <li>The filter follows <code>parent_id</code> through completed tasks too. A pending task whose parent is completed and whose grandparent is assigned is filtered out.</li>
  <li>Filtered tasks are removed before looking for duplicates, so a filtered task never hides one that is not filtered.</li>
  <li>Every rule from level 2 still holds, at every depth. A task's printed subtasks follow it in print order, each indented two spaces more than the task, and each one's own subtasks come right after it, before its next sibling.</li>
  <li>A task whose parent is not printed for any other reason (completed, a duplicate, or missing) prints at the top level as before, and its own subtasks stay under it.</li>
</ul>
<p>Write <code>printUnassigned(tasks)</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>0 &lt;= tasks.length &lt;= 10<sup>4</sup></code></li>
  <li>Following <code>parent_id</code> from any task never comes back to a task already seen.</li>
  <li>A chain of subtasks can be thousands of tasks deep.</li>
</ul>
<p><strong>Follow-up:</strong> a hidden case is a chain of 1,150 subtasks
with an assigned task near the bottom. A recursive print stops at Python's
limit of about 1,000 frames, and checking every task's ancestors one by one
is <code>O(n x depth)</code>. Can you do both in <code>O(n)</code> without
recursion?</p>
`,
    },
  ],
  hints: [
    'Clean each task once, before any rule: a helper that treats a missing key, "" and None the same, int() on id, parent_id and create_time, and a priority test that is True only for True or "true". After that no other code touches the raw dicts.',
    'One sort key gives the whole order: (no due date, due_date or "", not high priority, create_time, id). A YYYY-MM-DD string already sorts like the date, and the first item sends undated tasks last.',
    'Drop completed tasks, sort, then walk the sorted list with a set of (description, due_date) pairs. The first time a pair shows up, keep the task; after that, skip it.',
    'For nesting, take the ids of the tasks that survived as the printed set. A task whose parent_id is not in that set is a top-level task. Group the rest by parent while walking the sorted list, so every group is already in order.',
    'Print with an explicit stack of (task, depth): pop one, print it with 2 x depth spaces, push its children in reverse so the first child comes off next.',
    'For the filter, build a children map over all tasks, completed ones included, and walk down from every assigned task marking ids. Then run the same pipeline on the tasks that are not marked.',
  ],
  editorial: `
<p>The code is short. The round is about the rules: the interviewer reads a
long list of conditions, and the candidates who failed say they lost one of
them. Write each rule down as you hear it, and turn each into a test.</p>

<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>What is the whole order?</strong> Due date, then high priority, then create time. Ask for the last tie too. Without one, two runs can print the same input differently.</li>
  <li><strong>What can be missing, and what does empty mean?</strong> Here a missing key, <code>""</code> and <code>None</code> all mean not set, and each field has its own default. Ask for each one. "What if there is no due date?" is the question that sets the order.</li>
  <li><strong>How are numbers given?</strong> Here as numbers or digit strings, so create time, id and parent id must become numbers before they are compared.</li>
  <li><strong>What makes two tasks duplicates, and which one stays?</strong> Same description and due date, and the first in print order stays. Ask whether duplicates are judged before or after completed tasks are dropped. The answers differ.</li>
  <li><strong>Where do subtasks go?</strong> Right after the parent, or anywhere after it? The reports have both. This problem nests them.</li>
  <li><strong>What about a subtask whose parent is completed, a duplicate or missing?</strong> Here it moves to the top level. Hiding it is the other reasonable choice.</li>
  <li><strong>Does a filter on a parent reach its descendants?</strong> Yes, at every depth, and through completed tasks.</li>
</ul>

<h3>Clean once, at the door</h3>
<p>Most of the time in this round goes on the data, not the rules. Turn every
raw dict into one clean shape before any rule sees it, and every later line
gets to assume a field is there and typed:</p>
<pre><code>def blank(value):
    return value is None or value == ""

def clean(raw):
    high = raw.get("is_high_priority")
    parent = raw.get("parent_id")
    return {
        "id": int(raw["id"]),
        "description": raw["description"],
        "due": None if blank(raw.get("due_date")) else raw["due_date"],
        "created": int(raw["create_time"]),
        "high": high is True or high == "true",
        "assignee": None if blank(raw.get("assignee")) else raw["assignee"],
        "status": "pending" if blank(raw.get("status")) else raw["status"],
        "parent": None if blank(parent) else int(parent),
    }</code></pre>
<p><code>raw["due_date"]</code> raises on a missing key, and
<code>bool("false")</code> is <code>True</code>. Those two lines are where a
quick solution breaks.</p>

<h3>Level 1: one key, one pass</h3>
<pre><code>MARK = {"pending": "[ ]", "started": "[~]"}

def order_key(task):
    return (task["due"] is None, task["due"] or "",
            not task["high"], task["created"], task["id"])

def line(task, depth):
    due = "due " + task["due"] if task["due"] else "no due date"
    text = ("  " * depth + MARK[task["status"]] + " " + str(task["id"])
            + " " + task["description"] + " (" + due + ")")
    return text + " !" if task["high"] else text

def to_print(tasks, hidden):
    open_tasks = [t for t in tasks
                  if t["status"] != "completed" and t["id"] not in hidden]
    seen, kept = set(), []
    for task in sorted(open_tasks, key=order_key):
        pair = (task["description"], task["due"])
        if pair not in seen:
            seen.add(pair)
            kept.append(task)
    return kept</code></pre>
<p>Sorting first makes the dedupe trivial: the first copy the loop meets is
the one that sorts first, so a set of seen pairs is all it needs. Dedupe
before sorting and you keep whichever copy came first in the input.</p>
<p>In JavaScript the same order is a comparator over the cleaned tasks:
an undated task after a dated one, then the dates as strings, then the
priority flag, then <code>a.created - b.created</code>, then the ids. Clean
with <code>Number()</code> first; <code>"950" &lt; "1000"</code> is false.</p>

<h3>Level 2: decide what prints, then nest</h3>
<p>Run the level 1 pipeline first. The tasks that survive are the printed
set, and the tree is built only from them. A task whose parent is not in the
printed set is a top-level task, which covers a completed parent, a duplicate
parent and a missing one with one test:</p>
<pre><code>def nested(kept):
    printed = {task["id"] for task in kept}
    children = defaultdict(list)
    roots = []
    for task in kept:                     # sorted, so each group is too
        if task["parent"] in printed:
            children[task["parent"]].append(task)
        else:
            roots.append(task)
    out = []
    stack = [(task, 0) for task in reversed(roots)]
    while stack:
        task, depth = stack.pop()
        out.append(line(task, depth))
        stack.extend((child, depth + 1)
                     for child in reversed(children[task["id"]]))
    return out</code></pre>
<p>The parent check only works because <code>clean</code> made
<code>parent_id</code> an int. Left raw, <code>"1" in {1}</code> is false
and every subtask with a string parent id drops to the top level.</p>
<p>One level deep only needs a loop over the roots with an inner loop over
each root's children. The stack version costs the same to write and already
handles level 3's depth.</p>

<h3>Level 3: filter the subtree, then reuse everything</h3>
<p>Mark every assigned task and everything under it, walking down from each
assigned task over a children map built from <em>all</em> tasks. Completed
tasks stay in that map, because the filter has to pass through them. Then call
the same pipeline with the marked ids hidden:</p>
<pre><code>def assigned_subtrees(tasks):
    children = defaultdict(list)
    for task in tasks:
        children[task["parent"]].append(task["id"])
    hidden = set()
    stack = [task["id"] for task in tasks if task["assignee"]]
    while stack:
        task_id = stack.pop()
        if task_id not in hidden:
            hidden.add(task_id)
            stack.extend(children[task_id])
    return hidden</code></pre>
<p>The order of the steps is the part to say out loud: filter, then drop
completed tasks, then dedupe, then nest. Filtering after the dedupe lets an
assigned copy knock out its unassigned twin, and dropping completed tasks
before the filter cuts the path from an assigned grandparent to its
grandchild.</p>

<h3>Complexity</h3>
<ul>
  <li>Every level: <code>O(n log n)</code> for the sort, and <code>O(n)</code> for the dedupe, the filter and the print.</li>
  <li>Checking each task's ancestors one at a time is <code>O(n x depth)</code>, which is <code>O(n<sup>2</sup>)</code> on a chain. Walking down from the assigned tasks visits each task once.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li><code>task["due_date"]</code> on a task that has no such key: a <code>KeyError</code> on the first messy row. Use <code>.get</code>.</li>
  <li><code>if task["is_high_priority"]:</code> treats <code>"false"</code> as high priority.</li>
  <li>Comparing a string <code>parent_id</code> with an int <code>id</code>, so the subtask never finds its parent.</li>
  <li>Sorting with <code>None</code> due dates in the key: Python 3 cannot compare <code>None</code> with a string.</li>
  <li>Comparing <code>create_time</code> or <code>id</code> as strings.</li>
  <li>Sorting high priority the wrong way. In ascending order <code>"false"</code> comes before <code>"true"</code>, and <code>False</code> before <code>True</code>, so a key made of the flag itself puts high priority last.</li>
  <li>No final tie-break, so equal tasks print in input order and the hidden cases fail.</li>
  <li>Deduplicating before dropping completed tasks, so a completed copy hides the open one.</li>
  <li>Checking only the direct parent for an assignee. This is the case the August candidate said AI-written code misses.</li>
  <li>Building the filter from the open tasks only, which loses the path through a completed parent.</li>
  <li>Printing a subtask whose parent is not printed nowhere at all, or at the end of the list instead of in order among the top-level tasks.</li>
  <li>Recursion in Python on a chain over 1,000 deep.</li>
</ul>

<h3>Follow-ups interviewers push</h3>
<ul>
  <li><strong>Parents before children, but not right after them.</strong> Some reports only ask that a parent print before its subtasks. That is a topological sort with a heap: start with the tasks that have no printed parent, pop the smallest by the sort key, and push a task's subtasks once it prints. A subtask then competes with every other ready task.</li>
  <li><strong>Several dependencies per task.</strong> The same heap version with in-degrees (Kahn's algorithm). Ask what a cycle should do: fail, or print what it can and report the rest.</li>
  <li><strong>More filters.</strong> Keep each filter a predicate over one task, combine them, and keep the walk that spreads a hidden parent to its subtree separate from the predicates.</li>
  <li><strong>Live updates.</strong> One task gets an assignee. Only its subtree changes, so walk that subtree instead of the whole list.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./rippling-task-list.tests.json').then((module) => module.default as TestCase[]),
}
