import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './microsoft-blob-store.leetcode.json'
import referenceJavaScript from './microsoft-blob-store.reference.js?raw'
import referencePython from './microsoft-blob-store.reference.py?raw'
import starterJavaScript from './microsoft-blob-store.starter.js?raw'
import starterPython from './microsoft-blob-store.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>Implement a block blob store, <code>BlobStore</code>, modeled on Azure
Blob Storage. A client uploads a blob in pieces called
<strong>blocks</strong>, then commits a list of block ids to make them the
blob's new content. Each level adds methods to the same class.</p>

<p>Each case is two lines: the operations, then their arguments. The judge
builds the object with the first operation and calls the rest in order. The
expected output is each call's return value, with <code>null</code> for the
constructor and for methods that return nothing.</p>
`

const source = `
<p>This is not a reported question. It is a prep problem built on how Azure
Blob Storage really works: Put Block and Put Block List for uploads, ETags with
<code>If-Match</code> for optimistic concurrency, and blob leases of 15 to 60
seconds or infinite. It is here because the Microsoft intern final for an Azure
Storage team can include a short design question, and these are the ideas a
storage interviewer probes.</p>
<p>The nearest reported questions are an "idempotency API with a key" listed
on 1point3acres for Microsoft (last reported 26 January 2026) and a senior
Glassdoor report that asked for a blob naming scheme plus a fetch by date
range. The real service also checks the lease on Put Block, uses opaque ETag
strings instead of a counter, and has more lease calls (break, change). This
version keeps the parts that carry the ideas.</p>
`

export const microsoftBlobStore: Problem = {
  slug: 'microsoft-blob-store',
  title: 'Block Blob Store',
  difficulty: 'Medium',
  budgetMinutes: 45,
  companies: ['microsoft'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Design', 'Hash map', 'Concurrency', 'Storage'],
  oopFocus: [
    'Keep staged and committed blocks apart so a reader only ever sees a whole version',
    'Build the new version first and swap it in only when every block id resolves',
    'Check the ETag and write in the same call, the way a compare and swap does',
    'Treat a lease as a lock that runs out, and let an old lease id fail',
  ],
  summary:
    'An Azure style block blob store: stage blocks and commit a block list atomically, then add ETag conditional writes and time-bounded leases.',
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 20,
      title: 'Blocks and commits',
      goal: 'Stage blocks out of sight, then swap a whole version in at once',
      description: 'Stage blocks for a blob and commit a list of them as its new content.',
      statement: `
<p>Implement the following methods in the <code>BlobStore</code> class:</p>
<ul>
  <li><code>BlobStore()</code> starts with no blobs.</li>
  <li><code>void stageBlock(string blob, string blockId, string data)</code> uploads one block for <code>blob</code>. A staged block is not visible to readers until a commit lists it. Staging an id that is already staged for that blob replaces its data.</li>
  <li><code>boolean commitBlockList(string blob, string[] blockIds)</code> sets the blob's content to the data of the listed blocks, in list order. Each id is looked up first among the blob's staged blocks, then among the blocks of its current committed version. Returns <code>true</code> on success. If any id is found in neither place, returns <code>false</code> and changes nothing.</li>
  <li><code>string read(string blob)</code> returns the blob's committed content, or <code>""</code> if it has never been committed.</li>
</ul>
<p>A successful commit replaces the whole blob at once:</p>
<ul>
  <li>The listed blocks become the blob's committed blocks. Committed blocks not in the list are dropped and cannot be listed again.</li>
  <li>Every staged block of that blob is discarded, listed or not.</li>
  <li>The same id may appear more than once in a list. Its data then appears that many times.</li>
</ul>
<p>Blocks belong to one blob: a block staged for <code>"a"</code> cannot be committed to <code>"b"</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>blob</code> and <code>blockId</code> are 1 to 10 letters and digits, case sensitive.</li>
  <li><code>data</code> is 1 to 10 lowercase letters and digits, so <code>""</code> only ever means "never committed".</li>
  <li><code>1 &lt;= blockIds.length &lt;= 4000</code></li>
  <li>At most <code>10<sup>4</sup></code> calls per case.</li>
</ul>
<p><strong>Follow-up:</strong> why would a real client upload a 10 GB file
as thousands of blocks instead of one request?</p>
`,
    },
    {
      level: 2,
      minutes: 10,
      title: 'ETags',
      goal: 'A conditional write that fails when someone else wrote first',
      description: 'Give every version an ETag and add a commit that only succeeds on a matching one.',
      statement: `
<p>Two clients that each read a blob, change it and commit can overwrite each
other. To prevent this, every committed version gets an
<strong>ETag</strong>, and a writer can state which version it read. Add two
methods. All level 1 rules still apply.</p>
<ul>
  <li><code>int getEtag(string blob)</code> returns the blob's current ETag, or <code>-1</code> if it has never been committed.</li>
  <li><code>boolean commitIf(string blob, string[] blockIds, int ifMatch)</code> commits exactly like <code>commitBlockList</code>, but only if the blob's current ETag equals <code>ifMatch</code>. On a mismatch, returns <code>false</code> and changes nothing, staged blocks included. So an <code>ifMatch</code> of <code>-1</code> means "only if the blob does not exist yet".</li>
