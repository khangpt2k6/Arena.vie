import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './linkedin-connection-distance.leetcode.json'
import referenceJavaScript from './linkedin-connection-distance.reference.js?raw'
import referencePython from './linkedin-connection-distance.reference.py?raw'
import starterJavaScript from './linkedin-connection-distance.starter.js?raw'
import starterPython from './linkedin-connection-distance.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>LinkedIn shows how far apart two members are: 1st for a direct
connection, 2nd for a connection of a connection, and so on. The graph comes
as a map from each user to the users they are connected to:</p>
<pre><code>Bob:   ["Alice", "John"]
Alice: ["Bob", "Frank", "Lucy"]
Frank: ["Alice"]
John:  ["Bob", "Jenny"]
Jenny: ["John", "Lucy"]
Lucy:  ["Jenny", "Alice"]</code></pre>
<p>Connections go both ways: if Bob lists Alice, Alice lists Bob. Level 1
finds the distance between two users, level 2 the chain of users itself, and
level 3 suggests new connections by counting mutual ones.</p>
<p>Each level is a method of <code>class Solution</code> in Python, or a
function in JavaScript.</p>
`

const source = `
<p>The question and the example graph above are from a
<a href="https://leetcode.com/discuss/post/7291494/linkedin-phone-screen-senior-software-en-wz2a/" target="_blank" rel="noreferrer">senior Systems Infrastructure phone screen</a>
(October 2025): Bob and Frank are 2 apart, and Lucy and Bob are 2 apart even
though Bob, John, Jenny, Lucy is also a chain. The same statement and example
came up in round 3 of an
<a href="https://leetcode.com/discuss/post/7602797/linkedin-sse-infrastructure-team-rejecte-k2qz/" target="_blank" rel="noreferrer">SSE Infrastructure loop</a>
(February 2026), and as question 2 of a
<a href="https://leetcode.com/discuss/post/7661919/linkedin-sde-ng-vo-by-oavo-9wnq/" target="_blank" rel="noreferrer">virtual onsite post</a>
(March 2026) whose title says SDE 2 while its link points to a new grad
onsite, so its level is unclear.</p>
<p>Levels 2 and 3 follow a
<a href="https://leetcode.com/discuss/post/8475477/linkedin-senior-software-engineer-bangal-2htf/" target="_blank" rel="noreferrer">senior Bangalore loop</a>
(August 2026, offer) whose coding with AI round used an adjacency list of
friendships in three parts: the shortest path between two users as the
sequence of users, the shortest distance, and friend suggestions from mutual
connections. An
<a href="https://leetcode.com/discuss/post/7409539/can-someone-please-rate-my-chances-of-ge-jpyo/" target="_blank" rel="noreferrer">IC2 Apps candidate in the US</a>
(December 2025) had a graph question with a bidirectional BFS follow-up, and
an
<a href="https://leetcode.com/discuss/post/7418491/linkedin-ic2-systems-infra-interview-pro-qjjd/" target="_blank" rel="noreferrer">IC2 Systems Infra candidate</a>
(December 2025) wrote several social network methods, mostly BFS, in the AI
enabled round. None of these is an intern report. The tie-break rules
(the alphabetically first chain, suggestions by count then name) are this
version's choice, so that every case has one right answer. Ask in the real
round which chain they want when there are several.</p>
<p>Intuit asks the same shape. PracHub lists
<a href="https://prachub.com/interview-questions/find-business-degrees-of-separation" target="_blank" rel="noreferrer">"Find Business Degrees of Separation"</a>
as an Intuit Software Engineer technical screen (published April 2026):
QuickBooks business relationships as an undirected graph, return a
shortest path between two businesses and the degree. The
<a href="https://interviewdb.io/question/intuit" target="_blank" rel="noreferrer">InterviewDB Intuit page</a>
has a locked "Business Relationship" entry last reported in September 2026.
No level is given. There the degree counts the businesses in between, so A
to B to C is degree 1.</p>
`

export const linkedinConnectionDistance: Problem = {
  slug: 'linkedin-connection-distance',
  title: 'Connection Distance',
  difficulty: 'Medium',
  budgetMinutes: 40,
  companies: ['linkedin', 'intuit'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Graphs', 'Breadth-first search', 'Hash map', 'Sorting'],
  oopFocus: [
    'Use breadth first search for fewest steps, and mark users seen when they are queued',
    'Record each user\'s parent at discovery to rebuild the chain instead of storing paths',
    'Count mutual connections in one pass over the friends of friends',
  ],
  summary:
    'The degree of connection between two LinkedIn users by breadth first search, then the alphabetically first shortest chain between them, then friend suggestions ranked by mutual connections.',
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 10,
      title: 'How far apart',
      goal: 'Breadth first search, one level at a time',
      description: 'The fewest connections between two users.',
      statement: `
