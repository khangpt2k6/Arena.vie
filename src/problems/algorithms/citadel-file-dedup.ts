import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './citadel-file-dedup.leetcode.json'
import referenceJavaScript from './citadel-file-dedup.reference.js?raw'
import referencePython from './citadel-file-dedup.reference.py?raw'
import starterJavaScript from './citadel-file-dedup.starter.js?raw'
import starterPython from './citadel-file-dedup.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>A file system often holds many files with identical contents: the same
log line under two names, the same image in two folders. Storing each copy
separately wastes space. Implement the <code>FileSystem</code> class, an
in-memory file store that keeps identical contents only once. Each level
adds to the same class.</p>
<p>Each test case is two lines: the operations, then their arguments. The
judge builds the object with the first operation and calls the rest in
order. The expected answer is the list of return values, with
<code>null</code> for the constructor and for methods that return
nothing.</p>
`

const source = `
<p>Reported from a first round Citadel software engineer intern interview in
September 2026, for a summer 2027 internship, with an interviewer from the
hedge fund side
(<a href="https://prachub.com/interview-experiences/citadel-intern-software-engineer-interview-experience-file-deduplication-size-checks-and-reference-counts" target="_blank" rel="noreferrer">PracHub interview experience</a>,
published 10 September 2026). The round opened as a design question: two
paths hold the same text, how do you save the space? Then the interviewer
said that hashing every write is too expensive and asked for something
cheaper, and the candidate answered with a size check before any hash. After
that the candidate was handed a <code>FileSystem</code> class skeleton and a
mock hash function, and wrote the write and the read method in Python. The
round ended with a spoken follow-up on what changes once files can be
removed.</p>
<p>Level 1 is the coded part of that round. The report names the class and
the two methods and gives no limits. Filled in here:
<code>storedBytes</code>, which is how the judge can see that contents are
shared, the answer for a path with no file, the rule that level 1 writes
each path once, and all limits and examples. Level 2 turns the spoken
follow-up into code and is marked stretch for that reason. The cost of
hashing cannot be judged here, so the size check stays a discussion point in
the editorial.</p>
`

export const citadelFileDedup: Problem = {
  slug: 'citadel-file-dedup',
  title: 'File System That Stores Each Content Once',
  difficulty: 'Medium',
  budgetMinutes: 30,
  companies: ['citadel'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Design', 'Hash map', 'Reference counting'],
  oopFocus: [
    'Separate the name from the content: a path points at a stored block, it does not own the data',
    'Count the paths on each block so the block is freed with its last path and never earlier',
    'Check the cheap thing first: only contents of the same length can be equal',
  ],
  summary:
    'An in-memory file store where identical contents are kept once: write and read with a running byte count, then overwrite and delete with reference counts.',
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 25,
      title: 'Write, read, share',
      goal: 'Paths point at contents, and equal contents are kept once',
      description: 'Write and read files, and report how many bytes are really stored.',
      statement: `
<p>Implement the following methods in the <code>FileSystem</code> class:</p>
<ul>
  <li><code>FileSystem()</code>: start with no files.</li>
  <li><code>void writeFile(string path, string data)</code>: create the file <code>path</code> with contents <code>data</code>. If another file already holds exactly the same contents, do not store them again: both paths share the one copy.</li>
  <li><code>string readFile(string path)</code>: return the contents of <code>path</code>, or <code>""</code> if there is no such file.</li>
  <li><code>int storedBytes()</code>: return the total length of the contents that are kept, counting each distinct content once, however many paths share it.</li>
</ul>
<p>Contents are compared exactly. <code>"Draft"</code> and
<code>"draft"</code> are different contents, and so are <code>"a b"</code>
and <code>"a b "</code>. A path is just a name: <code>/a/b</code> and
<code>/a/b/c</code> are unrelated files, and there are no directories to
create.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>path</code> is 1 to 30 characters: letters, digits, <code>/</code> and <code>.</code>.</li>
  <li><code>data</code> is 1 to 100 characters: letters, digits and spaces.</li>
  <li>Each path is written at most once.</li>
  <li>At most 1000 calls in total.</li>
</ul>
<p><strong>Follow-up:</strong> to find a duplicate, a real file system
hashes the contents, and hashing a large file on every write is expensive.
What can you check first so that most writes never hash anything?</p>
`,
    },
    {
      level: 2,
      minutes: 15,
      stretch: true,
      title: 'Overwrite and delete',
      goal: 'A content lives exactly as long as some path uses it',
      description: 'Paths can be rewritten and removed, and unused contents are freed.',
      statement: `
<p>Files now change and go away. All level 1 methods still apply, with one
rule changed and one method added.</p>
<ul>
  <li><code>void writeFile(string path, string data)</code>: if <code>path</code> already exists, its contents are replaced by <code>data</code>. Other paths that shared the old contents keep them.</li>
  <li><code>boolean deleteFile(string path)</code>: remove the file <code>path</code>. Return <code>true</code> if it existed and <code>false</code> if not.</li>
</ul>
<p>A content is kept for as long as at least one path holds it. When the
last such path is overwritten or deleted, the content is freed and
<code>storedBytes</code> goes down by its length. If the same data is
written again later, it is stored again.</p>
<p><strong>Why this is harder:</strong> in level 1 it works to store the
data under the first path that wrote it and make every later duplicate
point at that path. Now the first path can be deleted or overwritten while
the others still need the old data. The data has to live somewhere that no
single path owns.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>path</code> and <code>data</code> are as in level 1.</li>
  <li>At most 4000 calls in total.</li>
