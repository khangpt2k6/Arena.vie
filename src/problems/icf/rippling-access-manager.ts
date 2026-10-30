import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './rippling-access-manager.leetcode.json'
import referenceJavaScript from './rippling-access-manager.reference.js?raw'
import referencePython from './rippling-access-manager.reference.py?raw'
import starterJavaScript from './rippling-access-manager.starter.js?raw'
import starterPython from './rippling-access-manager.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>Implement an access control system, <code>AccessManager</code>. Employees
are granted access to resources. There are three <strong>access types</strong>:
<code>"READ"</code>, <code>"WRITE"</code> and <code>"ADMIN"</code>. Each level
adds methods to the same class.</p>
<p>Employee ids and resource ids are strings of letters and digits. Ids are
never registered: an id exists as soon as access is granted on it.</p>
<p>Each case is two lines: the operations, then their arguments. The judge
creates the object with the first operation and calls the rest in order. The
expected output is the return value of each call, with <code>null</code> for
the constructor.</p>
`

const source = `
<p>A Rippling low level design round for SDE-1, reported four times on
LeetCode Discuss between August 2025 and February 2026. All four are SDE-1
loops, at least three of them onsite, one in Bangalore. None is an intern
loop.</p>
<ul>
  <li><a href="https://leetcode.com/discuss/post/7407586/rippling-sde-1-interview-experience-by-a-yie9/" target="_blank" rel="noreferrer">SDE-1, December 2025</a>,
  a 60 minute LLD round, lays out the prompt: employees, resources and three
  access types, READ, WRITE and ADMIN, behind four methods.
  <code>grant_access</code> adds one type on one resource, and a person may
  hold several types on it. <code>revoke_access</code> takes one type away,
  or all of them when the type passed is None. <code>retrieve_access</code>
  lists what an employee holds on a resource, or nothing.
  <code>retrieve_resources</code> lists every resource they can reach. A
  commenter's answer was a
  <code>Map&lt;EmployeeID, Map&lt;ResourceID, Set&lt;AccessType&gt;&gt;&gt;</code>.</li>
  <li><a href="https://leetcode.com/discuss/post/7069356/rippling-interview-experience-sde-i-onsi-tmae/" target="_blank" rel="noreferrer">SDE I onsite, August 2025</a>:
  grant, revoke and get. The candidate had to cover all the use cases and
  present an optimized solution, and the interviewer was happy with it.</li>
  <li><a href="https://leetcode.com/discuss/post/7494610/rippling-sde-1-interview-experience-jan-dljaj/" target="_blank" rel="noreferrer">SDE-1, January 2026</a>:
  "something similar to Resource Access management" in the LLD round.</li>
  <li><a href="https://leetcode.com/discuss/post/7602654/rippling-sde1-interview-experience-compe-dmgj/" target="_blank" rel="noreferrer">SDE-1 onsite, Bangalore, February 2026</a>:
  a "Resource Manager" LLD round. The post gives no more detail, so it may be
  a different prompt.</li>
</ul>
<p>Our choices, not the reports': camelCase names, a boolean result on
grant and revoke, refusing unknown types, the READ, WRITE, ADMIN output order
and the string order of resources. No report mentions a follow-up, so this
stops at two levels and the editorial lists extensions to be ready for.</p>
`

export const ripplingAccessManager: Problem = {
  slug: 'rippling-access-manager',
  title: 'Employee Access Management',
  difficulty: 'Medium',
  budgetMinutes: 30,
  companies: ['rippling'],
  category: 'icf',
  group: 'simulation',
  topics: ['Hash map', 'Set', 'Design', 'Access control'],
  oopFocus: [
    'Pick the nested map that makes every question a direct lookup',
    'Validate input before touching state, so a refused call leaves nothing behind',
    'Keep the data clean on every write, so reads never have to filter',
  ],
  summary:
    'Rippling SDE-1 LLD round: grant READ, WRITE and ADMIN access per employee and resource, read it back in a fixed order, then revoke one type or all of them.',
  source,
  description,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 15,
      title: 'Grant and look up',
      goal: 'A nested map with exact return values',
      description: 'Grant access types and read back what an employee holds.',
      statement: `
