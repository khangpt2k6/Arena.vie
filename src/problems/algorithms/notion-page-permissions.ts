import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './notion-page-permissions.leetcode.json'
import referenceJavaScript from './notion-page-permissions.reference.js?raw'
import referencePython from './notion-page-permissions.reference.py?raw'
import starterJavaScript from './notion-page-permissions.starter.js?raw'
import starterPython from './notion-page-permissions.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>Implement a <code>PagePermissions</code> class: the permission check for
nested Notion pages. A page can hold sub-pages, which can hold their own.
When a page is shared, every page under it is shared too. Each level adds
methods to the same class.</p>
<p>There are five <strong>access levels</strong>, from weakest to strongest:
<code>"NONE"</code>, <code>"VIEW"</code>, <code>"COMMENT"</code>,
<code>"EDIT"</code> and <code>"FULL_ACCESS"</code>. A grant gives one of the
last four. <code>"NONE"</code> is only ever returned, never granted.</p>
<p>Each test case is two lines: the operations, then their arguments. The
judge builds the object with the first operation and calls the rest in order.
The expected output is the return value of each call, with <code>null</code>
for the constructor and for methods that return nothing.</p>
`

const source = `
<p>A 1point3acres full time SWE phone screen from
<a href="https://www.1point3acres.com/interview/thread/1157560" target="_blank" rel="noreferrer">October to December 2025</a>,
posted as a new question that ended in a reject, is summarized as writing
permission functions for pages, with an enum for the levels and supporting
data structures. The full post is behind a login.
<a href="https://www.interviewdb.io/question/notion/user-permissions" target="_blank" rel="noreferrer">InterviewDB</a>
lists "User Permissions" for Notion with 3 reports, the last on 21 July 2026;
its text is locked. The
<a href="https://www.techprep.app/blog/notion-interview-process" target="_blank" rel="noreferrer">TechPrep guide</a>
to Notion's process, a prep site rather than a candidate, lists a
permissions and sharing system over nested documents among the coding
topics.</p>
<p>So the statement here is reconstructed from those summaries, not copied
from a report. The level names follow Notion's share menu, access flowing
down from a parent page follows how Notion shares sub-pages, and the
strongest grant winning is this version's rule. Levels 2 and 3 are not from
a report. All three sources are about full time loops. Ask in the real
round how levels compare and whether a sub-page can ever have less access
than its parent, because those two answers shape everything else.</p>
`

export const notionPagePermissions: Problem = {
  slug: 'notion-page-permissions',
  title: 'Page Permissions',
  difficulty: 'Medium',
  budgetMinutes: 35,
  companies: ['notion'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Design', 'Tree', 'Hash map'],
  oopFocus: [
    'Turn the level names into ranks once, so the strongest grant is a max',
    'Store grants by page, and answer a check by walking up the parent pointers',
    'Keep user grants and group grants in separate maps, so the names never clash',
  ],
  summary:
    'Nested pages where sharing flows down: work out what a user can do on a page from the grants above it, then add groups, then pages that cut themselves off and pages that move.',
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 15,
      title: 'Grants flow down',
      goal: 'Ranks, a parent map, a walk to the top',
      description: 'A grant on a page covers every page under it, and the strongest grant wins.',
      statement: `
<p>Implement the following methods in the <code>PagePermissions</code>
class:</p>
<ul>
  <li><code>PagePermissions()</code> creates a workspace with no pages.</li>
  <li><code>void addPage(int pageId, int parentId)</code> adds a page under page <code>parentId</code>, or at the top level of the workspace if <code>parentId</code> is <code>0</code>.</li>
  <li><code>void grant(int pageId, String user, String level)</code> gives <code>user</code> the access <code>level</code> on that page. It replaces any earlier grant to the same user on the same page, even a stronger one.</li>
  <li><code>String access(int pageId, String user)</code> returns the user's access on the page: the strongest level granted to that user on the page itself or on any page above it, up to the top level. Returns <code>"NONE"</code> if there is no such grant.</li>
</ul>
<ul>
  <li>A grant covers the page and every page under it, never the pages above it or beside it.</li>
  <li>The strongest grant wins, so a weaker grant on a sub-page cannot lower what it inherits.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>At most <code>10<sup>4</sup></code> calls per case.</li>
  <li><code>1 &lt;= pageId &lt;= 10<sup>5</sup></code>. Page ids are unique, not necessarily in order, and a page's parent is added before it.</li>
  <li><code>grant</code> and <code>access</code> are only called with pages that exist. <code>level</code> is one of the four grantable names.</li>
  <li>User names are 1 to 10 letters and digits, and case sensitive.</li>
  <li>Pages are nested at most 100 deep.</li>
