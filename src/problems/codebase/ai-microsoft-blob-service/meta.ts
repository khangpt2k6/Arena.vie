import { defineCodebase } from '../build'
import { hidden, solution, workspace } from './files.gen'

export const aiMicrosoftBlobService = defineCodebase({
  slug: 'ai-microsoft-blob-service',
  title: 'AI Round: Blob Storage Service',
  difficulty: 'Hard',
  budgetMinutes: 60,
  companies: ['microsoft'],
  category: 'ai',
  group: 'codebase',
  topics: ['Codebase', 'AI-assisted', 'Bug fix', 'Caching', 'Leases'],
  oopFocus: [
    'Tracing a lost update from the conditional write that shows it to the helper that issues ETags',
    'Finishing an LRU cache with a TTL on top of helpers that already encode its boundaries',
    'Adding leases beside the store, with exact error types and statuses, without rewriting it',
  ],
  source: `
<p>Built in the shape of the AI-assisted coding round some Microsoft teams run
in 2026. Prep guides and candidate reports (prachub.com, coditioning.com)
describe a repository task in a local IDE with Git and tests, GitHub Copilot or
Claude allowed, and one candidate was told not to paste the whole question into
the assistant. It is not in every loop: reports tie it to AI-focused orgs or to
what the recruiter confirms, so ask. Microsoft's stated evaluation areas are
problem solving, technical principles, clean code and testing.</p>
<p>The domain points at Azure Storage, where full-time loops have reportedly
asked for an LRU cache with a TTL and for a file system design. The repository,
the bug and the lease rules are this site's own, simplified from how blob
leases and ETags behave in a real object store.</p>
`,
  summary:
    'Three stages in an in-memory blob store with an assistant you can chat with or hand small tasks as an agent: fix a lost update at its source, finish an LRU metadata cache with a TTL, then add blob leases with exact error codes.',
  hints: [
    'Stage 1: the stale write only gets through when the clock has not moved and the new content is the same length. Run python main.py and read the last digits of each ETag.',
    'Stage 1: EtagSource promises a value it has never returned before. set_metadata, and a blob created again after a delete, rely on that promise too, so the fix goes in etag.py.',
    'Stage 2: assigning to a key that is already in an OrderedDict keeps its old place. A put on a cached path needs move_to_end too.',
    'Stage 2: _evict_lru counts evictions and _expired holds the boundary. Capacity 0 has to return before _evict_lru, which fails on an empty dict, and invalidate_container("logs") must leave logs-archive alone.',
    'Stage 3: keep one record per path in blobs/leases.py with its expiry and break time, and one holds(now) check that every rule reads. Lease state on BlobProperties would be cached and would change the ETag.',
    'Stage 3: lease calls raise the 409 errors and writes raise the 412 ones. Check the lease in the service before calling the store, so it runs before if_match.',
  ],
  editorial: `
<p>Three stages, three kinds of work: trace a bug to its source, finish code
whose helpers are already written, and build a feature from a spec that is
mostly edge cases. The assistant can do most of the typing. Your part is
choosing what it reads, checking what it writes against the README, and keeping
each change in the file that owns it.</p>

<h3>Stage 1: the ETag that did not change</h3>
<p>Share the failing test, <code>store.py</code> and
<code>conditions.py</code>, and ask why a stale <code>if_match</code> passes.
<code>check_write</code> is right. The two ETags really are equal, and the
reason is in <code>etag.py</code>: <code>issue</code> builds the ETag from the
second and the size, the way many web servers stamp static files. Two writes in
the same second with the same length get the same ETag. The clue in the report
is that edits which changed the size were refused.</p>
<p>The usual wrong turns are all patches in the caller or half fixes:</p>
<ul>
  <li>A check in <code>put_blob</code> that bumps the ETag when it matches the
  old one. <code>set_metadata</code> issues ETags too, and still repeats
  them.</li>
  <li>A hash of the content. Writing the same bytes twice in one second still
  gives one ETag, and the docstring says it must not.</li>
  <li>A version number per blob. Delete and create the blob again and the old
  ETag is valid again. The source has to count across the whole store.</li>
</ul>
<p>A counter inside <code>EtagSource</code> fixes every caller at once. Before
you accept a fix, ask the assistant who else calls the function it changed.</p>

<h3>Stage 2: make it use the helpers</h3>
<p>Share <code>cache.py</code> whole with the Stage 2 section, so the
assistant sees <code>_expired</code>, <code>_drop_expired</code> and
<code>_evict_lru</code>. Without them in view it writes its own
<code>popitem</code> and its own comparison, and they drift: evictions stop
being counted, and <code>&gt;</code> instead of <code>&gt;=</code> serves an
entry one second past its TTL. Then check these against the README:</p>
<ul>
  <li><code>get</code> must not push the expiry forward. Sliding expiry is the
  most common assistant default.</li>
  <li>A put on a cached path keeps its old place in an
  <code>OrderedDict</code> unless you call <code>move_to_end</code>, and it must
  not evict anything even when the cache is full.</li>
  <li>A full cache drops expired entries before it evicts a live one.</li>
  <li>Capacity 0 crashes in <code>popitem</code> unless <code>put</code>
  returns first.</li>
  <li><code>startswith(container)</code> also clears
  <code>logs-archive</code> when you invalidate <code>logs</code>. Use
  <code>split_path</code>.</li>
</ul>
<p>Invalidation goes in the service, on every write including
<code>set_metadata</code> and <code>delete_container</code>. An assistant asked
to "fix the stale read" tends to wire only <code>put_blob</code>, or to hand the
store a reference to the cache.</p>

<h3>Stage 3: a state machine in a table</h3>
<p>Ask for a plan first: where lease state lives, which file each rule touches,
and which error each rule raises. Then hand the agent one rule at a time.
These are the places it drifts:</p>
<ul>
  <li>Storing the lease on <code>BlobProperties</code> or in metadata. That
  changes the ETag and gets served stale from the cache. Keep a separate table
  keyed by path.</li>
  <li>Reusing <code>LeaseIdMismatch</code> for writes. Writes answer 412, lease
  calls 409, and the tests check the type.</li>
  <li>Ignoring a lease id sent to a blob that is not leased. The spec refuses
  it, so a client whose lease ran out finds out.</li>
  <li>Off by one at the end of a lease or a break: the blob is free at exactly
  <code>t + duration</code>.</li>
  <li>Checking <code>if_match</code> before the lease, by doing the lease check
  inside the store. Check it in the service, before the store runs.</li>
  <li>Forgetting that renew works on an expired lease if nobody leased the blob
  since, but never on one that was broken.</li>
</ul>
<p>Before you finish, ask the assistant to walk one lease through acquire,
expiry, renew and break, naming the second each state ends. If its walk and
the tests disagree, trust the tests and find out why.</p>
`,
  files: workspace,
  solution,
  hidden,
  open: ['README.md', 'blobs/service.py'],
})