</ul>
<p>The first successful commit of a blob gives it ETag <code>1</code>. Every
later successful commit, by either method, adds one. A failed commit leaves
the ETag unchanged. Each blob has its own ETag counter.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>The level 1 constraints hold.</li>
  <li><code>-1 &lt;= ifMatch &lt;= 10<sup>4</sup></code></li>
</ul>
<p><strong>Follow-up:</strong> the real service answers a mismatch with HTTP
412 Precondition Failed. What should the client do next?</p>
`,
    },
    {
      level: 3,
      minutes: 15,
      title: 'Leases',
      goal: 'A lock on a blob that runs out on its own',
      description: 'Lease a blob for a while so only the holder can commit, with a clock you advance.',
      statement: `
<p>A <strong>lease</strong> is an exclusive write lock on one blob that
expires. The store now has a clock that starts at <code>0</code>. Add four
methods. All level 1 and 2 rules still apply.</p>
<ul>
  <li><code>void advance(int seconds)</code> moves the clock forward by <code>seconds</code>.</li>
  <li><code>boolean acquireLease(string blob, string leaseId, int duration)</code> leases the blob to <code>leaseId</code> until time <code>now + duration</code>, or forever if <code>duration</code> is <code>-1</code>. Returns <code>false</code> if the blob has never been committed, or if a different lease id holds an active lease on it. If <code>leaseId</code> already holds the lease, the call succeeds and restarts the lease from now.</li>
  <li><code>boolean releaseLease(string blob, string leaseId)</code> ends the lease and returns <code>true</code> if <code>leaseId</code> holds an active lease on the blob. Returns <code>false</code> otherwise.</li>
  <li><code>boolean commitWithLease(string blob, string[] blockIds, string leaseId)</code> commits like <code>commitBlockList</code>, but only if <code>leaseId</code> holds an active lease on the blob. It ignores ETags.</li>
</ul>
<p>Lease rules:</p>
<ul>
  <li>A lease taken at time <code>t</code> with duration <code>d</code> is active while the clock is below <code>t + d</code>. At time <code>t + d</code> it has expired.</li>
  <li>While a blob has an active lease, <code>commitBlockList</code> and <code>commitIf</code> on it return <code>false</code>, even with the right ETag.</li>
  <li>Staging and reading are not affected.</li>
  <li>An expired lease behaves as if it was never taken.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>The level 2 constraints hold.</li>
  <li><code>duration</code> is <code>-1</code> or between <code>15</code> and <code>60</code>.</li>
  <li><code>1 &lt;= seconds &lt;= 10<sup>6</sup></code></li>
