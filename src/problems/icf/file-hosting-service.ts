import type { Problem, TestCase } from '../types'
import referencePython from './file-hosting-service.reference.py?raw'
import runnerPython from './file-hosting-service.runner.py?raw'
import starterPython from './file-hosting-service.starter.py?raw'

const description = `
<h3>Objective</h3>
<p>Build an in-memory file hosting service on one class,
<code>FileHostingService</code>. The requirements come in four levels. Each
level adds methods and rules to the same class.</p>

<p>Implement the following class:</p>

<pre><code>class FileHostingService:
    def __init__(self)</code></pre>

<p>Each level lists the methods it adds. The starter also defines a small
<code>File</code> class that holds a file's name and size. Using it is
optional.</p>

<p class="note">Levels 1 to 3 are the core. Level 4 is stretch: interviewers
usually only talk it through. Code it afterwards for extra practice.</p>

<h3>Files</h3>
<ul>
  <li>A file has a name and an integer size.</li>
  <li>No two files have the same name.</li>
  <li>A name is an opaque string. It is never parsed as a path, so <code>"/a/b.txt"</code> is one flat name.</li>
</ul>

<h3>Return values</h3>
<p>No method raises an exception. A method that cannot do what was asked
returns the failure value named in its own section.</p>

<h3>Constraints</h3>
<ul>
  <li>Sizes are <code>int</code>s of <code>0</code> or more.</li>
  <li>File names are non-empty strings without spaces.</li>
</ul>
`

const source = `
<p>This follows the four level format of the 90 minute CodeSignal assessment,
where clearing levels 1 and 2 plus part of level 3 is a typical pass.</p>
<p>Persona's full time online assessment is this kind of task. A 1point3acres
<a href="https://www.1point3acres.com/interview/thread/1065856" target="_blank" rel="noreferrer">guide from May 2024</a>
describes a cloud storage system with file operations, users, backups and
queries; an
<a href="https://www.1point3acres.com/interview/thread/1146446" target="_blank" rel="noreferrer">SDE 2026 tech screen OA</a>
in September 2025 was the same multi-level cloud storage problem; and a
<a href="https://www.1point3acres.com/interview/thread/1182012" target="_blank" rel="noreferrer">July 2026 OA</a>
was a progressive file system in four levels. The bodies are behind a login,
so Persona's exact methods may differ from these.</p>
`