<p>Given <code>graph</code> and two users, return their connection
distance: the fewest steps along connections from <code>userA</code> to
<code>userB</code>.</p>
<ul>
  <li>A user is 0 away from themself, even a user the graph does not list.</li>
  <li>Return <code>-1</code> when there is no chain between them, including when either user is not in <code>graph</code>.</li>
  <li>A user may have an empty list.</li>
</ul>
<p>Write <code>connectionDistance(graph, userA, userB)</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>graph</code> has at most 10<sup>4</sup> users and 5 * 10<sup>4</sup> connections.</li>
  <li>Names are 1 to 10 English letters or digits, case sensitive. No user lists themself or the same user twice.</li>
  <li>Every name in a list is also a key of <code>graph</code>, and connections are mutual.</li>
</ul>
<p><strong>Follow-up:</strong> a hidden case asks for opposite corners of a 14
by 14 grid of users, with a 1 second limit. A depth first search that tries
every chain and keeps the shortest explores an astronomical number of them.
Why does breadth first search find the answer the first time it reaches
<code>userB</code>?</p>
`,
    },
    {
      level: 2,
      minutes: 15,
      title: 'The chain',
      goal: 'Parents at discovery, neighbours in name order',
      description: 'Return the users along a shortest chain.',
      statement: `
<p>Return the chain itself: the list of users from <code>userA</code> to
<code>userB</code>, both included, along a shortest chain.</p>
<ul>
  <li>When several chains are equally short, return the one that comes first alphabetically: compare the chains name by name from <code>userA</code>, and the first name that differs decides. Names compare by character code, so <code>"B"</code> comes before <code>"b"</code>.</li>
  <li>Return <code>[userA]</code> when the two users are the same, and <code>[]</code> when there is no chain.</li>
  <li>The lists in <code>graph</code> are in no particular order.</li>
</ul>
<p>Write <code>connectionPath(graph, userA, userB)</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>The level 1 constraints hold.</li>
</ul>
<p><strong>Follow-up:</strong> can you get the tie-break for free from the order
of the search, without collecting every shortest chain and sorting them?</p>
`,
    },
    {
      level: 3,
      minutes: 15,
      title: 'People you may know',
      goal: 'Count mutual connections two steps out',
      description: 'Suggest new connections ranked by mutual connections.',
      statement: `
<p>Suggest up to <code>k</code> new connections for <code>user</code>. A
candidate is anyone exactly 2 steps away: connected to at least one of
<code>user</code>'s connections, but neither <code>user</code> nor already
connected to them.</p>
<ul>
  <li>Rank the candidates by how many of <code>user</code>'s connections they are connected to, most first. Break ties by name, alphabetically by character code.</li>
  <li>Return the first <code>k</code>, or all of them if there are fewer. Return <code>[]</code> for a user with no connections or not in <code>graph</code>.</li>
</ul>
<p>Write <code>suggestFriends(graph, user, k)</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>The level 1 constraints hold.</li>
  <li><code>1 &lt;= k &lt;= 100</code></li>
