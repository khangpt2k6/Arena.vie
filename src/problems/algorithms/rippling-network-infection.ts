import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './rippling-network-infection.leetcode.json'
import referenceJavaScript from './rippling-network-infection.reference.js?raw'
import referencePython from './rippling-network-infection.reference.py?raw'
import starterJavaScript from './rippling-network-infection.starter.js?raw'
import starterPython from './rippling-network-infection.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>A company network has <code>n</code> computers numbered <code>0</code> to
<code>n - 1</code>. Each entry <code>[a, b]</code> in <code>connections</code>
is a cable between computers <code>a</code> and <code>b</code>, and a cable
works in both directions.</p>
<ul>
  <li>No cable joins a computer to itself. The same pair can be joined by more than one cable, which changes nothing.</li>
  <li><code>infected</code> lists the computers a virus is on at the start. No computer is listed twice.</li>
  <li>The virus spreads along cables: an infected computer infects every computer it has a cable to.</li>
</ul>
<p>Each level adds one method to <code>class Solution</code> in Python, or one
function in JavaScript.</p>
`

const source = `
<p>InterviewDB lists "Network Infection" as a Rippling coding question from a
phone screen
(<a href="https://www.interviewdb.io/question/rippling/network-infection" target="_blank" rel="noreferrer">interviewdb.io</a>).
The listing rests on one report, dated 3 October 2026, and InterviewDB does
not tag the level.</p>
<p>The question text is locked behind the site's points and no public write-up
was found, so this statement is reconstructed from the name alone. It uses the
standard form of the infection spread question on a graph: the minutes until
a virus reaches every computer (the graph form of LeetCode 994, Rotting
Oranges), then which infected computer to clean so the fewest end up infected
(LeetCode 924, Minimize Malware Spread), then the same choice when that
computer is taken out of the network entirely (LeetCode 928) as a stretch. The
edge list input, the numbering from 0 and the tie rule are this version's
choices. Ask about all three in the real round.</p>
<p>DoorDash asks a close relative. A candidate wrote on
<a href="https://leetcode.com/discuss/post/7401058/" target="_blank" rel="noreferrer">LeetCode Discuss</a>
in December 2025 that their phone screen had them build an adjacency map
for a tree and return how long it takes to flood the tree, which is level 1
here with one starting node and no cycles (LeetCode 2385 has the same
shape). The post gives no level.</p>
`

export const ripplingNetworkInfection: Problem = {
  slug: 'rippling-network-infection',
  title: 'Network Infection',
  difficulty: 'Medium',
  budgetMinutes: 35,
  companies: ['rippling', 'doordash'],
  category: 'algorithm',
  group: 'algorithms',
  topics: ['Graphs', 'BFS', 'Connected components', 'Union-find'],
  oopFocus: [
    'Seed one breadth first search with every source instead of running one per source',
    'Reduce what the spread reaches to connected components, computed once',
    'Work out what each choice changes per component instead of simulating every choice',
  ],
  summary:
    'A virus spreads over a network of computers: count the minutes until it reaches everyone, pick the infected computer to clean so the fewest end up infected, then pick the one to remove from the network outright.',
  source,
  description,
  functional: true,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 15,
      title: 'Minutes to infect everyone',
      goal: 'One breadth first search from every infected computer at once',
      description: 'Count the minutes until the virus reaches every computer.',
      statement: `
<p>The virus spreads one minute at a time. During each minute, every infected
computer infects every computer it has a cable to. A computer infected during
a minute starts spreading in the next one.</p>
<p>Return the number of minutes until every computer is infected. Return
<code>0</code> when every computer is infected at the start, and
<code>-1</code> when some computer can never be infected.</p>
<p>Write <code>infectionTime(n, connections, infected)</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= n &lt;= 10<sup>5</sup></code></li>
  <li><code>0 &lt;= connections.length &lt;= 2 * 10<sup>5</sup></code></li>
  <li><code>connections[i] = [a, b]</code> with <code>0 &lt;= a, b &lt; n</code> and <code>a != b</code></li>
  <li><code>1 &lt;= infected.length &lt;= n</code>, each value in <code>[0, n - 1]</code>, all distinct</li>
</ul>
<p><strong>Follow-up:</strong> one search per infected computer is
O(k(n + m)) for <code>k</code> infected computers and <code>m</code> cables,
and stepping minute by minute over every infected computer is O(T n) for
<code>T</code> minutes. A hidden case has 2,800 infected computers and a tail
of 2,700 computers in a line, which is too slow for both. Can you do it in
O(n + m), without recursion?</p>
`,
    },
    {
      level: 2,
      minutes: 20,
      title: 'Clean one computer',
      goal: 'Find the components a single cleaning actually saves',
      description: 'Pick the infected computer to clean that leaves the fewest infected.',
      statement: `