export const fileHostingService: Problem = {
  slug: 'file-hosting-service',
  title: 'File Hosting Service',
  difficulty: 'Medium',
  companies: ['hubspot', 'persona'],
  budgetMinutes: 40,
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
  source,
  levels: [
    {
      level: 1,
      minutes: 10,
      title: "File operations",
      goal: "Add, size, delete",
      description: "The storage layer every later level builds on.",
      statement: `
<h3>Objective</h3>
<p>Add files, read their sizes and delete them.</p>

<p>This level adds:</p>

<pre><code>class FileHostingService:
    def add_file(self, name: str, size: int) -&gt; bool
    def get_file_size(self, name: str) -&gt; int | None
    def delete_file(self, name: str) -&gt; int | None</code></pre>

<h3>FileHostingService.add_file(name, size)</h3>
<p>Store a new file and return <code>True</code>.</p>
<p>Requirements:</p>
<ul>
  <li>Return <code>False</code> if a file with this name already exists. Keep the existing file and its size.</li>
  <li>A size of <code>0</code> is valid.</li>
  <li>After a file is deleted, its name can be used again.</li>
</ul>

<h3>FileHostingService.get_file_size(name)</h3>
<p>Return the size of the file.</p>
<p>Requirements:</p>
<ul>
  <li>Return <code>None</code> if no file has this name.</li>
</ul>

<h3>FileHostingService.delete_file(name)</h3>
<p>Remove the file and return the size it had.</p>
<p>Requirements:</p>
<ul>
  <li>Return <code>None</code> if no file has this name.</li>
</ul>

<h3>Important</h3>
<p>The tests check every return value.</p>
<p>A failed <code>add_file</code> returns <code>False</code>. A failed
<code>get_file_size</code> or <code>delete_file</code> returns
<code>None</code>. A file of size <code>0</code> returns <code>0</code> from
both, not <code>None</code>.</p>

<h3>Example</h3>
<pre><code>service = FileHostingService()

service.add_file("/a/b.txt", 100)      # True
service.add_file("/a/c.txt", 250)      # True
service.add_file("/a/b.txt", 999)      # False
service.get_file_size("/a/b.txt")      # 100
service.get_file_size("/a/zzz.txt")    # None
service.delete_file("/a/c.txt")        # 250
service.delete_file("/a/c.txt")        # None
service.get_file_size("/a/c.txt")      # None</code></pre>
`,
    },
    {
      level: 2,
      minutes: 10,
      title: "Ordered search",
      goal: "Filter by prefix and suffix",
      description: "Query the store with a two key ordering and a result cap.",
      statement: `
<h3>Objective</h3>
<p>Search files by the start and end of their names.</p>

<p>This level adds:</p>

<pre><code>class FileHostingService:
    def find_files(self, prefix: str, suffix: str) -&gt; list[str]</code></pre>

<h3>FileHostingService.find_files(prefix, suffix)</h3>
<p>Return the files whose name starts with <code>prefix</code> and ends with
<code>suffix</code>.</p>
<p>Requirements:</p>
<ul>
  <li>Each entry is the string <code>f"{name}({size})"</code>. A file named <code>"/data/a.txt"</code> of size <code>300</code> gives <code>"/data/a.txt(300)"</code>.</li>
  <li>Sort by size, largest first. Between equal sizes, sort by name in ascending string order.</li>
  <li>Return at most <code>10</code> entries: the first 10 in that order.</li>
  <li>An empty <code>prefix</code> matches every name. An empty <code>suffix</code> matches every name.</li>
  <li>The prefix and the suffix are checked separately, so they may overlap in the name.</li>
  <li>If no file matches, return <code>[]</code>.</li>
</ul>

<h3>Important</h3>
<p>The tests check every return value, including the order of the list.</p>
<p>The list is cut to 10 entries after sorting. Cutting before sorting returns
the wrong files.</p>

<h3>Example</h3>
<pre><code>service = FileHostingService()

service.add_file("/data/a.txt", 300)    # True
service.add_file("/data/b.txt", 100)    # True
service.add_file("/data/c.txt", 300)    # True
service.add_file("/data/d.log", 900)    # True
service.add_file("/other/e.txt", 50)    # True
service.find_files("/data", ".txt")     # ["/data/a.txt(300)", "/data/c.txt(300)", "/data/b.txt(100)"]
service.find_files("/data", "")         # ["/data/d.log(900)", "/data/a.txt(300)", "/data/c.txt(300)", "/data/b.txt(100)"]
service.find_files("", ".log")          # ["/data/d.log(900)"]
service.find_files("/nope", ".txt")     # []</code></pre>
`,
    },
    {
      level: 3,
      minutes: 20,
      title: "Users and quotas",
      goal: "Capacity accounting and account merges",
      description: "Files gain owners, and owners have a budget.",
      statement: `
<h3>Objective</h3>
<p>Add users with a storage capacity, let them own files, and merge two
users.</p>

<p>This level adds:</p>

<pre><code>class FileHostingService:
    def add_user(self, user_id: str, capacity: int) -&gt; int | None
    def add_file_by(self, user_id: str, name: str, size: int) -&gt; int | None
    def merge_users(self, target_id: str, source_id: str) -&gt; int | None</code></pre>

<h3>Users</h3>
<ul>
  <li>A user has a string id and a capacity, in the same units as a file size.</li>
  <li>A user's used space is the total size of the files the user owns. The remaining capacity is <code>capacity - used</code>.</li>
  <li>A file added with <code>add_file</code> has no owner and counts against nobody's capacity.</li>
  <li>Owned and unowned files share one set of names. <code>get_file_size</code> and <code>find_files</code> treat them the same.</li>
  <li><code>delete_file</code> on an owned file frees its size from the owner's used space.</li>
</ul>

<h3>FileHostingService.add_user(user_id, capacity)</h3>
<p>Create a user with no files and return <code>capacity</code>.</p>
<p>Requirements:</p>
<ul>
  <li>Return <code>None</code> if a user with this id exists. Change nothing.</li>
</ul>

<h3>FileHostingService.add_file_by(user_id, name, size)</h3>
<p>Store a new file owned by the user and return the user's remaining capacity
afterwards.</p>
<p>Requirements:</p>
<ul>
  <li>Return <code>None</code> if the user does not exist.</li>
  <li>Return <code>None</code> if a file with this name already exists.</li>
  <li>Return <code>None</code> if the remaining capacity is less than <code>size</code>. A file that fills the capacity exactly is valid and returns <code>0</code>.</li>
  <li>A call that returns <code>None</code> changes nothing.</li>
</ul>

<h3>FileHostingService.merge_users(target_id, source_id)</h3>
<p>Move the source user into the target user and return the target's remaining
capacity afterwards.</p>
<p>Requirements:</p>
<ul>
  <li>Return <code>None</code> if the two ids are the same.</li>
  <li>Return <code>None</code> if either user does not exist.</li>
  <li>Every file of the source becomes owned by the target.</li>
  <li>The source capacity is added to the target capacity.</li>
  <li>The source user is removed. Its id can be used again with <code>add_user</code>.</li>
</ul>

<h3>Constraints</h3>
<ul>
  <li>Capacities are <code>int</code>s of <code>0</code> or more.</li>
  <li>User ids are non-empty strings without spaces.</li>
</ul>

<h3>Important</h3>
<p>The tests check every return value.</p>
<p>A merge moves the source's files as well as its capacity. After the merge,
deleting a file that came from the source frees space on the target.</p>

<h3>Example</h3>
<pre><code>service = FileHostingService()

service.add_user("alice", 400)              # 400
service.add_user("bob", 600)                # 600
service.add_file_by("alice", "a1", 100)     # 300
service.add_file_by("bob", "b1", 200)       # 400
service.add_file_by("bob", "b2", 100)       # 300
service.merge_users("alice", "bob")         # 600
service.merge_users("alice", "bob")         # None
service.merge_users("alice", "alice")       # None
service.add_file_by("alice", "a2", 600)     # 0
service.add_file_by("alice", "a3", 601)     # None</code></pre>
`,
    },
    {
      level: 4,
      minutes: 20,
      stretch: true,
      title: "Backup and restore",
      goal: "Snapshot state and rebuild it",
      description: "Capture a user's files and put them back later.",
      statement: `
<h3>Objective</h3>
<p>Back up a user's files and restore them later.</p>

<p>This level adds:</p>

<pre><code>class FileHostingService:
    def backup_user(self, user_id: str) -&gt; int | None
    def restore_user(self, user_id: str) -&gt; int | None</code></pre>

<h3>Backups</h3>
<ul>
  <li>A user has at most one backup. It records the name and size of each file the user owned when it was taken.</li>
  <li>A backup of a user with no files is still a backup. It holds no files.</li>
  <li>A backup belongs to its user. A merge does not change the target's backup. The source's backup is removed with the source user.</li>
</ul>

<h3>FileHostingService.backup_user(user_id)</h3>
<p>Record a backup of the user's files and return the number of files
recorded.</p>
<p>Requirements:</p>
<ul>
  <li>Return <code>None</code> if the user does not exist.</li>
  <li>A new backup replaces the user's earlier backup.</li>
</ul>

<h3>FileHostingService.restore_user(user_id)</h3>
<p>Replace the user's files with the files in the backup and return the number
of files restored.</p>
<p>Requirements:</p>
<ul>
  <li>Return <code>None</code> if the user does not exist.</li>
  <li>Return <code>None</code> if the user has never been backed up. Change nothing.</li>
  <li>First delete every file the user owns now. This frees their space.</li>
  <li>Then add each file in the backup with its recorded size, owned by the user.</li>
  <li>Skip a backed up file whose name is now used by another file. That file stays as it is, and the skipped file is not counted.</li>
  <li>The backup is kept. The user can be restored from it again.</li>
</ul>

<h3>Important</h3>
<p>The tests check every return value.</p>
<p>A restore removes the files the user added after the backup. Restoring the
backed up files on top of the current ones leaves those files in place and
uses the wrong amount of capacity.</p>

<h3>Example</h3>
<pre><code>service = FileHostingService()

service.add_user("alice", 500)              # 500
service.add_file_by("alice", "f1", 100)     # 400
service.add_file_by("alice", "f2", 100)     # 300
service.backup_user("alice")                # 2
service.add_file_by("alice", "f3", 100)     # 200
service.delete_file("f1")                   # 100
service.restore_user("alice")               # 2
service.get_file_size("f1")                 # 100
service.get_file_size("f3")                 # None
service.add_file_by("alice", "f4", 200)     # 100</code></pre>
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
