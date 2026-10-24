import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './microsoft-file-system.leetcode.json'
import referenceJavaScript from './microsoft-file-system.reference.js?raw'
import referencePython from './microsoft-file-system.reference.py?raw'
import starterJavaScript from './microsoft-file-system.starter.js?raw'
import starterPython from './microsoft-file-system.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>Build an in-memory file system, <code>FileSystem</code>. It holds
directories and files under one root, <code>"/"</code>, and every path is
absolute. Each level adds to the same class.</p>

<p>Each case is two lines: the operations, then their arguments. The judge
builds the object with the first one and calls the rest in order. The answer
is what each call returned, with <code>null</code> for the constructor and for
a method that returns nothing.</p>
`

const source = `
<p>A LeetCode Discuss report from 29 May 2026
(<a href="https://leetcode.com/discuss/post/8300781/" target="_blank" rel="noreferrer">post 8300781</a>)
covers a March 2026 loop with the Azure Storage org. A Principal Engineer
asked the candidate to design a file system, and said he picked it because
this is the Storage org. He skipped scale and CAP and asked about the basics
instead: how a file sits on disk, and how free blocks are tracked. That report
is for a senior role, not an intern one.</p>
<p>Level 1 is LeetCode 588, Design In-Memory File System, the usual coding
form of that question. Levels 2 and 3 (remove, disk usage, move) are this
version's choice of follow-ups. The editorial covers the on-disk side the
interviewer probed. Ask in the real round whether paths can be relative,
whether removing a directory removes everything inside it, and whether a move may
replace a file that is already there.</p>
<p>Adobe asks it too. The
<a href="https://www.1point3acres.com/interview/problems/company/adobe" target="_blank" rel="noreferrer">1point3acres Adobe bank</a>
has an in-memory file system with mkdir, ls and delete as an onsite coding
question, dated 11 October 2026, with no level given, and
<a href="https://prachub.com/interview-questions/traverse-a-path-and-print-directory-tree" target="_blank" rel="noreferrer">PracHub</a>
lists an Adobe question that walks a path and prints the directory tree.</p>
`

export const microsoftFileSystem: Problem = {
  slug: 'microsoft-file-system',
  title: 'In-Memory File System',
  difficulty: 'Medium',
  budgetMinutes: 35,
  companies: ['microsoft', 'adobe'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Design', 'Trie', 'Hash map', 'Tree'],
  oopFocus: [
    'Store the tree as nodes with a child map, so a call walks one path instead of scanning every path',
    'Tell files from directories by a flag on the node, not by guessing from the name',
    'Remove and move by relinking one node, so a subtree of any size costs the same',
  ],
  summary:
    'LeetCode 588 with Azure Storage follow-ups: ls, mkdir, append and read files, then remove recursively, measure disk usage, and move a subtree by relinking one node.',
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 20,
      title: 'Directories and files',
      goal: 'A tree of nodes, one path walk per call',
      description: 'List a directory, make directories, append to a file and read it back.',
      statement: `
<p>Implement the <code>FileSystem</code> class. The constructor,
<code>FileSystem()</code>, starts with nothing but the root directory,
<code>"/"</code>.</p>
<p>Two methods write:</p>
<ul>
  <li><code>void mkdir(string path)</code> creates the directory <code>path</code>, along with any directory above it that is missing. On a directory that is already there it does nothing.</li>
  <li><code>void addContentToFile(string filePath, string content)</code> writes <code>content</code> at the end of the file. A file that is not there yet counts as empty, so the first call creates it holding exactly <code>content</code>, plus any directory above it that is missing.</li>
</ul>
<p>Two methods read:</p>
<ul>
  <li><code>string readContentFromFile(string filePath)</code> returns the whole content of the file.</li>
  <li><code>List&lt;string&gt; ls(string path)</code> lists what is at <code>path</code>. For a directory, that is the name of everything directly inside it, files and directories together, sorted as plain strings. For a file, it is a list with one entry: the file's own name.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>Paths are absolute: <code>"/"</code> followed by names joined with <code>"/"</code>, with no <code>"/"</code> at the end. The root is just <code>"/"</code>.</li>
  <li>A name is 1 to 10 lowercase letters and digits. Sorting compares names as plain strings, so <code>"a10"</code> comes before <code>"a2"</code>.</li>
  <li>Every path given to <code>ls</code> exists, and every path given to <code>readContentFromFile</code> is an existing file.</li>
  <li>No call ever asks for a directory and a file at the same path, or puts anything under a file.</li>
  <li><code>content</code> is up to 50 characters, possibly none: letters, digits, spaces and punctuation.</li>
  <li>At most <code>1.2 * 10<sup>4</sup></code> calls per case.</li>