</ul>
`,
    },
    {
      level: 2,
      minutes: 20,
      title: 'Groups',
      goal: 'Two kinds of grant on the same walk',
      description: 'Pages can be shared with a group, and a user gets what their groups get.',
      statement: `
<p>Pages can now also be shared with groups, such as a teamspace. Add the
following methods:</p>
<ul>
  <li><code>void addToGroup(String user, String group)</code> makes the user a member. Adding a member twice changes nothing.</li>
  <li><code>void removeFromGroup(String user, String group)</code> ends that membership. If the user is not a member, nothing happens.</li>
  <li><code>void grantGroup(int pageId, String group, String level)</code> gives the group <code>level</code> on the page, replacing any earlier grant to that group on that page.</li>
</ul>
<p><code>access</code> now returns the strongest of the user's own grants and
the grants to every group the user is in at the time of the call, on the
page and every page above it.</p>
<ul>
  <li>User names and group names are separate. A user and a group may share a name and are unrelated.</li>
  <li>A group may get grants before it has any members.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>The level 1 constraints hold.</li>
  <li>Group names follow the same rules as user names. A user is in at most 10 groups at a time.</li>
</ul>
`,
    },
    {
      level: 3,
      minutes: 15,
      stretch: true,
      title: 'Private sub-pages and moves',
      goal: 'Stop the walk early, reject cycles',
      description: 'A page can stop inheriting from above, and pages can move with their sub-pages.',
      statement: `
<p>A sub-page sometimes needs less access than its parent, such as a
salaries page inside an HR page. The strongest grant wins, so a grant cannot
do that. Pages can also move. Add the following methods:</p>
<ul>
  <li><code>void stopInheriting(int pageId)</code>: from now on, grants on pages above this page no longer count for it or for any page under it. Grants on the page itself and on pages between it and the page being checked still count. Calling it again changes nothing.</li>
  <li><code>boolean movePage(int pageId, int newParentId)</code> moves the page, with every page under it, so that its parent is <code>newParentId</code> (<code>0</code> for the top level). If <code>newParentId</code> is the page itself or any page under it, return <code>false</code> and change nothing. Otherwise return <code>true</code>.</li>
</ul>
<ul>
  <li>Grants stay on the pages they were made on. After a move, a page inherits from its new parent and the pages above it.</li>
  <li>A page that stopped inheriting keeps that setting when it moves.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>The level 2 constraints hold, and moves never make pages nested more than 100 deep.</li>
  <li><code>stopInheriting</code> and <code>movePage</code> are only called with pages that exist. <code>newParentId</code> is <code>0</code> or a page that exists.</li>
