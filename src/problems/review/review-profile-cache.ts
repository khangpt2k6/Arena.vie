import type { Problem, ReviewSpec } from '../types'
import cacheAfter from './review-profile-cache/after/directory/cache.py?raw'
import profilesBefore from './review-profile-cache/before/directory/profiles.py?raw'
import profilesAfter from './review-profile-cache/after/directory/profiles.py?raw'
import testCacheAfter from './review-profile-cache/after/tests/test_profile_cache.py?raw'

const review: ReviewSpec = {
  title: 'Read-through cache for employee profiles',
  author: 'tomasz-wojcik',
  description: `
<p>Profile reads are about 40% of the directory's database load, and almost
all of them are the same few hundred people. This puts a small read-through
cache in front of <code>get_profile</code>.</p>
<ul>
  <li><code>directory/cache.py</code> is a thread-safe TTL cache. Entries live
  for five minutes.</li>
  <li>The directory runs as a single process (see the Procfile), so one cache
  is shared by every request.</li>
  <li>Every write path deletes the key, so an edit or a deactivation shows up
  straight away.</li>
  <li>Batch reads go through the same cache, so a warm team page does not touch
  the database at all.</li>
  <li><code>Profile</code> is a frozen dataclass, so handing the same instance
  to several requests is safe.</li>
</ul>
<p>No changes to the public functions. Tests cover hits, expiry and
deletes.</p>
`,
  files: [
    { path: 'directory/cache.py', before: '', after: cacheAfter },
    { path: 'directory/profiles.py', before: profilesBefore, after: profilesAfter },
    { path: 'tests/test_profile_cache.py', before: '', after: testCacheAfter },
  ],
  issues: [
    {
      id: 'cache-ignores-viewer',
      file: 'directory/profiles.py',
      anchor: '    profile = _profiles.get(key)',
      extra: 4,
      severity: 'critical',
      title: "The cache serves one viewer's view of a profile to everyone",
      explanation: `
<p><code>_load</code> builds a different <code>Profile</code> depending on who
is asking: the owner and HR get email, phone and home address, everyone else
gets the public fields. The cache key is only the user id, so whichever view
is loaded first is the one every later reader gets. People look at their own
profile all the time, so in practice the first entry for most employees is
the private one, and the whole company can then read their home address for
five minutes at a time.</p>
<p>The reverse also happens: an owner whose entry was filled by a colleague
sees their own profile without their email. Cache what does not depend on the
viewer, which is the row, and apply the visibility rule on the way out.</p>
`,
      fix: `def get_profile(user_id, viewer):
    key = _key(user_id)
    row = _profiles.get(key)
    if row is None:
        row = db.fetch_one(SELECT_PROFILE, (user_id,))
        if row is None:
            return None
        _profiles.set(key, row)
    return _to_profile(row, can_see_private(viewer, user_id))`,
    },
    {
      id: 'ttl-units',
      file: 'directory/cache.py',
      anchor: 'if time.monotonic() - stored_at > self._ttl * 1000:',
      severity: 'major',
      title: 'Entries live 1000 times longer than the TTL says',
      explanation: `
<p><code>time.monotonic()</code> counts seconds, and <code>ttl_seconds</code>
is already in seconds. Multiplying by 1000 turns the five minute TTL into
300,000 seconds, about three and a half days. Every bound the description
relies on ("entries live for five minutes", stale data clears itself) is off
by the same factor. That turns the viewer leak and the missed invalidation
from five minute problems into multi-day ones.</p>
`,
      fix: `if time.monotonic() - stored_at >= self._ttl:
    del self._entries[key]
    return default`,
    },
    {
      id: 'shared-default-dict',
      file: 'directory/cache.py',
      anchor: 'def __init__(self, ttl_seconds=300, entries={}):',
      extra: 2,
      severity: 'minor',
      title: 'Every TTLCache shares one dict through a mutable default argument',
      explanation: `
<p>The default <code>{}</code> is built once, when the class body runs, so
every <code>TTLCache()</code> created without <code>entries</code> stores into
the same dict. Two caches with overlapping keys read each other's values, and
<code>clear()</code> on one empties all of them. The tests already depend on
it without knowing: each one builds a "fresh" cache that is not fresh.</p>
`,
      fix: `def __init__(self, ttl_seconds=300):
    self._ttl = ttl_seconds
    self._entries = {}
    self._lock = threading.Lock()`,
    },
    {
      id: 'renamed-public-function',
      file: 'directory/profiles.py',
      anchor: 'def get_profiles(user_ids, viewer):',
      severity: 'major',
      title: 'list_profiles is renamed, so every existing caller breaks',
      explanation: `
<p>The description says there are no changes to the public functions, but
<code>list_profiles</code> is gone and <code>get_profiles</code> has taken its
place. Nothing in this diff updates a caller, so every team page, org chart
export and API handler that imports <code>list_profiles</code> fails with an
<code>ImportError</code> or <code>AttributeError</code> on deploy. Keep the old
name, or keep it as an alias and rename the callers in their own PR.</p>
`,
      fix: `def list_profiles(user_ids, viewer):
    ...


get_profiles = list_profiles  # new name, old one kept for existing callers`,
    },
    {
      id: 'batch-n-plus-one',
      file: 'directory/profiles.py',
      anchor: 'found = (get_profile(user_id, viewer) for user_id in user_ids)',
      extra: 1,
      severity: 'major',
      title: 'Batch reads now make one query per missing profile',
      explanation: `
<p>Before this PR a team page of 200 people was one <code>ANY(%s)</code>
query. Now each id goes through <code>get_profile</code>, and every cache miss
is its own round trip: 200 queries on a cold cache, after every deploy, and
for every entry that has expired. That is the opposite of what a PR about
database load should do. Look up the cache for all ids, then fetch the misses
in a single query.</p>
`,
      fix: `# keeps SELECT_PROFILES, the ANY(%s) query this PR deleted
def list_profiles(user_ids, viewer):
    rows = {uid: _profiles.get(_key(uid)) for uid in user_ids}
    missing = [uid for uid, row in rows.items() if row is None]
    if missing:
        for row in db.fetch_all(SELECT_PROFILES, (missing,)):
            _profiles.set(_key(row["id"]), row)
            rows[row["id"]] = row
    return [
        _to_profile(row, can_see_private(viewer, uid))
        for uid, row in rows.items()
        if row is not None
    ]`,
    },
    {
      id: 'pii-in-logs',
      file: 'directory/profiles.py',
      anchor: 'log.info("updating profile %s with %s", user_id, allowed)',
      severity: 'major',
      title: 'Phone numbers and home addresses go into the info log',
      explanation: `
<p><code>allowed</code> is the set of edited fields, and two of the editable
fields are <code>phone</code> and <code>home_address</code>. Every edit writes
them to the application log, which is kept far longer than the profile row and
read by far more people. Log which fields changed, not their values.</p>
`,
      fix: `log.info("updating profile %s fields %s", user_id, sorted(allowed))`,
    },
    {
      id: 'deactivate-not-invalidated',
      file: 'directory/profiles.py',
      anchor: '"UPDATE profiles SET active = false, deactivated_at = now() WHERE id = %s",',
      extra: 1,
      severity: 'major',
      title: 'Deactivating someone does not evict them from the cache',
      explanation: `
<p>The description says every write path deletes the key. This one writes and
does not. <code>SELECT_PROFILE</code> filters on <code>active</code>, but a
cached entry never runs that query again, so a deactivated employee stays in
the directory, contact details and all, until the entry expires: five minutes
as designed, days with the TTL bug. This is the write path where staleness
matters most, since it usually means someone has just left.</p>
`,
      fix: `db.execute(
    "UPDATE profiles SET active = false, deactivated_at = now() WHERE id = %s",
    (user_id,),
)
_profiles.delete(_key(user_id))`,
    },
    {
      id: 'expiry-test-hides-units-bug',
      file: 'tests/test_profile_cache.py',
      anchor: 'def test_entries_expire():',
      extra: 3,
      severity: 'minor',
      title: 'The expiry test uses a TTL of zero, where the units bug is invisible',
      explanation: `
<p>With <code>ttl_seconds=0</code>, <code>0 * 1000</code> is still 0, so this
test passes with the units bug in place. It is also timing dependent: on a
clock that has not ticked between <code>set</code> and <code>get</code>,
<code>0 &gt; 0</code> is false and the test fails at random. Test the boundary
with a fake clock: still there just before the TTL, gone at it.</p>
`,
      fix: `def test_entries_expire():
    cache = TTLCache(ttl_seconds=60)
    with mock.patch("directory.cache.time.monotonic", return_value=1000.0):
        cache.set("a", 1)
    with mock.patch("directory.cache.time.monotonic", return_value=1059.0):
        assert cache.get("a") == 1
    with mock.patch("directory.cache.time.monotonic", return_value=1060.0):
        assert cache.get("a") is None`,
    },
  ],
}

