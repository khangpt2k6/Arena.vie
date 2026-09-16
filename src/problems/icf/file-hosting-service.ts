import type { Problem, TestCase } from '../types'
import referencePython from './file-hosting-service.reference.py?raw'
import runnerPython from './file-hosting-service.runner.py?raw'
import starterPython from './file-hosting-service.starter.py?raw'

const description = `
<p>Design an in-memory file hosting service. Every file has a unique name and an integer size.</p>
<p>The requirements arrive in four levels, all on the same <code>FileHostingService</code> class. Each level's methods and rules appear once the level before it is cleared.</p>

<h3>Constraints</h3>
<ul>
  <li>Sizes and counts are <code>int</code>. There are no floats and no units, so a size of <code>100</code> is <code>100</code>.</li>
  <li>File names are <code>str</code>. A name is opaque and is never parsed as a path, so <code>'/a/b.txt'</code> is one flat name.</li>
  <li>No method raises. A method that cannot do what was asked says so through its return value.</li>
</ul>
`

export const fileHostingService: Problem = {
  slug: 'file-hosting-service',
  title: 'File Hosting Service',
  difficulty: 'Medium',
  budgetMinutes: 50,
  category: 'icf',
  group: 'simulation',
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
<p>Implement the <code>FileHostingService</code> class:</p>
<pre><code>def add_file(self, name: str, size: int) -> bool
def get_file_size(self, name: str) -> int | None
def delete_file(self, name: str) -> int | None</code></pre>

<h4>Behaviour</h4>
<ul>
  <li><code>add_file(name, size)</code> stores the file and returns <code>True</code>. It returns <code>False</code> when a file already has that name, and the stored size is left as it was.</li>
  <li><code>get_file_size(name)</code> returns the stored size, or <code>None</code> when no file has that name.</li>
  <li><code>delete_file(name)</code> removes the file and returns the size it held, or <code>None</code> when no file has that name.</li>
</ul>
<p><code>add_file</code> reports failure as <code>False</code>. The other two report it as <code>None</code>. Each method returns the failure value its own signature names.</p>
`,
    },
    {
      level: 2,
      title: "Ordered search",
      goal: "Filter by prefix and suffix",
      description: "Query the store with a two key ordering and a result cap.",
      statement: `
<p>This level adds to the <code>FileHostingService</code> class:</p>
<pre><code>def find_files(self, prefix: str, suffix: str) -> list[str]</code></pre>

<h4>Behaviour</h4>
<p><code>find_files(prefix, suffix)</code> returns every file whose name starts with <code>prefix</code> and ends with <code>suffix</code>. No match returns <code>[]</code>.</p>
<p>Each entry is the file's own name with its size appended in brackets. Nothing is added to the name and nothing is stripped from it:</p>
<pre><code>f'{name}({size})'      # a file named 'report.txt' of size 100 gives 'report.txt(100)'
                       # a file named '/data/a.txt' of size 300 gives '/data/a.txt(300)'</code></pre>
<p>An empty <code>prefix</code> matches every name, and so does an empty <code>suffix</code>.</p>

<h4>Ordering</h4>
<ol>
  <li>Size descending.</li>
  <li>Name ascending, between files of equal size.</li>
  <li>At most 10 entries are returned.</li>
</ol>
`,
    },
    {
      level: 3,
      title: "Users and quotas",
      goal: "Capacity accounting and account merges",
      description: "Files gain owners, and owners have a budget.",
      statement: `
<p>This level adds to the <code>FileHostingService</code> class:</p>
<pre><code>def add_user(self, user_id: str, capacity: int) -> int | None
def add_file_by(self, user_id: str, name: str, size: int) -> int | None
def merge_users(self, target_id: str, source_id: str) -> int | None</code></pre>
<p>A user id is a <code>str</code>, and a capacity is an <code>int</code> in the same units as a file size.</p>

<h4>Behaviour</h4>
<ul>
  <li><code>add_user(user_id, capacity)</code> creates the user and returns <code>capacity</code>. It returns <code>None</code> when that id already exists.</li>
  <li><code>add_file_by(user_id, name, size)</code> stores the file against that user and returns the capacity left afterwards. It returns <code>None</code> when the user does not exist, when the name is taken, or when the remaining capacity is smaller than <code>size</code>.</li>
  <li><code>merge_users(target_id, source_id)</code> moves every file from the source to the target, adds the source capacity to the target capacity, then removes the source user. It returns the target's remaining capacity, and <code>None</code> when either id is unknown or the two ids are equal.</li>
</ul>

<h4>Ownership</h4>
<ul>
  <li>A file added through <code>add_file</code> has no owner and counts against nobody's capacity. Owned and unowned files sit in the same store.</li>
  <li><code>delete_file</code> returns the freed space to the file's owner when it has one.</li>
</ul>
`,
    },
    {
      level: 4,
      title: "Backup and restore",
      goal: "Snapshot state and rebuild it",
      description: "Capture a user's files and put them back later.",
      statement: `
<p>This level adds to the <code>FileHostingService</code> class:</p>
<pre><code>def backup_user(self, user_id: str) -> int | None
def restore_user(self, user_id: str) -> int | None</code></pre>

<h4>Behaviour</h4>
<ul>
  <li><code>backup_user(user_id)</code> records the names and sizes of the user's files and returns how many it recorded. A new snapshot replaces the previous one. It returns <code>None</code> when the user does not exist.</li>
  <li><code>restore_user(user_id)</code> deletes the user's current files, re-adds the files in the snapshot, and returns how many it re-added. It returns <code>None</code> when the user does not exist or has no snapshot.</li>
</ul>

<h4>Rules</h4>
<ul>
  <li>A snapshot name that someone else has claimed since is skipped rather than overwritten, so a restore can return less than the <code>backup_user</code> that produced the snapshot did.</li>
  <li>A user backed up while holding no files has a snapshot. Restoring it returns <code>0</code>. A user that was never backed up returns <code>None</code>.</li>
</ul>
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
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Are names paths or opaque strings?</strong> Opaque. Nothing here parses a slash, which removes a whole imaginary feature.</li>
  <li><strong>Do the level 1 files have an owner?</strong> No, and they count against nobody's quota. That coexistence is deliberate.</li>
  <li><strong>Does deleting return quota?</strong> Yes, to whoever owned the file. Ask, because a leak here is invisible until a user mysteriously runs out of space.</li>
  <li><strong>What does merge do to capacity?</strong> It adds. Files move and capacity moves, and forgetting either half is the classic bug.</li>
  <li><strong>What is the difference between never backed up and backed up nothing?</strong> Different return values. This is exactly the kind of detail these assessments plant.</li>
  <li><strong>Can a restore overwrite somebody else's file?</strong> No, it skips the name, so a restore can bring back fewer files than it saved.</li>
</ul>

<h3>How to approach a multi-level assessment</h3>
<ul>
  <li>Read all four levels first. A multi-level simulation is not testing algorithms, it is testing whether your level 1 can survive level 4.</li>
  <li>Write down what each level adds to the model: storage, then a query, then ownership, then a snapshot.</li>
  <li>Pick the representation that the last level needs, then implement the first level with it.</li>
  <li>Keep every level's behaviour reachable. Level 1 cases run again after level 4 is written.</li>
</ul>

<h3>Entities and who owns what</h3>
<table>
  <tr><th>Class</th><th>Owns</th><th>Answers</th></tr>
  <tr><td>File</td><td>name, size, owner</td><td>how big am I, whose quota do I count against</td></tr>
  <tr><td>User</td><td>capacity, used space, file names, one snapshot</td><td>can I fit this, what is left, what did I look like</td></tr>
  <tr><td>FileHostingService</td><td>the name to file index and the users</td><td>the public API and the coordination between the two</td></tr>
</table>

<h3>The most important decision is at level 1</h3>
<ul>
  <li>If level 1 is a plain dict from name to integer, level 3 forces you to rewrite all of it, because a file now needs an owner.</li>
  <li>Creating a File class up front, even with only two fields, turns level 3 into adding one more field.</li>
  <li>The cost of being wrong is not a few lines. It is every call site that assumed the value was an int.</li>
</ul>

<h3>Quota accounting</h3>
<ul>
  <li>Two options: recompute the total on every call, or adjust incrementally.</li>
  <li>Incremental is faster and drifts if many places touch the number.</li>
  <li>The defense is to allow exactly two methods to change it, attach and detach, and to route every path through them.</li>
</ul>

<h3>The code that carries the idea</h3>
<pre><code>def attach(self, file):        # on User, the only place used goes up
    self.file_names.add(file.name)
    self.used += file.size

def detach(self, file):        # the only place it goes down
    self.file_names.discard(file.name)
    self.used -= file.size


def merge_users(self, target_id, source_id):
    for name in sorted(source.file_names):
        file = self._files[name]
        source.detach(file)
        file.owner = target_id     # three moves, and all three are required
        target.attach(file)
    target.capacity += source.capacity
    del self._users[source_id]
    return target.remaining</code></pre>
<ul>
  <li>The merge moves three things: the used space, the owner pointer on each file, and the capacity. Dropping any one of them passes some tests and fails others.</li>
  <li>Iterating <code>sorted(source.file_names)</code> makes the operation deterministic, which matters the moment a quota check could fail midway.</li>
  <li>Restore deletes through the service's own <code>delete_file</code>, so the quota accounting takes care of itself rather than being repeated.</li>
</ul>

<h3>Why restore skips claimed names</h3>
<ul>
  <li>Between the snapshot and the restore, another user may have created a file with the same name.</li>
  <li>Overwriting it would destroy their data, so the spec skips it instead.</li>
  <li>This is exactly the kind of decision these problems slip in to see whether you read carefully, and the return value is designed to expose it.</li>
</ul>

<h3>Complexity</h3>
<ul>
  <li><code>add_file</code>, <code>get_file_size</code>, <code>delete_file</code>: O(1).</li>
  <li><code>find_files</code>: O(n) to filter plus O(m log m) to sort the matches. A trie on names would cut the prefix scan, and the suffix half would still need a second index.</li>
  <li><code>add_file_by</code>: O(1), because the user tracks its own used space rather than recomputing.</li>
  <li><code>merge_users</code>: O(k log k) in the source file count, dominated by the sort.</li>
  <li><code>backup_user</code> and <code>restore_user</code>: O(k) and O(k log k) respectively.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Deleting a file without returning quota to the owner, so users slowly run out of space for no reason.</li>
  <li>Merging accounts and moving files but forgetting the capacity, or forgetting to reassign each file owner.</li>
  <li>Allowing an account to merge with itself, which wipes out all of its files.</li>
  <li>Returning 0 instead of None when there has never been a backup.</li>
  <li>Rebuilding a restore by hand instead of going through delete_file and add, which duplicates the accounting rules.</li>
</ul>

<h3>Follow-ups the interviewer will reach for</h3>
<ul>
  <li><strong>Real paths.</strong> The moment names become paths, this becomes a tree and Composite arrives.</li>
  <li><strong>Multiple backups.</strong> One snapshot per user is a simplification. Keeping several turns it into the point in time restore problem.</li>
  <li><strong>Shared files.</strong> A file with several owners breaks the single owner field and forces a decision about whose quota it counts against.</li>
  <li><strong>Deduplication.</strong> Storing identical content once changes what size even means for a quota.</li>
  <li><strong>Search at scale.</strong> The prefix and suffix query is a full scan. A trie forwards and a trie backwards, intersected, is the standard answer.</li>
</ul>
`,
  classMap: {
    nodes: [
      {
        name: 'FileHostingService',
        owns: [
          'files by name',
          'users by id'
        ],
        answers: [
          'is this name taken',
          'who owns what'
        ]
      },
      {
        name: 'User',
        owns: [
          'its capacity and what it has used',
          'the files it added',
          'one backup'
        ],
        answers: [
          'does this fit in me',
          'what did I hold when I was backed up'
        ]
      },
      {
        name: 'File',
        owns: [
          'its name, size and owner'
        ],
        answers: [
          'how big am I'
        ]
      }
    ],
    edges: [
      {
        from: 'FileHostingService',
        to: 'User',
        label: 'owns n'
      },
      {
        from: 'FileHostingService',
        to: 'File',
        label: 'owns n'
      },
      {
        from: 'User',
        to: 'File',
        label: 'holds n'
      }
    ],
    flows: {
      add_file_by: [
        'FileHostingService',
        'User',
        'File'
      ],
      merge_users: [
        'FileHostingService',
        'User'
      ],
      backup_user: [
        'FileHostingService',
        'User'
      ],
      delete_file: [
        'FileHostingService',
        'File'
      ]
    }
  },
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  loadTests: () =>
    import('./file-hosting-service.tests.json').then((module) => module.default as TestCase[]),
}
