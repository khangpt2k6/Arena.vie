import type { Problem, TestCase } from '../types'
import cases from './file-hosting-service.tests.json'
import referencePython from './file-hosting-service.reference.py?raw'
import runnerPython from './file-hosting-service.runner.py?raw'
import starterPython from './file-hosting-service.starter.py?raw'

const description = `
<p>Build an in memory file hosting service. Every file has a unique name and an integer size.</p>

<h3>Conventions</h3>
<ul>
  <li>A method that cannot do what was asked returns <code>None</code> rather than raising.</li>
  <li>Names are opaque strings. Nothing here parses them as paths.</li>
</ul>

<p>The service grows across four levels, each one adding a concept on top of the last. What you build first has to survive what comes later, which is the whole point of the format.</p>

`

export const fileHostingService: Problem = {
  slug: 'file-hosting-service',
  title: 'File Hosting Service',
  difficulty: 'Medium',
  category: 'icf',
  topics: ['Simulation', 'Quotas', 'Sorting'],
  oopFocus: [
    'Add new concepts without rewriting earlier levels',
    'Keep two indexes in sync',
    'Put quota accounting inside the user class',
  ],
  summary:
    'A file hosting service that grows across four levels, from basic file operations to user quotas, account merges and snapshots.',
  description,
  levels: [
    {
      level: 1,
      title: "File operations",
      goal: "Add, size, delete",
      description: "The storage layer every later level builds on.",
      statement: `
<ul>
  <li><code>add_file(name, size)</code> returns <code>True</code> when the file is added, <code>False</code> when the name is already taken.</li>
  <li><code>get_file_size(name)</code> returns the size, or <code>None</code> when there is no such file.</li>
  <li><code>delete_file(name)</code> removes it and returns the size that was deleted, or <code>None</code> when there is no such file.</li>
</ul>
<p>This looks trivial. Decide now whether a file is a plain integer in a dictionary or an object, because level 3 gives every file an owner.</p>
`,
    },
    {
      level: 2,
      title: "Ordered search",
      goal: "Filter by prefix and suffix",
      description: "Query the store with a two key ordering and a result cap.",
      statement: `
<h4>New method this level</h4>
<pre><code>def find_files(self, prefix: str, suffix: str) -> list[str]</code></pre>
<p><code>find_files(prefix, suffix)</code> returns a list of <code>name(size)</code> strings for every file whose name starts with the prefix and ends with the suffix.</p>
<ul>
  <li>Sort by size descending.</li>
  <li>Break ties by name ascending.</li>
  <li>Return at most the top 10.</li>
</ul>
<p>An empty prefix or an empty suffix matches everything on that side.</p>
`,
    },
    {
      level: 3,
      title: "Users and quotas",
      goal: "Capacity accounting and account merges",
      description: "Files gain owners, and owners have a budget.",
      statement: `
<h4>New methods this level</h4>
<pre><code>def add_user(self, user_id: str, capacity: int) -> int | None
def add_file_by(self, user_id: str, name: str, size: int) -> int | None
def merge_users(self, target_id: str, source_id: str) -> int | None</code></pre>
<ul>
  <li><code>add_user(user_id, capacity)</code> returns the capacity, or <code>None</code> when the user id already exists.</li>
  <li><code>add_file_by(user_id, name, size)</code> returns the remaining capacity after the write. Returns <code>None</code> when the user does not exist, the file name is taken, or the remaining capacity is too small.</li>
  <li><code>merge_users(target_id, source_id)</code> moves every file from the source to the target, adds the source capacity to the target, then deletes the source. Returns the target's remaining capacity. Returns <code>None</code> when either user is missing or the two ids are the same.</li>
</ul>
<p>Files added with <code>add_file</code> at level 1 belong to nobody and count against nobody's quota. Deleting a file has to return its space to whoever owned it.</p>
`,
    },
    {
      level: 4,
      title: "Backup and restore",
      goal: "Snapshot state and rebuild it",
      description: "Capture a user's files and put them back later.",
      statement: `
<h4>New methods this level</h4>
<pre><code>def backup_user(self, user_id: str) -> int | None
def restore_user(self, user_id: str) -> int | None</code></pre>
<ul>
  <li><code>backup_user(user_id)</code> snapshots the user's current file list and returns how many files were captured. Returns <code>None</code> when the user does not exist. A new snapshot replaces the previous one.</li>
  <li><code>restore_user(user_id)</code> deletes the user's current files and rebuilds them from the snapshot. Returns how many files were actually restored. Returns <code>None</code> when the user does not exist or has never been backed up.</li>
</ul>
<p>Any name that someone else has claimed since the snapshot is skipped rather than overwritten, so a restore can bring back fewer files than it saved.</p>
<p>Note the difference between never backed up and backed up an empty list. They return different things.</p>
`,
    },
  ],
  hints: [
    'Let the user class track its own used space and adjust it when files are attached or detached. The service should not recompute a total on every call.',
    'Have each file remember its owner. Then deleting a file returns quota to the right user without scanning every account.',
    'The sort key for search is the pair of negative size and name. One sort handles both levels of ordering.',
    'When restoring, delete the old files through your own delete method. The quota accounting then takes care of itself.',
    'Distinguish never backed up from backed up an empty list. The two cases return different things.',
  ],
  editorial: `
<p>A multi level simulation is not testing algorithms. It is testing whether your level 1 can survive level 4.</p>
<h3>The most important decision is at level 1</h3>
<p>If level 1 is a plain dict from name to integer, level 3 forces you to rewrite all of it, because a file now needs an owner. Creating a <code>File</code> class up front, even with only two fields, turns level 3 into adding one more field.</p>
<h3>Quota accounting</h3>
<p>There are two ways: recompute the total each time, or adjust incrementally. The second is faster but drifts if many places touch the number. The defense is to allow exactly two methods to change it, attach and detach.</p>
<h3>Why restore skips claimed names</h3>
<p>Between the snapshot and the restore, another user may have created a file with the same name. Overwriting it would destroy their data, so the spec skips it instead. This is exactly the kind of decision these problems slip in to see whether you read carefully.</p>
<h3>Common traps</h3>
<ul>
  <li>Deleting a file without returning quota to the owner, so users slowly run out of space for no reason.</li>
  <li>Merging accounts and moving files but forgetting the capacity, or forgetting to reassign each file owner.</li>
  <li>Allowing an account to merge with itself, which wipes out all of its files.</li>
  <li>Returning 0 instead of None when there has never been a backup.</li>
</ul>
`,
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  tests: cases as TestCase[],
}