export const reviewProfileCache: Problem = {
  slug: 'review-profile-cache',
  title: 'Review: Read-Through Profile Cache',
  difficulty: 'Hard',
  budgetMinutes: 60,
  category: 'review',
  group: 'review',
  topics: ['Code review', 'Caching', 'Privacy', 'Performance', 'API design'],
  oopFocus: [
    'Asking what a cache key leaves out before asking whether it is fast',
    'Finding every write path a cache has to hear about',
    'Treating a rename of a public function as a breaking change',
  ],
  summary:
    'Review a read-through cache that leaks private fields, outlives its TTL and breaks callers, in a PR whose description promises none of that happens.',
  description:
    '<p>Review a pull request that puts a cache in front of employee profiles. Comment on every line that should not merge as written.</p>',
  levels: [],
  hints: [
    'Does get_profile return the same thing for every viewer? Then can the cache key leave the viewer out?',
    'List every function that writes to the profiles table and check each one for a cache delete.',
    'What unit does time.monotonic() return, and what unit is ttl_seconds in?',
    'Compare the old list_profiles with what replaced it: its name, and how many queries it makes.',
    'For each test, ask whether it would still pass with the bug you just found.',
  ],
  editorial: `
<p>A cache PR is a correctness PR wearing a performance label. The question to
lead with is not "is it faster" but "can it ever return something the old code
would not have".</p>

<h3>1. What does the key leave out?</h3>
<p>A cache is a function from key to value, so every input the value depends on
has to be in the key or not affect the value. <code>_load</code> depends on
<code>viewer</code>, the key does not. That is the critical one: private fields
cached under the owner's visit get served to everyone. The fix is not to add
the viewer to the key (that splits the cache per person) but to cache the
viewer-independent row and filter after.</p>

<h3>2. Who has to hear about writes?</h3>
<p>List every function that writes the table: <code>update_profile</code> and
<code>deactivate</code>. The first deletes the key; the second was touched in
this very PR and still does not. The description claims "every write path", so
this is a claim you can check by counting.</p>

<h3>3. How long is "five minutes"?</h3>
<p>Read the expiry arithmetic with units attached. <code>monotonic()</code> is
seconds, the TTL is seconds, and the 1000 turns minutes into days. Then read
the test that should have caught it, and notice it picks the one TTL where the
bug cannot show.</p>

<h3>4. What did the refactor change for callers?</h3>
<p>A renamed public function is a breaking change however small the diff looks.
And the replacement routes a batch through a single item path, so one query
became N on every miss.</p>

<h3>5. The rest</h3>
<p>The new log line prints edited values, and two editable fields are personal.
The mutable default in <code>TTLCache.__init__</code> makes every cache share a
dict.</p>

<h3>What is not a bug</h3>
<ul>
  <li><code>_MISSING</code> is a sentinel so a cached <code>None</code> could be
  told apart from a miss. Unusual, correct.</li>
  <li><code>time.monotonic()</code> rather than <code>time.time()</code> is the
  right clock for a TTL: it does not jump when the system clock is set.</li>
  <li>A lock around every method is cheap here and keeps the
  check-then-delete in <code>get</code> atomic.</li>
  <li><code>update_profile</code> deletes the key after the write, which is the
  right order. Deleting first lets a concurrent read put the old row straight
  back.</li>
  <li>Not caching a missing profile is a choice, not a bug.</li>
  <li>Sharing one <code>Profile</code> instance between requests is safe because
  the class is frozen, as the description says.</li>
</ul>
`,
  starter: {},
  runner: {},
  reference: {},
  loadTests: () => Promise.resolve([]),
  review,
}