</ul>
<p><strong>Follow-up:</strong> a hidden case writes 6,000 files under
directories up to six levels deep, then makes 3,000 <code>ls</code> and
3,000 reads, with a 400 ms limit. Keeping one flat map from full path to
content gives right answers, but then every <code>ls</code> has to scan every
path for the ones under it. Can you make each call cost the length of its
path, plus sorting the names for <code>ls</code>?</p>
`,
    },
    {
      level: 2,
      minutes: 15,
      title: 'Remove and disk usage',
      goal: 'Unlink a subtree, then add up a subtree',
      description: 'Remove a file or a whole directory, and report how much content sits under a path.',
      statement: `
<p>Add two methods:</p>
<ul>
  <li><code>boolean rm(string path)</code> removes the file or directory at <code>path</code>. A directory goes with everything inside it. Returns <code>true</code> if something was removed, and <code>false</code> if nothing was at <code>path</code>.</li>
  <li><code>int du(string path)</code> returns the total length of the content of every file at or under <code>path</code>: the file's own length for a file, the sum over everything inside for a directory, and <code>0</code> for a directory with no files. Returns <code>-1</code> if nothing is at <code>path</code>.</li>
</ul>
<p>After a remove, the path is free again. It can be made again as either a
file or a directory.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>The level 1 constraints hold, except that <code>rm</code> and <code>du</code> may get a path that does not exist, including one that runs through a file.</li>
  <li><code>rm</code> is never called on <code>"/"</code>.</li>
</ul>
<p><strong>Follow-up:</strong> <code>du</code> here walks the whole
subtree. How would you make <code>du</code> O(depth), and what would each
write then have to update?</p>
`,
    },
    {
      level: 3,
      minutes: 10,
      stretch: true,
      title: 'Move',
      goal: 'Rename by relinking one node',
      description: 'Move or rename a file or directory, refusing the moves that would break the tree.',
      statement: `
<p>Add one method:</p>
<ul>
  <li><code>boolean mv(string src, string dst)</code> moves the file or directory at <code>src</code> so that it lives at <code>dst</code>, taking everything inside it along. The last name of <code>dst</code> becomes its new name, so a move within one directory is a rename. Returns <code>true</code> if it moved.</li>
</ul>
<p>Nothing changes and <code>mv</code> returns <code>false</code> when:</p>
<ul>
  <li>nothing is at <code>src</code>;</li>
  <li>the directory that should hold <code>dst</code> does not exist, or is a file;</li>
  <li>something is already at <code>dst</code> (a move never overwrites, and moving a path onto itself counts);</li>
  <li><code>dst</code> is inside <code>src</code>, since a directory cannot move into itself.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>The level 2 constraints hold. Neither <code>src</code> nor <code>dst</code> is ever <code>"/"</code>.</li>