</ul>
<p><strong>Follow-up:</strong> how would you list every page a user can view,
sorted by id, faster than calling <code>access</code> on every page?</p>
`,
    },
  ],
  hints: [
    'Map the level names to numbers once: NONE 0, VIEW 1, COMMENT 2, EDIT 3, FULL_ACCESS 4. Then "the strongest" is max, and turning the answer back into a name is a list lookup.',
    'Store each page\'s parent in a dictionary. Store grants per page: a dictionary from page to a dictionary from user to rank. A second grant on the same page simply overwrites the entry.',
    'access walks from the page to its parent, and on up until it reaches 0, taking the max of the user\'s grant on each page it passes.',
    'Groups: keep a set of groups per user. On each page of the walk, check the page\'s group grants for each of the user\'s groups (at most 10), or loop over the page\'s group grants and test membership, whichever is smaller.',
    'Keep group grants in their own dictionary. If you put users and groups in one map, a user named like a group gets that group\'s access.',
    'stopInheriting: keep a set of such pages. In the walk, after taking a page\'s grants, stop if the page is in the set.',
    'movePage: walk up from newParentId. If you meet pageId on the way, the move would put the page inside itself. Otherwise just change its parent: everything under it moves along because those pages only point at their parents.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>How do levels compare?</strong> As a strict order, weakest to strongest. Ask: some products have levels that are not ordered, such as "can comment" without "can view".</li>
  <li><strong>Can a sub-page have less access than its parent?</strong> Not through a grant here, since the strongest wins. That is what level 3 is for. Asking this early tells the interviewer you see where the problem is going.</li>
  <li><strong>Does a newer grant on the same page replace an older one?</strong> Yes, even if it is weaker. That is how a share is downgraded.</li>
  <li><strong>Is a group's membership read when the grant is made, or when access is checked?</strong> At check time. A user who joins later gets the access; one who leaves loses it.</li>
</ul>

<h3>Level 1: ranks and a walk up</h3>
<pre><code>LEVELS = ["NONE", "VIEW", "COMMENT", "EDIT", "FULL_ACCESS"]
RANK = {name: i for i, name in enumerate(LEVELS)}

class PagePermissions:
    def __init__(self):
        self.parent = {}        # page -&gt; parent, 0 at the top
        self.grants = {}        # page -&gt; {user: rank}

    def addPage(self, pageId, parentId):
        self.parent[pageId] = parentId

    def grant(self, pageId, user, level):
        self.grants.setdefault(pageId, {})[user] = RANK[level]

    def access(self, pageId, user):
        best, page = 0, pageId
        while page != 0:
            best = max(best, self.grants.get(page, {}).get(user, 0))
            page = self.parent[page]
        return LEVELS[best]</code></pre>
<p>The enum the 2025 report mentions is the rank list: in Java an
<code>enum</code> with <code>ordinal()</code>, or explicit values, makes the
comparison a one liner. Each check is O(depth) dictionary lookups, and a
grant is O(1).</p>
<p>Storing grants per page, not per user, is what keeps the walk cheap: each
step is one lookup. A flat list of every grant would make each check scan
all of them.</p>

<h3>Level 2: groups on the same walk</h3>
<pre><code>def access(self, pageId, user):
    groups = self.groups.get(user, set())
    best, page = 0, pageId
    while page != 0:
        best = max(best, self.grants.get(page, {}).get(user, 0))
        on_page = self.group_grants.get(page, {})
        for group in groups:
            best = max(best, on_page.get(group, 0))
        page = self.parent[page]
    return LEVELS[best]</code></pre>
<p>Membership is a set per user, read at check time. The walk is now
O(depth &times; groups per user). If users could be in thousands of groups,
loop over the page's group grants instead and test membership, since a
page usually has few.</p>

<h3>Level 3: stop the walk, and refuse cycles</h3>
<pre><code>        if page in self.isolated:     # inside the walk, after the grants
            break

def movePage(self, pageId, newParentId):
    page = newParentId
    while page != 0:
        if page == pageId:
            return False
        page = self.parent[page]
    self.parent[pageId] = newParentId
    return True</code></pre>
<ul>
  <li>The page that stops inheriting still uses its own grants, so the check comes after reading them.</li>
  <li>A move only changes one parent pointer. Pages under it point at their parents, not at the top, so they move along for free. That is the payoff of storing parents rather than full paths.</li>
  <li>The cycle check walks up from the new parent: if the moved page is above the new parent, the move would put the page inside itself.</li>
</ul>

<h3>Complexity</h3>
<ul>
  <li><code>addPage</code>, <code>grant</code>, <code>grantGroup</code>, <code>addToGroup</code>, <code>removeFromGroup</code>, <code>stopInheriting</code>: O(1).</li>
  <li><code>access</code>: O(depth &times; groups per user).</li>
  <li><code>movePage</code>: O(depth).</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Comparing level names as strings. <code>"VIEW" &gt; "EDIT"</code> is true alphabetically.</li>
  <li>Letting a newer, weaker grant on the same page keep the old level, or letting it lower the inherited one.</li>
  <li>Walking down instead of up, so a grant on a sub-page leaks to its parent.</li>
  <li>One map for users and groups.</li>
  <li>Stopping the walk before reading the grants of the page that stopped inheriting.</li>
  <li>Moving a page under its own child, which leaves a loop with no way back to the top, and the next check never ends.</li>
</ul>

<h3>Follow-ups the interviewer may reach for</h3>
<ul>
  <li><strong>Every page a user can view.</strong> Walk down from the top once, carrying the best level so far, resetting it at a page that stops inheriting. O(pages) instead of a walk up per page.</li>
  <li><strong>Many checks, few changes.</strong> Cache each page's effective grants and clear the cache for a subtree when a grant or move touches it. Say what the cache costs: a grant near the top of a big workspace invalidates a lot of it.</li>
  <li><strong>Explain the answer.</strong> Return which grant, on which page, gave the access, so the share menu can say "Can edit, from Engineering".</li>
  <li><strong>Deny rules.</strong> An explicit "no access" that beats inherited grants is another way to do level 3. Then the rule is no longer a plain max, and the order of evaluation has to be stated.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./notion-page-permissions.tests.json').then((module) => module.default as TestCase[]),
}