<p>Implement the <code>AccessManager</code> class:</p>
<ul>
  <li><code>AccessManager()</code> starts with no access granted to anyone.</li>
  <li><code>boolean grantAccess(string employeeId, string resourceId, string accessType)</code> gives the employee that type of access to the resource and returns <code>true</code>. It returns <code>false</code> and changes nothing when the employee already holds that type on that resource, or when <code>accessType</code> is not one of <code>"READ"</code>, <code>"WRITE"</code> and <code>"ADMIN"</code>.</li>
  <li><code>list&lt;string&gt; retrieveAccess(string employeeId, string resourceId)</code> returns the types the employee holds on the resource, always in the order <code>"READ"</code>, <code>"WRITE"</code>, <code>"ADMIN"</code>. If there are none, return an empty list.</li>
  <li><code>list&lt;string&gt; retrieveResources(string employeeId)</code> returns every resource on which the employee holds at least one type, sorted by id. If there are none, return an empty list.</li>
</ul>
<ul>
  <li>The types are independent. An employee can hold any mix of the three on one resource. Holding <code>"ADMIN"</code> does not give <code>"READ"</code> or <code>"WRITE"</code>.</li>
  <li>Ids and types are case sensitive: <code>"read"</code> is not a type, and <code>"E1"</code> and <code>"e1"</code> are two employees.</li>
  <li>Resource ids sort as strings by character code, so <code>"R10"</code> comes before <code>"R2"</code> and capital letters come before lowercase ones.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= employeeId.length, resourceId.length &lt;= 10</code>, letters and digits.</li>
  <li><code>0 &lt;= accessType.length &lt;= 10</code>, printable ASCII.</li>
  <li>At most <code>10<sup>3</sup></code> calls per case.</li>
</ul>
<p><strong>Follow-up:</strong> when would you keep each employee's resources
sorted as they are granted, instead of sorting on every
<code>retrieveResources</code> call? What does that cost the other
methods?</p>
`,
    },
    {
      level: 2,
      minutes: 15,
      title: 'Revoke',
      goal: 'Take access away, one type or all of them',
      description: 'Remove one access type, or every type on a resource.',
      statement: `
<p>Access can now be revoked. All level 1 rules still apply.</p>
<p>Implement <code>boolean revokeAccess(string employeeId, string resourceId, string accessType)</code>.
<code>accessType</code> may be <code>null</code> (<code>None</code> in Python).</p>
<ul>
  <li>If <code>accessType</code> is <code>"READ"</code>, <code>"WRITE"</code> or <code>"ADMIN"</code>, remove that type from what the employee holds on the resource. Return <code>true</code> if the employee held it.</li>
  <li>If <code>accessType</code> is <code>null</code>, remove every type the employee holds on the resource. Return <code>true</code> if there was at least one.</li>
  <li>In every other case, return <code>false</code> and change nothing. This covers an employee who did not hold what was asked for, and any other <code>accessType</code> string, including <code>""</code>. Only <code>null</code> means every type.</li>
  <li>A revoke affects one employee on one resource.</li>
  <li>Once an employee holds nothing on a resource, that resource no longer appears in <code>retrieveResources</code>, and <code>retrieveAccess</code> returns an empty list for it.</li>
  <li>Revoked access can be granted again. <code>grantAccess</code> then returns <code>true</code>.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>The level 1 constraints hold.</li>
  <li><code>accessType</code> is <code>null</code> or a string of at most 10 printable ASCII characters.</li>
</ul>
<p><strong>Follow-up:</strong> how would you answer "who has access to this
resource?" without looking at every employee, and keep that answer correct
on every grant and revoke?</p>
`,
    },
  ],
  hints: [
    'Nest the maps the way the questions are asked: employee to resource to the set of types. Every method is then one or two lookups.',
    'Check the type before touching any map. A refused grant should not leave an empty entry behind for retrieveResources to find.',
    'For the fixed order, walk the constant list READ, WRITE, ADMIN and keep the ones in the set. Sorting the set alphabetically puts ADMIN first.',
    'Sort the resource ids as plain strings. Do not parse numbers out of them: "R10" before "R2" is the expected order.',
    'When a revoke empties a resource\'s set, delete the resource. Otherwise retrieveResources keeps listing it with no access behind it.',
    'Test for null with is None (or === null), not with a falsy check. "" is a bad type, not a request to revoke everything.',
  ],
  editorial: `
<p>The reports call this an LLD round, and the interviewer wanted "all the use
cases" covered with an optimized solution. The data structure takes a minute.
The marks are in the return values and the edge cases, so state them before
you code and test them out loud.</p>