</ul>
<p><strong>Follow-up:</strong> in a storage service with a flat namespace,
where <code>"a/b/f"</code> is just a key, what does renaming the directory
<code>a</code> cost?</p>
`,
    },
  ],
  hints: [
    'Make every directory and file a node. A directory node keeps a map from child name to child node, and a file node keeps its content. Split a path on "/" and drop the empty pieces, so "/" is the empty list.',
    'Write one helper that walks a list of names from the root, creating missing directories on the way. mkdir is that helper, and addContentToFile is that helper on all but the last name, then a file node for the last one.',
    'ls on a file returns [its own name], the last piece of the path. ls on a directory returns its child names, sorted.',
    'rm finds the parent and deletes one key from its child map. The subtree hangs off that one entry, so it is gone with it. Check that the parent exists and is not a file before you look inside it.',
    'du is a walk over the subtree that adds up file lengths. mv finds both parents, checks the four failure cases, then moves one entry from one child map to the other. Compare dst with src name by name for the "inside itself" check, since "/ab" starts with the text "/a" but is not inside it.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Are paths always absolute and well formed?</strong> Here yes. In the real round ask about <code>"."</code>, <code>".."</code>, double slashes and a trailing slash, and say you will normalise them in one place if they can occur.</li>
  <li><strong>What does <code>ls</code> on a file return?</strong> A list with the file's own name, as on LeetCode 588 and like the shell.</li>
  <li><strong>Does <code>addContentToFile</code> make missing directories?</strong> Here yes. Real <code>open</code> fails with "no such directory" instead, so it is worth asking.</li>
  <li><strong>Is <code>rm</code> recursive?</strong> Here yes, like <code>rm -r</code>.</li>
  <li><strong>May <code>mv</code> overwrite?</strong> Not here. POSIX <code>rename</code> replaces a file at the target, so this is a real choice to agree on.</li>
</ul>

<h3>A tree of nodes</h3>
<p>The tempting design is one flat map from full path to content. Reads and
writes are then one lookup, but <code>ls</code> has to scan every path for the
ones directly under it, and <code>rm</code> of a directory has to find every
path that starts with it. A tree puts each answer one walk away.</p>
<pre><code>class Node:
    def __init__(self, is_file=False):
        self.is_file = is_file
        self.children = {}   # name -&gt; Node, empty for a file
        self.content = []    # pieces, joined on read

def split(path):
    return [name for name in path.split("/") if name]

class FileSystem:
    def __init__(self):
        self.root = Node()

    def _walk(self, names):
        node = self.root
        for name in names:
            if name not in node.children:
                node.children[name] = Node()
            node = node.children[name]
        return node

    def ls(self, path):
        node = self._walk(split(path))     # the path exists, so nothing is made
        if node.is_file:
            return [split(path)[-1]]
        return sorted(node.children)

    def mkdir(self, path):
        self._walk(split(path))

    def addContentToFile(self, filePath, content):
        names = split(filePath)
        parent = self._walk(names[:-1])
        if names[-1] not in parent.children:
            parent.children[names[-1]] = Node(is_file=True)
        parent.children[names[-1]].content.append(content)

    def readContentFromFile(self, filePath):
        node = self._walk(split(filePath))
        node.content = ["".join(node.content)]
        return node.content[0]</code></pre>
<ul>
  <li>The content is a list of pieces joined on read. Adding to a string with <code>+=</code> copies it every time, which is quadratic over a long run of small appends.</li>
  <li>A flag on the node tells a file from a directory. A name like <code>"notes.txt"</code> says nothing about which one it is.</li>
  <li>Sorting happens in <code>ls</code>, not on insert. If <code>ls</code> were the hot call, a sorted container per directory would move that cost to the writes.</li>
</ul>

<h3>Level 2: unlink, then sum</h3>
<pre><code>def _find(self, names):           # no creating on the way
    node = self.root
    for name in names:
        if node.is_file or name not in node.children:
            return None
        node = node.children[name]
    return node

def rm(self, path):
    names = split(path)
    parent = self._find(names[:-1])
    if parent is None or parent.is_file or names[-1] not in parent.children:
        return False
    del parent.children[names[-1]]
    return True

def du(self, path):
    node = self._find(split(path))
    if node is None:
        return -1
    total, stack = 0, [node]
    while stack:
        current = stack.pop()
        if current.is_file:
            total += sum(len(piece) for piece in current.content)
        stack.extend(current.children.values())
    return total</code></pre>
<p>Level 2 needs a lookup that does not create anything, since
<code>rm</code> and <code>du</code> may get paths that do not exist. Using
<code>_walk</code> there would make the directories you are asking about. The
stack keeps <code>du</code> safe on a deep tree, where recursion could hit the
Python limit.</p>

<h3>Level 3: move one pointer</h3>
<pre><code>def mv(self, src, dst):
    source, target = split(src), split(dst)
    if target[:len(source)] == source:          # into itself, or onto itself
        return False
    src_parent = self._find(source[:-1])
    if src_parent is None or src_parent.is_file or source[-1] not in src_parent.children:
        return False
    dst_parent = self._find(target[:-1])
    if dst_parent is None or dst_parent.is_file or target[-1] in dst_parent.children:
        return False
    dst_parent.children[target[-1]] = src_parent.children.pop(source[-1])
    return True</code></pre>
<p>Compare names, not strings, for "inside itself". <code>"/ab"</code> starts
with the text <code>"/a"</code>, and moving <code>/a</code> to
<code>/ab</code> is fine. Do every check before changing anything, so a move
that fails leaves the tree as it was.</p>

<h3>Complexity</h3>
<p>For a path of depth d: <code>mkdir</code>, <code>addContentToFile</code>,
<code>rm</code> and <code>mv</code> are O(d) plus the length of the content
they append. <code>readContentFromFile</code> is O(d + size of the file).
<code>ls</code> is O(d + k log k) for k names in the directory.
<code>du</code> is O(d + the size of the subtree).</p>

<h3>What the Storage interviewer was after: the same tree on disk</h3>
<ul>
  <li><strong>Inodes.</strong> A real file system keeps one inode per file or directory: size, owner, times, and pointers to the data blocks. The name is not in the inode. That is why a rename does not touch the file's data.</li>
  <li><strong>Directories are files too.</strong> A directory's data blocks hold entries of (name, inode number). That is the child map here, written to disk. <code>ls</code> reads those entries, and <code>mv</code> removes an entry from one directory and adds it to another.</li>
  <li><strong>Block pointers.</strong> An inode has a few direct pointers, then single, double and triple indirect blocks, so small files are cheap and large files still fit. ext4 and NTFS store runs of blocks (extents) instead, one entry per contiguous run.</li>
  <li><strong>Free space.</strong> A bitmap with one bit per block marks which blocks are in use. Allocation searches it for zero bits, ideally a run of them so the file stays contiguous. The <code>microsoft-block-allocator</code> problem is exactly that part.</li>
  <li><strong>Crash safety.</strong> One <code>mv</code> touches two directory blocks and maybe an inode. A journal (write-ahead log) records the change first, so a crash in the middle never leaves the file in neither directory or both.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>A flat map of full paths. It works, and <code>ls</code> and <code>rm</code> on a directory become scans of every path. The hidden case runs out of time with it.</li>
  <li>Using the creating walk for lookups in level 2. <code>du("/nope")</code> then makes <code>/nope</code> and returns <code>0</code> instead of <code>-1</code>.</li>
  <li>Not checking for a file in the middle of a path. <code>rm("/f/inside")</code> on a file <code>/f</code> must return <code>false</code>, not look inside the file's empty child map and crash or succeed.</li>
  <li>Returning the full path from <code>ls</code> on a file. It returns the name only.</li>
  <li>A string prefix test for "inside itself", which rejects <code>mv("/a", "/ab")</code>.</li>
  <li>Detaching the source before checking the target, so a failed <code>mv</code> loses the subtree.</li>
  <li>Sorting with a locale aware compare in JavaScript. <code>localeCompare</code> can order <code>"B"</code> and <code>"a"</code> differently from plain code point order. Use <code>&lt;</code> and <code>&gt;</code>.</li>
</ul>

<h3>Follow-ups</h3>
<ul>
  <li><strong>Fast <code>du</code>.</strong> Keep a size on every directory node. An append of n characters adds n to every directory on the path, which the write walks anyway. <code>rm</code> subtracts the removed size along the parent's path, and <code>mv</code> subtracts on the old path and adds on the new one. <code>du</code> is then O(d).</li>
  <li><strong>Flat blob namespace against a hierarchical one.</strong> Azure Blob Storage is flat: <code>"a/b/f"</code> is one key, and directories are only a prefix in a listing. Renaming the "directory" <code>a</code> there means copying and deleting every blob under it, O(n) in the number of blobs and not atomic. Azure Data Lake Storage Gen2 turns on a hierarchical namespace, with real directory objects like the nodes here, so a rename or delete of a directory is one atomic metadata change. That is why analytics engines such as Spark, which write output to a temporary directory and rename it when the job commits, want the hierarchical namespace.</li>
  <li><strong>Listing a huge directory.</strong> A storage service returns a listing in pages with a continuation token instead of one sorted list. A sorted map per directory makes "the next 1,000 names after this one" cheap.</li>
  <li><strong>Many threads.</strong> One lock over the whole tree is simple and correct. Finer locking takes locks along the path in order from the root, and a move takes both parents' locks in a fixed order to avoid deadlock.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./microsoft-file-system.tests.json').then((module) => module.default as TestCase[]),
}
