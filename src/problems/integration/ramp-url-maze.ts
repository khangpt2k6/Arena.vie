import type { Problem, TestCase } from '../types'
import referencePython from './ramp-url-maze.reference.py?raw'
import runnerPython from './ramp-url-maze.runner.py?raw'
import starterPython from './ramp-url-maze.starter.py?raw'

const description = `
<h3>Your task</h3>
<p>A maze is served over HTTP. Every room is a URL, and reading a room tells
you whether it is the exit and which rooms you can walk to from it. Find the
exit.</p>
<p>The test harness hands you a client. Use it as it is:</p>
<pre><code>client.get(url)   # returns (status, body)</code></pre>
<p>A room that answers with status <code>200</code> has a body like this:</p>
<pre><code>{
    "is_exit": False,
    "neighbors": ["/hall", "/vault"]
}</code></pre>
<ul>
  <li><code>is_exit</code> is <code>True</code> for an exit room. A maze can have several exits, or none.</li>
  <li><code>neighbors</code> lists the URLs you can go to from this room, in order. Doors are one way: a room does not have to list the room you came from.</li>
  <li>The maze has loops, and many rooms can list the same room.</li>
  <li><code>client.get</code> never raises for an HTTP failure. The failure is in <code>status</code>.</li>
</ul>
<pre><code>class MazeRunner:
    def __init__(self, client)
    def find_exit(self, start_url) -&gt; str | None</code></pre>
<p>The tests judge two things: the URL you return and the number of requests
you made. The client holds a fixed script of responses, so a request the
rules do not call for can also raise an error.</p>
`

const source = `
<p>This is the most reported Ramp phone screen question. An intern
candidate's write-up on
<a href="https://www.aced.io/experiences/ramp-software-engineer-intern-interview-eda007" target="_blank" rel="noreferrer">Aced</a>
(Software Engineer Intern, United States, dated on the page as about four
months before December 2026) lists three rounds: a recruiter screen, an online
assessment, and a phone interview that was an API problem, calling an
endpoint to walk a maze of responses. The candidate's advice is to practice
writing code fast.</p>
<p>The
<a href="https://www.1point3acres.com/interview/problems/company/ramp" target="_blank" rel="noreferrer">1point3acres Ramp question bank</a>
marks an API and BFS question as its one high frequency Ramp entry, at 60
minutes, and a full time phone screen thread from 24 September 2026 is
titled
<a href="https://www.1point3acres.com/interview/thread/1190593" target="_blank" rel="noreferrer">URL Maze Challenge</a>.
PracHub files it as a Ramp technical screen question,
<a href="https://prachub.com/coding-questions/find-an-exit-in-a-url-maze" target="_blank" rel="noreferrer">Find an Exit in a URL Maze</a>
(April 2026), with older entries from July 2025 and a retry variant from
May 2026. Those pages give no level.</p>
<p>What is reconstructed: in the real round you get a live URL and write the
HTTP calls yourself in your own editor. Here the judge hands you a client, so
the request count can be judged. The field names follow PracHub's write-up.
The reports say a failing room is retried a limited number of times, and the
limit of 3 requests is this version's choice. Reports also describe locked
rooms that answer 401 until you send a key found in another room. That part
is left out of the judged levels and covered in the editorial.</p>
`