</ul>
`,
    },
  ],
  hints: [
    'Level 1: breadth first search from userA. Everyone in the first wave is 1 away, everyone new in the next wave 2 away, and so on.',
    'Mark a user as seen when you put them in the queue, not when you take them out, or the same user can be queued many times.',
    'Level 2: when you first reach a user, remember who you reached them from. Walking those parents back from userB gives the chain in reverse.',
    'For the tie-break, look at each user\'s neighbours in sorted order. With a first in, first out queue, the first time you reach a user is along their alphabetically first shortest chain.',
    'Level 3: loop over user\'s connections, and over each of their connections. Count every name that is not user and not already a connection.',
    'Sort the counted names by count descending, then name ascending, and keep the first k.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Is the graph undirected?</strong> Here yes. LinkedIn follows are one way, connections are mutual. Ask.</li>
  <li><strong>What if a user is missing?</strong> Return -1 here, but say so.</li>
  <li><strong>Which chain when there are several?</strong> The reports do not say. Asking shows you noticed there can be more than one.</li>
  <li><strong>How big?</strong> LinkedIn has around a billion members, and one member's 3rd degree network can be millions. That is what the bidirectional follow-up is about.</li>
</ul>

<h3>Level 1: breadth first search</h3>
<pre><code>def connectionDistance(self, graph, userA, userB):
    if userA == userB:
        return 0
    seen, frontier, distance = {userA}, [userA], 0
    while frontier:
        distance += 1
        nxt = []
        for user in frontier:
            for friend in graph.get(user, []):
                if friend == userB:
                    return distance
                if friend not in seen:
                    seen.add(friend)
                    nxt.append(friend)
        frontier = nxt
    return -1</code></pre>
<p>Breadth first search visits users in order of distance, so the first time
it meets <code>userB</code> is along a shortest chain. Depth first search
finds <em>a</em> chain, not the shortest one; making it find the shortest
means trying every chain. O(V + E) time, O(V) space.</p>

<h3>Level 2: parents at discovery</h3>
<pre><code>parent = {userA: None}
queue = deque([userA])
while queue:
    user = queue.popleft()
    for friend in sorted(graph.get(user, [])):
        if friend in parent:
            continue
        parent[friend] = user
        if friend == userB:
            chain = [friend]
            while parent[chain[-1]] is not None:
                chain.append(parent[chain[-1]])
            return chain[::-1]
        queue.append(friend)
return []</code></pre>
<p>Storing a whole path per queue entry also works and costs O(V * d)
memory; one parent per user is O(V).</p>
<p>Why the sorted neighbours give the alphabetically first chain: by
induction, the users at distance d leave the queue in the order of their
best chains. A user at distance d + 1 is first reached from the earliest of
its parents in that order, which is the parent with the best chain, and
users with the same parent are queued in name order. So every user's
recorded chain is its best one, and the queue order at the next level holds
too. Sorting costs O(E log E) in total.</p>
<p>The tempting shortcut is the reverse: search from <code>userB</code> and
walk forward choosing the smallest name at each step. That picks the
alphabetically first chain read from the <em>other</em> end, which is a
different chain. A hidden case catches it.</p>

<h3>Level 3: count mutual connections</h3>
<pre><code>friends = set(graph.get(user, []))
mutual = {}
for friend in friends:
    for candidate in graph.get(friend, []):
        if candidate != user and candidate not in friends:
            mutual[candidate] = mutual.get(candidate, 0) + 1
return sorted(mutual, key=lambda name: (-mutual[name], name))[:k]</code></pre>
<p>O(sum of the friends' degrees) to count, plus the sort. For a small
<code>k</code> and many candidates, a heap of size <code>k</code> keeps the
sort at O(c log k).</p>

<h3>Complexity</h3>
<ul>
  <li>Level 1: O(V + E) time, O(V) space.</li>
  <li>Level 2: O(V + E log E) with the sorting, O(V) space.</li>
  <li>Level 3: O(D + c log c), D the total degree of user's connections and c the number of candidates.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>Marking users seen when they are dequeued, so a user is queued once per neighbour.</li>
  <li>Forgetting that a user is 0 away from themself, or returning -1 for an unknown user compared with themself.</li>
  <li>JavaScript: <code>localeCompare</code> puts <code>"b"</code> before <code>"B"</code>. Python and this judge compare by character code; use <code>&lt;</code>.</li>
  <li>Level 3: suggesting someone who is already a connection because they are also a friend of a friend.</li>
</ul>

<h3>Follow-ups the interviewer may reach for</h3>
<ul>
  <li><strong>Bidirectional BFS.</strong> Search from both users one level at a time, always expanding the smaller frontier, and stop when the two frontiers meet. With branching factor b and distance d, that is about 2 * b<sup>d/2</sup> users instead of b<sup>d</sup>.</li>
  <li><strong>Only up to 3rd degree.</strong> LinkedIn shows 1st, 2nd and 3rd, and "3rd+" beyond. Cap the search at depth 3.</li>
  <li><strong>The graph does not fit on one machine.</strong> Partition users across machines; each BFS level becomes one round of requests to the partitions holding the frontier.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./linkedin-connection-distance.tests.json').then((module) => module.default as TestCase[]),
}