</ul>
<p><strong>Follow-up:</strong> a hidden case makes 3,200 calls over 900
paths and asks for the byte count all the time. Can every call run in O(1)
on average, apart from reading the data itself?</p>
`,
    },
  ],
  hints: [
    'Level 1: keep two maps. One from path to a stored content, one from content to its stored copy. A write looks the content up first and only stores it when it is new.',
    'Do not recompute the byte count by walking the files. Keep a running total: add the length when a content is stored for the first time, and nothing when a duplicate arrives.',
    'For the follow-up on hashing: two contents can only be equal if they have the same length, and the length is free. Index the stored contents by length and only hash a write when its length is already there.',
    'Level 2: give each stored content a count of the paths that use it. Writing a duplicate adds one. Deleting a path, or overwriting it, takes one off the content it used to hold.',
    'When a count reaches zero, remove the content from the lookup and subtract its length from the running total. Overwrite is then just "release the old content, then write as in level 1".',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>What counts as identical?</strong> The exact same characters. Case and spaces matter.</li>
  <li><strong>Can a path be written twice, and can files be deleted?</strong> Not in level 1, yes in level 2. Ask early, because the answer decides whether a duplicate may simply point at the first path.</li>
  <li><strong>What does reading a missing path return?</strong> An empty string here. In an interview, say what you chose.</li>
  <li><strong>How big are the files?</strong> If they are large, the cost that matters is hashing the contents, not the map lookups.</li>
</ul>

<h3>Level 1: a path is a pointer</h3>
<p>The idea the interviewer is looking for is that a file name and a file's
bytes are two separate things. Store each distinct content once and let
paths refer to it:</p>
<pre><code>class FileSystem:
    def __init__(self):
        self.content_of = {}   # path -&gt; data
        self.known = set()     # every distinct content stored
        self.stored = 0

    def writeFile(self, path, data):
        if data not in self.known:
            self.known.add(data)
            self.stored += len(data)
        self.content_of[path] = data

    def readFile(self, path):
        return self.content_of.get(path, "")

    def storedBytes(self):
        return self.stored</code></pre>
<p>In Python two equal strings in a dictionary may or may not be the same
object, so in an interview say what the model stands for: the set is the
disk, and each path holds a reference to an entry in it.</p>

<h3>The hashing follow-up</h3>
<p>Looking a content up in a set hashes all of it. For a 2 GB file that is
the expensive step, and it happens on every write even when nothing matches.
Two contents of different lengths can never be equal, and the length costs
nothing. So index the stored contents by length first:</p>
<pre><code>by_size = {}    # length -&gt; {hash: stored content}

same_size = by_size.get(len(data))
if not same_size:
    store(data)                 # no hash at all
else:
    look up hash(data) in same_size</code></pre>
<p>The hash of the first content of each length can be computed late, the
first time a second content of that length shows up. Real systems go one
step further and compare a hash of the first few kilobytes before hashing
the whole file. A matching hash is also not proof: compare the bytes, or
accept the risk and say so.</p>

<h3>Level 2: reference counts</h3>
<p>Once paths can be deleted or rewritten, "the second path points at the
first path" breaks: delete the first path and the data is gone for everyone,
or keep it and you no longer know when it can be freed. Give the content its
own home and count who uses it:</p>
<pre><code>def _release(self, path):
    block = self.block_of.pop(path)
    block.paths -= 1
    if block.paths == 0:
        del self.by_size[len(block.data)][block.data]
        self.stored -= len(block.data)

def writeFile(self, path, data):
    if path in self.block_of:
        self._release(path)
    ...find or create the block as in level 1...
    block.paths += 1
    self.block_of[path] = block

def deleteFile(self, path):
    if path not in self.block_of:
        return False
    self._release(path)
    return True</code></pre>
<p>This is how hard links work on a Unix file system: the inode holds the
data and a link count, directory entries only name it, and the blocks are
freed when the count reaches zero. Every call is O(1) on average plus the
cost of reading the data once.</p>

<h3>Common traps</h3>
<ul>
  <li>Recomputing <code>storedBytes</code> by collecting every file's content into a set on each call. It passes level 1 and is O(files) per call.</li>
  <li>Overwriting a path without releasing its old content, so the count never drops and the bytes leak.</li>
  <li>Overwriting a file with the data it already holds: release first, then write. Done in that order it needs no special case.</li>
  <li>Freeing a content when its first writer is deleted, although other paths still share it.</li>
  <li>Keeping a freed content in the lookup, so a later write of the same data is counted as stored without adding its bytes back.</li>
</ul>

<h3>Follow-ups the interviewer may reach for</h3>
<ul>
  <li><strong>Appending to a shared file.</strong> Copy on write: the path gets its own new content and leaves the shared one.</li>
  <li><strong>Large files that differ in a few places.</strong> Deduplicate fixed size or content defined chunks instead of whole files, with a count per chunk.</li>
  <li><strong>Many threads.</strong> The find-or-create step and the count update must be atomic per content, or two writers store the same data twice.</li>
  <li><strong>Crash safety.</strong> Counts must be rebuilt or journaled, since a count that is too low frees data that is still in use.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./citadel-file-dedup.tests.json').then((module) => module.default as TestCase[]),
}