export const rampUrlMaze: Problem = {
  slug: 'ramp-url-maze',
  title: 'URL Maze',
  difficulty: 'Medium',
  budgetMinutes: 35,
  companies: ['ramp'],
  category: 'integration',
  group: 'algorithms',
  topics: ['Graphs', 'BFS', 'HTTP', 'Retry'],
  oopFocus: [
    'Search a graph you can only see one request at a time',
    'Mark a room as seen when you queue it, so no URL is ever requested twice',
    'Give every failed request one shape, so the search has one thing to handle',
  ],
  summary:
    'Find the exit of a maze whose rooms are URLs: breadth first search through a judge-written HTTP client without requesting a room twice, then survive rooms that fail, vanish or answer with junk.',
  description,
  source,
  levels: [
    {
      level: 1,
      minutes: 20,
      title: 'Find the exit',
      goal: 'Breadth first search over an API',
      description: 'Every room answers. Find the nearest exit with the fewest requests.',
      statement: `
<h3>Your task</h3>
<p>Implement <code>find_exit(start_url)</code>. Return the URL of the
nearest exit room, or <code>None</code> if no exit can be reached from
<code>start_url</code>. At this level every request answers
<code>200</code> with a well formed body.</p>
<h3>Rules</h3>
<ul>
  <li>Search breadth first. Read the start room, then the rooms one door away, then the rooms two doors away, and so on.</li>
  <li>Among rooms at the same distance, read them in the order you first found them: the neighbors of an earlier room before the neighbors of a later room, and each <code>neighbors</code> list from left to right.</li>
  <li>Return the first exit you read, and stop there. Do not make another request.</li>
  <li>Request each URL at most once. A room can be listed by many rooms, and a room can list itself.</li>
  <li>The start room can be the exit.</li>
</ul>
<h3>Example</h3>
<pre><code>/lobby  -&gt;  neighbors ["/hall", "/vault"]
/hall   -&gt;  neighbors ["/exit"]
/vault  -&gt;  neighbors []
/exit   -&gt;  is_exit True

MazeRunner(client).find_exit("/lobby")   # "/exit", after 4 requests</code></pre>
<p>The requests are <code>/lobby</code>, <code>/hall</code>,
<code>/vault</code>, <code>/exit</code>, in that order.</p>
`,
    },
    {
      level: 2,
      minutes: 15,
      title: 'Rooms that fail',
      goal: 'Retry what is temporary, skip what is final',
      description: 'Some rooms now answer with an error or with junk.',
      statement: `
<h3>Your task</h3>
<p>Same method, same search order. Now a request can fail, and
<code>find_exit</code> has to keep going.</p>
<h3>New rules</h3>
<ul>
  <li><strong>A 5xx status</strong> (500, 502, 503) is temporary. Request the same URL again at once. Make at most 3 requests for one room in total. If the third one also fails, the room is a dead end.</li>
  <li><strong>Any other status that is not 200</strong> (404, 401, 403) is final. The room is a dead end. Do not retry it.</li>
  <li><strong>A 200 whose body is not an object</strong> (a string or a list, say) is a dead end.</li>
  <li>In a body that is an object, a missing or <code>None</code> <code>is_exit</code> means the room is not an exit, and a missing or <code>None</code> <code>neighbors</code> means it has no doors.</li>
  <li>A dead end is not an exit and leads nowhere. Go on with the rest of the search. Never request a dead end again, even when another room lists it.</li>
  <li>If the start room is a dead end, return <code>None</code>.</li>
</ul>
<p>Retries count as requests. The tests also report how many failed
responses the maze served, as an <code>errors</code> line.</p>
<h3>Why this is harder</h3>
<p>In level 1 you could write <code>status, body = client.get(url)</code>
and use <code>body</code> right away. Now the body of a failed request is
<code>None</code>, a retry must not put the room in the queue a second time,
and a room that failed for good must stay marked as seen.</p>
<h3>Example</h3>
<pre><code>/lobby   -&gt;  200, neighbors ["/lift", "/stairs"]
/lift    -&gt;  503, then 503, then 200 with neighbors ["/roof"]
/stairs  -&gt;  200, neighbors []
/roof    -&gt;  200, is_exit True

MazeRunner(client).find_exit("/lobby")   # "/roof", after 6 requests, 2 of them failed</code></pre>
`,
    },
  ],
  hints: [
    'Level 1: this is breadth first search. The only new thing is that a node\'s edges cost a request to see.',
    'Keep a queue of URLs to read and a set of URLs you have already queued. Add a URL to the set at the moment you queue it, not when you read it.',
    'Check is_exit right after reading a room, before touching its neighbors, and return at once. One extra request fails the call count.',
    'Level 2: put the request in one private helper that returns the room as a dict, or None for a dead end. The search loop then has a single extra line: skip None.',
    'In that helper, loop at most 3 times. A 200 ends the loop with the body, if it is a dict. A status outside 500 to 599 ends it with None. Anything else goes around again.',
    'Read fields with body.get, so a missing key and a None value fall back the same way.',
  ],
  editorial: `
<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Can the maze loop?</strong> Yes. Without a visited set the search never ends.</li>
  <li><strong>Any exit, or the nearest?</strong> The nearest, which is what makes this breadth first and not depth first. In the real round ask, since a depth first search is a few lines shorter.</li>
  <li><strong>Which failures are worth a retry?</strong> Server errors, 5xx. A 404 will be a 404 next time too.</li>
  <li><strong>How many retries?</strong> Ask for a number. Here it is 3 requests in total.</li>
  <li><strong>What does a broken body look like?</strong> Anything that is not an object. Decide once what to do with it and do the same thing everywhere.</li>
</ul>

<h3>Level 1: breadth first search</h3>
<pre><code>def find_exit(self, start_url):
    seen = {start_url}
    queue = deque([start_url])
    while queue:
        url = queue.popleft()
        status, room = self._client.get(url)
        if room.get('is_exit'):
            return url
        for neighbor in room.get('neighbors') or []:
            if neighbor not in seen:
                seen.add(neighbor)
                queue.append(neighbor)
    return None</code></pre>
<p>A queue reads rooms in the order they were found, which is exactly the
order the rules ask for. The set does two jobs: it breaks loops, and it
stops a room that three others point at from being queued three times.</p>
<p>The URL goes into <code>seen</code> when it is queued. Mark it when it is
read instead, and a room listed by two rooms of the same distance sits in
the queue twice and is requested twice.</p>
<p>The request count is one per room read, at most the number of rooms. In
a real round that is the number the interviewer cares about, since every
request is a network round trip.</p>

<h3>Level 2: one shape for every failure</h3>
<p>Do not spread status checks through the search. Put the request in one
helper with one promise: it returns the room as a dict, or
<code>None</code>.</p>
<pre><code>MAX_ATTEMPTS = 3

def _read(self, url):
    for _attempt in range(MAX_ATTEMPTS):
        status, body = self._client.get(url)
        if status == 200:
            return body if isinstance(body, dict) else None
        if not 500 &lt;= status &lt; 600:
            return None
    return None</code></pre>
<p>The search changes by two lines: call <code>self._read(url)</code>, and
<code>continue</code> when it returns <code>None</code>. Nothing else moves.
A dead end stays in <code>seen</code> because it was added when it was
queued, so no other room can queue it again.</p>
<p>The three returns are the three kinds of answer. A good 200 is a room. A
bad 200 or a final status is a dead end now. A 5xx is a dead end only after
the loop runs out.</p>

<h3>Common traps</h3>
<ul>
  <li>Depth first search. It finds an exit, but not the nearest one, and the request count differs.</li>
  <li>Marking rooms as seen when they are read. Correct answer, too many requests.</li>
  <li>Reading all the neighbors of a room before checking whether the room itself is the exit.</li>
  <li>Retrying a 404. It costs two requests that cannot help.</li>
  <li>Counting retries instead of requests. "At most 3 requests" is 2 retries.</li>
  <li>Removing a failed room from <code>seen</code> so it can be tried again later. Another room that lists it would then spend up to 3 more requests on it.</li>
  <li><code>body["neighbors"]</code> on a body that has no such key.</li>
</ul>

<h3>Follow-ups the interviewer may reach for</h3>
<ul>
  <li><strong>Locked rooms.</strong> Reported for this question: a room answers 401 until the request carries a key, and some rooms hand out a key in their body. If you hold one key at a time, the state of the search is the pair (url, key), not the URL alone, because the same room can be worth a second visit with a different key. The visited set holds pairs.</li>
  <li><strong>Wait between retries.</strong> Back off: 1 second, 2, 4, with a little random jitter, and honour a <code>Retry-After</code> header when there is one.</li>
  <li><strong>Return the path, not only the exit.</strong> Keep a <code>parent</code> map filled when a room is queued, and walk it back from the exit.</li>
  <li><strong>Make it faster.</strong> Read one whole distance level concurrently, with a cap on open requests. The order of results inside a level then needs care if ties matter.</li>
  <li><strong>The maze is huge.</strong> The visited set is the memory cost. Talk about a depth limit or a request budget.</li>
</ul>
`,
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  loadTests: () => import('./ramp-url-maze.tests.json').then((module) => module.default as TestCase[]),
}