</ul>
<p><strong>Follow-up:</strong> why does a lease expire at all, when the holder
could simply release it when done?</p>
`,
    },
  ],
  hints: [
    'Keep two maps per blob: staged blocks (id to data) and the blocks of the committed version (id to data). A reader only looks at the committed content.',
    'In a commit, resolve every id first, staged before committed, and collect the data. Only when all of them resolve do you replace the content, the committed map and the staged map. That is what makes the commit all or nothing.',
    'The new committed map is exactly the listed blocks. Building it from the list drops the committed blocks that were left out without any extra work.',
    'For level 2, keep an integer ETag per blob, -1 before the first commit. commitIf compares it with ifMatch and then calls the same commit helper. -1 matching -1 is what makes "create only if missing" work for free.',
    'For level 3, store the lease holder and the time it expires. Write one helper that returns the active holder, or nothing when the clock has reached the expiry, and call it from every method. Then expiry needs no timers and no cleanup.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>What does a reader see during an upload?</strong> The old version, whole. Staged blocks are invisible until a commit.</li>
  <li><strong>Where can a listed id come from?</strong> The blob's staged blocks first, then its committed ones. That is how a client changes one block of a big blob without uploading the rest.</li>
  <li><strong>What happens to blocks a commit leaves out?</strong> Staged ones are discarded, committed ones are dropped. Neither can be listed later.</li>
  <li><strong>Does a failed commit change anything?</strong> No. Not the content, not the ETag, not the staged blocks, so the client can retry.</li>
  <li><strong>When exactly does a lease expire?</strong> At acquire time plus duration. Ask about the boundary, because off by one on expiry is the classic lease bug.</li>
</ul>

<h3>Level 1: two maps and an atomic swap</h3>
<pre><code>class Blob:
    def __init__(self):
        self.staged = {}      # block id -&gt; data, invisible
        self.committed = {}   # block id -&gt; data of the current version
        self.content = ""

def _commit(self, name, block_ids):
    blob = self._blob(name)
    blocks = {}
    for block_id in block_ids:
        data = blob.staged.get(block_id, blob.committed.get(block_id))
        if data is None:
            return False                  # nothing has changed yet
        blocks[block_id] = data
    blob.content = "".join(blocks[i] for i in block_ids)
    blob.committed = blocks               # left out blocks are gone
    blob.staged = {}
    return True</code></pre>
<p>The whole trick is the order: resolve everything, then mutate. A version
that is checked first and swapped in last can never be seen half written.</p>
<p>The idea to say out loud: staging lets a client upload blocks in parallel,
over many connections, and retry only the block that failed. A dropped
connection on a 10 GB upload costs one block, not the whole file, and the
commit at the end makes the result appear at once. Azure calls these Put
Block and Put Block List, and the same pattern shows up as S3 multipart upload.</p>

<h3>Level 2: an ETag is a compare and swap</h3>
<pre><code>def commitIf(self, blob, blockIds, ifMatch):
    if self._blob(blob).etag != ifMatch:
        return False
    return self.commitBlockList(blob, blockIds)</code></pre>
<p>A writer reads the blob and its ETag, builds the change, and commits with
the ETag it read. If anyone committed in between, the ETag moved and the
commit fails instead of silently overwriting their work: the lost update
problem. The client then reads again, reapplies its change and retries. No
lock is held while the client thinks, which is why this optimistic scheme is
the default on HTTP storage where clients are slow and can vanish. It is the
same idea as a CPU's compare and swap, with the version number standing in
for the old value.</p>
<p>In one process the check and the write are one call, so nothing can slip
between them. On a real server they still need to happen under the
partition's lock, or two requests with the same ETag could both pass the
check.</p>

<h3>Level 3: a lease is a lock with a timer</h3>
<pre><code>def _active_lease(self, blob):
    if blob.lease_id is not None and self._clock &lt; blob.lease_expires:
        return blob.lease_id
    return None</code></pre>
<p>Every method asks this helper, so an expired lease needs no timer and no
cleanup: it just stops counting. Plain commits fail while it returns a holder,
and <code>commitWithLease</code> succeeds only when it returns this caller's
id.</p>
<ul>
  <li><strong>Why it expires.</strong> A client that takes a lock and then
  crashes, or loses its network, would block the blob forever. A time limit
  means the worst case is waiting out the lease. Long jobs renew before it
  runs out, which here is acquiring again with the same id.</li>
  <li><strong>Fencing.</strong> A writer can pause (a long GC, a slow disk)
  past its lease while another writer takes the blob. When it wakes up it
  still believes it holds the lock. The store checks the lease id on every
  write, so the stale writer's commit fails. The lease id plays the part of a
  fencing token, and the check must happen at the storage, because the client
  cannot know it is stale.</li>
  <li><strong>ETag or lease?</strong> ETags suit short read modify write
  cycles where conflicts are rare. A lease suits one owner doing a long run of
  writes, such as a log writer or a leader election, which is a common use of
  blob leases.</li>
</ul>

<h3>Complexity</h3>
<p><code>stageBlock</code>, <code>getEtag</code>, <code>advance</code> and the
lease calls are O(1). A commit is O(k + n) for k listed ids and n characters
of new content, since it builds the content. <code>read</code> is O(1) when
the content string is kept, or O(n) if it is joined on demand instead. Memory
is the staged data plus the committed blocks of each blob.</p>

<h3>Common traps</h3>
<ul>
  <li>Writing the content while walking the list, then hitting an unknown id
  halfway. The blob is left as a mix of old and new.</li>
  <li>Keeping the committed blocks that the new list left out. A later commit
  can then resurrect a block the previous one deleted.</li>
  <li>Forgetting to clear the staged blocks after a commit, so an old upload
  leaks into a later version.</li>
  <li>Bumping the ETag on a failed commit, which makes every honest retry
  fail too.</li>
  <li>Treating the lease as active at exactly <code>t + d</code>, or storing a
  boolean "leased" that nothing ever turns off.</li>
  <li>Letting <code>acquireLease</code> with a new id steal an active lease.</li>
</ul>

<h3>Follow-ups</h3>
<ul>
  <li><strong>Durability.</strong> The real service writes each block to three
  replicas before it says yes, and the commit is a small metadata write that
  points at those blocks. Data is never copied again at commit time.</li>
  <li><strong>Garbage.</strong> Staged blocks that are never committed would
  pile up. Azure discards uncommitted blocks after a week.</li>
  <li><strong>Idempotent retries.</strong> If the response to a commit is lost,
  the client cannot tell whether it landed. Retrying with the ETag it read
  turns a duplicate into a clean 412 it can check, instead of a second write.</li>
  <li><strong>Many readers.</strong> Readers need no lock at all, because the
  content is swapped in whole. Keeping old versions around for readers in
  flight leads to snapshots and versioning.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./microsoft-blob-store.tests.json').then((module) => module.default as TestCase[]),
}