<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Are the types a hierarchy?</strong> Not here. The prompt says an employee can hold several types on one resource, so ADMIN does not imply READ. A commenter on the report suggested modelling a hierarchy instead. Say which you are building.</li>
  <li><strong>What does a duplicate grant do?</strong> Nothing, and it returns <code>false</code>. Revoking something that is not held also returns <code>false</code>.</li>
  <li><strong>What about an unknown type?</strong> Refused. In Java or TypeScript an enum makes this a compile error. With strings it is a check at the door.</li>
  <li><strong>Do employees and resources have to exist first?</strong> No registration here. An unknown id simply holds nothing.</li>
  <li><strong>What order do the lists come back in?</strong> Types as READ, WRITE, ADMIN. Resources sorted as strings.</li>
  <li><strong>What does revoking with no type mean?</strong> Everything on that resource. Only <code>null</code> means that, not <code>""</code>.</li>
</ul>

<h3>Level 1: a nested map</h3>
<p>The questions are always asked per employee, then per resource, so nest
the maps in that order. A commenter on the report wrote it as
<code>Map&lt;EmployeeID, Map&lt;ResourceID, Set&lt;AccessType&gt;&gt;&gt;</code>.
Giving each employee a small object that owns its inner map keeps the manager
short:</p>
<pre><code>ACCESS_TYPES = ('READ', 'WRITE', 'ADMIN')

def grantAccess(self, employeeId, resourceId, accessType):
    if accessType not in ACCESS_TYPES:
        return False
    employee = self._employees.setdefault(employeeId, EmployeeAccess())
    return employee.grant(resourceId, accessType)

# EmployeeAccess
def types_on(self, resource_id):
    held = self._held.get(resource_id, set())
    return [t for t in ACCESS_TYPES if t in held]</code></pre>
<p>The fixed order comes from walking the constant tuple, not from sorting the
set: alphabetical order would put ADMIN first. Validate before
<code>setdefault</code>, or a refused grant creates an employee with an empty
map. Return a new list every time, never the internal set, so a caller cannot
change the state through it.</p>
<p><code>grantAccess</code> and <code>retrieveAccess</code> are O(1), since
there are only three types. <code>retrieveResources</code> is O(r log r) for
an employee with r resources.</p>

<h3>Level 2: revoke, and keep the map clean</h3>
<pre><code>def revoke(self, resource_id, access_type):
    held = self._held.get(resource_id)
    if held is None or (access_type is not None and access_type not in held):
        return False
    if access_type is None:
        held.clear()
    else:
        held.remove(access_type)
    if not held:
        del self._held[resource_id]
    return True</code></pre>
<p>Deleting a resource whose set is empty is the one line that matters. Leave
it out and <code>retrieveResources</code> lists resources the employee can no
longer reach, or has to filter empty sets on every call. Keeping the invariant
on the write side ("every set in the map is non-empty") means no read ever
has to check. <code>revokeAccess</code> is O(1).</p>

<h3>Common traps</h3>
<ul>
  <li>Returning the set itself, or <code>sorted(held)</code>, from <code>retrieveAccess</code>. The order is fixed, not alphabetical.</li>
  <li>Leaving an empty set behind after the last revoke.</li>
  <li><code>if not accessType:</code> to detect "revoke all", which also catches <code>""</code>.</li>
  <li>Creating entries for refused grants or for lookups. <code>defaultdict</code> on a read path does exactly that.</li>
  <li>Sorting resource ids by the number inside them.</li>
  <li>Treating ADMIN as READ plus WRITE without asking.</li>
</ul>

<h3>Follow-ups to be ready for</h3>
<p>None of the reports names a follow-up, but these are the natural next
questions for this design.</p>
<ul>
  <li><strong>Who has access to a resource?</strong> Keep a second index, resource to employee to types, and update both on every grant and revoke inside one method so they never disagree. The cost is double the memory and two writes per change.</li>
  <li><strong>Roles and groups.</strong> Grant types to a role, assign employees to roles, and answer a lookup as the union of direct grants and role grants. Revoking a direct grant then does not remove what a role gives, which needs saying.</li>
  <li><strong>A hierarchy.</strong> If ADMIN implies WRITE implies READ, store the highest level per resource as an integer and compare. Revoking WRITE from an ADMIN then needs a rule.</li>
  <li><strong>Expiry and audit.</strong> Store a grant time and an expiry with each type, and append every change to a log for auditors.</li>
  <li><strong>Concurrency.</strong> A concurrent map for the outer level and one lock per employee are enough for this shape, since no operation spans two employees. The reverse index above breaks that and needs a lock order.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./rippling-access-manager.tests.json').then((module) => module.default as TestCase[]),
}