<p>Before the virus spreads, you may clean exactly one computer from
<code>infected</code>. Cleaning does not take it out of the network: it keeps
its cables, and the spread can infect it again like any other clean
computer.</p>
<p>Then the virus spreads until nothing changes. At the end, a computer is
infected when a path of cables joins it to a computer that was still infected
at the start.</p>
<p>Return the computer to clean that makes the final number of infected
computers as small as possible. When several choices give the same number,
including when no choice helps at all, return the smallest index.</p>
<p>Write <code>bestToClean(n, connections, infected)</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>The same as level 1.</li>
</ul>
<p><strong>Follow-up:</strong> simulating the spread once per choice is
O(k(n + m)), and a hidden case has 3,509 infected computers among 7,910. Can
you answer with one pass over the network?</p>
`,
    },
    {
      level: 3,
      minutes: 15,
      stretch: true,
      title: 'Remove one computer',
      goal: 'Components of the clean computers, and who reaches each one',
      description: 'Pick the infected computer to take out of the network, cables and all.',
      statement: `
<p>This time the chosen computer is removed from the network before the virus
spreads, together with every cable it has. It is not counted at the end,
because it is no longer in the network.</p>
<p>The rest is as in level 2. Choose exactly one computer from
<code>infected</code>, let the virus spread until nothing changes, and return
the choice that leaves the fewest infected computers. When several choices
give the same number, return the smallest index.</p>
<p>Write <code>bestToIsolate(n, connections, infected)</code>.</p>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li>The same as level 1.</li>
</ul>
<p><strong>Follow-up:</strong> removing each candidate and simulating again is
O(k(n + m)), too slow for a hidden case with 2,708 infected computers. Can you
find, for every clean part of the network, which infected computers reach it,
in one pass?</p>
`,
    },
  ],
  hints: [
    'Build an adjacency list once, adding every cable in both directions. All three levels walk the same list.',
    'For level 1, do not search from each infected computer on its own. Put all of them in one queue at minute 0 and run a single breadth first search. Each computer is reached first from its nearest infected computer, and that is the minute it gets infected.',
    'The answer is the largest minute the search assigns. If the search reaches fewer than n computers, one of them can never be infected, so return -1.',
    'For level 2, the spread fills whole connected components. Label every component once, then count its size and how many infected computers it starts with.',
    'Cleaning a computer saves its component only when it is the only infected computer there. With two or more, the others infect it again. Take the largest component with exactly one, the smallest index on a tie, and the smallest infected index when no component qualifies.',
    'For level 3, find the components of the clean computers alone, skipping the infected ones. For each component, collect the set of infected computers with a cable into it.',
    'A clean component reached by exactly one infected computer is saved by removing that one. One computer can be the only way into several components, so add their sizes before comparing.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Are the cables directed?</strong> No. Each cable goes into the adjacency list both ways.</li>
  <li><strong>What is a minute?</strong> One step along a cable. A computer infected at minute <code>t</code> infects its neighbors at minute <code>t + 1</code>, so the answer is the largest distance from a computer to its nearest infected one.</li>
  <li><strong>Can a cleaned computer be infected again?</strong> In level 2, yes: it stays in the network with its cables. Level 3 removes it with its cables, and that is the whole difference between LeetCode 924 and 928.</li>
  <li><strong>What breaks ties?</strong> The smallest index. When no choice saves anything, the answer is still a computer: the smallest index in <code>infected</code>, not the first one listed.</li>
  <li><strong>Does the removed computer count in level 3?</strong> No, but every choice removes one infected computer, so it does not change which choice is best.</li>
  <li><strong>How big?</strong> Up to 10<sup>5</sup> computers, and a line is a valid network, so nothing should recurse.</li>
</ul>

<h3>Level 1: one search from every source</h3>
<pre><code>def infectionTime(self, n, connections, infected):
    neighbors = [[] for _ in range(n)]
    for a, b in connections:
        neighbors[a].append(b)
        neighbors[b].append(a)
    minute = [-1] * n
    for computer in infected:
        minute[computer] = 0
    queue = list(infected)
    for computer in queue:            # the list grows while we walk it
        for nxt in neighbors[computer]:
            if minute[nxt] &lt; 0:
                minute[nxt] = minute[computer] + 1
                queue.append(nxt)
    return max(minute) if len(queue) == n else -1</code></pre>
<p>Seeding the queue with every infected computer is the same as adding one
extra computer with a cable to each of them and searching from it. The queue
still holds computers in order of distance, so each one is reached first from
its nearest source. Every computer enters the queue once, which is why
<code>len(queue) == n</code> says that everyone was reached.</p>
<p>In JavaScript, read the queue with an index instead of
<code>shift()</code>, which is O(n) per call and turns the search
quadratic.</p>

<h3>Level 2: components with one infected computer</h3>
<p>Once the spread finishes, a component is either fully infected or fully
clean, and it is infected when it started with at least one infected
computer. Cleaning <code>c</code> changes the outcome only when
<code>c</code> was the only infected computer in its component. Then the whole
component stays clean. Otherwise another infected computer there infects
<code>c</code> again, and nothing changes.</p>
<pre><code>def components(neighbors, skip):
    label = [-1] * len(neighbors)
    count = 0
    for start in range(len(neighbors)):
        if label[start] &gt;= 0 or skip[start]:
            continue
        label[start] = count
        queue = [start]
        for computer in queue:
            for nxt in neighbors[computer]:
                if label[nxt] &lt; 0 and not skip[nxt]:
                    label[nxt] = count
                    queue.append(nxt)
        count += 1
    return label

def bestToClean(self, n, connections, infected):
    label = components(neighbors_of(n, connections), [False] * n)
    size = Counter(label)
    sources = Counter(label[c] for c in infected)

    def saved(c):
        return size[label[c]] if sources[label[c]] == 1 else 0

    return min(infected, key=lambda c: (-saved(c), c))</code></pre>
<p>The key <code>(-saved, index)</code> carries both tie rules: equal savings
go to the smaller index, and when nothing can be saved every candidate scores
0 and the smallest index wins. Union-find gives the same labels, and is the
natural choice if cables arrive one at a time.</p>

<h3>Level 3: who reaches each clean component</h3>
<p>Removing <code>c</code> also removes its cables, so it can cut the network
apart. Look at the clean computers alone. Each component of them is infected
in the end exactly when some remaining infected computer has a cable into it.
So a clean component reached by one infected computer only is saved by
removing that one, and a component reached by two or more is lost
whichever is removed.</p>
<pre><code>def bestToIsolate(self, n, connections, infected):
    neighbors = neighbors_of(n, connections)
    is_infected = [False] * n
    for c in infected:
        is_infected[c] = True
    label = components(neighbors, is_infected)    # clean computers only
    size = Counter(label)
    touching = defaultdict(set)
    for c in infected:
        for nxt in neighbors[c]:
            if not is_infected[nxt]:
                touching[label[nxt]].add(c)
    saved = Counter()
    for part, sources in touching.items():
        if len(sources) == 1:
            saved[next(iter(sources))] += size[part]
    return min(infected, key=lambda c: (-saved[c], c))</code></pre>
<p>The other infected computers stay infected whatever is removed, and so
does everything they reach, which is why only the clean components matter.
<code>touching</code> holds sets, not counts, because one infected computer
can have several cables into the same component. And one computer can be the
only way into several components, so their sizes add up.</p>
<p>The first level 3 example shows why the level 2 answer is wrong here. In the line
0-1-2 with 0 and 1 infected, cleaning 1 saves nothing, since 0 infects it
again. Removing 1 cuts 2 off from 0.</p>

<h3>Complexity</h3>
<ul>
  <li>Level 1: O(n + m) time and space for <code>n</code> computers and <code>m</code> cables. Each computer is queued once and each cable is looked at twice.</li>
  <li>Level 2: O(n + m) for the labels, then O(k) to score the <code>k</code> infected computers.</li>
  <li>Level 3: O(n + m). The sets in <code>touching</code> hold at most one entry per cable.</li>
</ul>

<h3>Common traps</h3>
<ul>
  <li>One breadth first search per infected computer, then the minimum per computer. Correct, and O(k(n + m)).</li>
  <li>Stepping minute by minute over the whole infected set. Correct, and slow on a long line, where the minutes alone reach n.</li>
  <li>A recursive DFS. It does not give minutes, and a line of thousands of computers passes Python's recursion limit.</li>
  <li>Taking the largest minute without checking that everyone was reached. An unreached computer holds -1, which never shows up as the largest.</li>
  <li>Simulating the spread once per candidate in levels 2 and 3.</li>
  <li>In level 2, choosing the computer in the largest component even when that component has a second infected computer.</li>
  <li>Returning <code>infected[0]</code> when nothing helps, or breaking ties by list order instead of index.</li>
  <li>In level 3, counting cables into a component instead of distinct infected computers, or keeping only the largest component per computer instead of the sum.</li>
</ul>

<h3>Follow-ups interviewers push</h3>
<ul>
  <li><strong>Cables with delays.</strong> If cable <code>i</code> takes <code>w[i]</code> minutes, level 1 becomes multi-source Dijkstra: push every infected computer onto the heap at time 0. With delays of only 0 or 1, a deque does it in O(n + m).</li>
  <li><strong>Recovery.</strong> If an infected computer recovers after <code>r</code> minutes and is then immune, the spread does not change for <code>r &gt;= 1</code>, since every neighbor is infected in the first minute anyway. The question becomes how many are infected at a given minute, which the BFS minutes answer directly. If recovered computers can be infected again, the state can cycle, so simulate by frontier and say how you would stop.</li>
  <li><strong>Firewalls.</strong> Some computers can never be infected. Never queue them, so they block the spread, and decide with the interviewer whether they count when checking that everyone was reached.</li>
  <li><strong>The infection order.</strong> Return the computers grouped by the minute they are infected. The queue is already in that order. Process it one minute's frontier at a time to cut it into groups, and sort each group if the order inside a minute matters.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./rippling-network-infection.tests.json').then((module) => module.default as TestCase[]),
}
