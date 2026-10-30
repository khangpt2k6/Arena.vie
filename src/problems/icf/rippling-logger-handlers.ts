import type { LeetCodeSpec, Problem, TestCase } from '../types'
import { leetcodeRunners } from '../leetcode'
import spec from './rippling-logger-handlers.leetcode.json'
import referenceJavaScript from './rippling-logger-handlers.reference.js?raw'
import referencePython from './rippling-logger-handlers.reference.py?raw'
import starterJavaScript from './rippling-logger-handlers.starter.js?raw'
import starterPython from './rippling-logger-handlers.starter.py?raw'

const leetcode = spec as LeetCodeSpec

const description = `
<p>Implement a logger, <code>Logger</code>, that passes every message it
receives to a list of <strong>handlers</strong>. Each handler processes the
message on its own: most print a changed copy, and one stores it. Each level
adds methods or handler kinds to the same class.</p>
<p>Messages and handler arguments contain only English letters, digits and
spaces. A message can be empty, start or end with spaces, or contain several
spaces in a row.</p>
<p>Each case is two lines: the operations, then their arguments. The judge
creates the object with the first operation and calls the rest in order. The
expected output is the return value of each call, with <code>null</code> for
the constructor and for methods that return nothing.</p>
`

const source = `
<p>A Rippling technical screen reported five times on PracHub between April
and August 2026, for Software Engineer with no level given. It has not been
confirmed for intern loops. Several of the reports say the round allowed AI
tools: one candidate worked on HackerRank with their own AI assistant and IDE
while sharing their screen.</p>
<ul>
  <li><a href="https://prachub.com/interview-experiences/rippling-software-engineer-interview-experience-ai-assisted-logger-handler-screen-on-hackerrank" target="_blank" rel="noreferrer">Technical screen, interviewed July 2026</a>.
  In summary, the logger's handlers each act on their own: one deletes every
  copy of a set string, one cuts the message to N characters, one turns it to
  upper case, and one keeps it in memory instead of printing it. The candidate
  was asked which design pattern fits and how to leave room for new handlers
  later. Part 2 found the kept messages that hold any of several keywords,
  case sensitive, splitting on spaces, returning each match once, with an eye
  on time and space. Part 3 was discussion only: punctuation, fuzzy matching,
  running it in production, and scale. PracHub's write-up of the same report
  adds the worked example used in level 1.</li>
  <li><a href="https://prachub.com/coding-questions/implement-logger-and-card-ranking" target="_blank" rel="noreferrer">Phone screen, April 2026</a>,
  written in Chinese: the same four handlers, and the keyword part only
  discussed, not coded.</li>
  <li><a href="https://prachub.com/coding-questions/implement-a-searchable-logger-pipeline" target="_blank" rel="noreferrer">May 2026</a>
  and July 2026 ("Design an Extensible In-Memory Logger and Keyword Search"
  on PracHub), both technical screens: the handlers run as a pipeline instead, with
  uppercase, prefix and suffix steps, and stored logs carry increasing ids.
  The prompts are locked, so this comes from PracHub's summaries and from
  solutions commenters posted.</li>
  <li><a href="https://prachub.com/interview-questions/design-a-logger-with-independent-handlers" target="_blank" rel="noreferrer">August 2026</a>,
  technical screen: independent handlers again. Only the title and summary
  are public.</li>
</ul>
<p>Our choices, not the reports': the method names, configuring every kind
through one <code>(kind, arg)</code> pair, ids that count stored messages from
1, results in id order, and the exact rules for an empty remove string and
<code>N &lt;= 0</code> (the reports only say these edge cases were probed).
Level 3 joins the pipeline variant to the independent one and is marked
stretch, since no single report coded both.</p>
`

export const ripplingLoggerHandlers: Problem = {
  slug: 'rippling-logger-handlers',
  title: 'Logger with Handlers and Search',
  difficulty: 'Medium',
  budgetMinutes: 30,
  companies: ['rippling'],
  category: 'icf',
  group: 'simulation',
  topics: ['Design', 'Strategy pattern', 'Inverted index', 'Strings'],
  oopFocus: [
    'Put every handler kind behind one interface so the logger never branches on the kind',
    'Keep what a handler does to the text apart from where the result goes',
    'Do the indexing work when a message is stored, not on every lookup',
  ],
  summary:
    'Rippling 2026 phone screen: a logger whose independent handlers remove, truncate, uppercase or store, then an inverted index for any-keyword lookup, then chained handlers.',
  source,
  description,
  leetcode,
  levels: [
    {
      level: 1,
      minutes: 15,
      title: 'Independent handlers',
      goal: 'Four handler kinds behind one interface',
      description: 'Add handlers that print a changed copy of each message, or keep it.',
      statement: `
<p>Implement the <code>Logger</code> class:</p>
<ul>
  <li><code>Logger()</code> creates a logger with no handlers and nothing stored.</li>
  <li><code>void addHandler(string kind, string arg)</code> adds a handler after the ones already added. <code>kind</code> is one of the four kinds below, and <code>arg</code> configures it.</li>
  <li><code>list&lt;string&gt; log(string message)</code> passes <code>message</code> to every handler, in the order they were added, and returns the lines they printed, in that order. If no handler printed anything, return an empty list.</li>
  <li><code>list&lt;string&gt; getStored()</code> returns every stored message, oldest first.</li>
</ul>
<p>The handler kinds:</p>
<ul>
  <li><code>"REMOVE"</code> prints the message with every occurrence of <code>arg</code> removed, in one left to right pass. For example, removing <code>"ab"</code> from <code>"aabb"</code> prints <code>"ab"</code>. Nothing else changes, including spaces. If <code>arg</code> is <code>""</code>, it prints the message unchanged.</li>
  <li><code>"TRUNCATE"</code> prints the first <code>N</code> characters of the message, where <code>arg</code> is the integer <code>N</code> in decimal, such as <code>"10"</code> or <code>"-3"</code>. A message of <code>N</code> characters or fewer prints in full. If <code>N &lt;= 0</code>, it prints <code>""</code>.</li>
  <li><code>"UPPERCASE"</code> prints the message with every letter in uppercase. Its <code>arg</code> is <code>""</code> and is ignored.</li>
  <li><code>"STORE"</code> keeps the message as it was logged and prints nothing. Its <code>arg</code> is <code>""</code> and is ignored.</li>
</ul>
<ul>
  <li>Handlers are independent. Every handler receives the original message, never another handler's output. One handler never changes what another prints.</li>
  <li>A handler sees only the messages logged after it was added.</li>
  <li>A logger can have several handlers of the same kind, each with its own <code>arg</code>.</li>
  <li>Every STORE handler keeps its own copy. With two of them, each message is stored twice.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>0 &lt;= message.length &lt;= 100</code></li>
  <li>A REMOVE <code>arg</code> has at most 10 characters, and a TRUNCATE <code>N</code> is between <code>-100</code> and <code>100</code>.</li>
  <li>At most 20 handlers and at most <code>10<sup>3</sup></code> calls per case.</li>
</ul>
<p><strong>Follow-up:</strong> which design pattern did you use, and what has
to change to add a fifth kind, say one that writes to a file?</p>
`,
    },
    {
      level: 2,
      minutes: 15,
      title: 'Keyword lookup',
      goal: 'Any-keyword lookup over stored messages with an inverted index',
      description: 'Find the stored messages that contain any of a list of keywords.',
      statement: `
<p>Stored messages can now be searched by keyword. All level 1 rules still
apply.</p>
<p>Every stored message has an <strong>id</strong>: its position in
<code>getStored()</code>, counting from 1. The first message stored gets 1,
the next one 2, and so on. The same text stored twice is two messages with
two ids.</p>
<p>Implement <code>list&lt;integer&gt; search(list&lt;string&gt; keywords)</code>.
Return the ids of the stored messages that contain at least one of the
keywords, in ascending order, each id once.</p>
<ul>
  <li>A message contains a keyword if the keyword is one of its words. The words of a message are the runs of characters between its spaces, so <code>"  a  b "</code> has the words <code>"a"</code> and <code>"b"</code>.</li>
  <li>Matching is case sensitive and whole word only: <code>"token"</code> does not match <code>"Token"</code> or <code>"tokens"</code>.</li>
  <li>A message that contains several of the keywords, or one keyword twice, is still returned once. A keyword listed twice changes nothing.</li>
  <li>If the keyword list is empty, return an empty list.</li>
  <li>Only stored messages are searched. STORE keeps the original message, regardless of what the other handlers printed.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>0 &lt;= keywords.length &lt;= 5</code>, and each keyword is 1 to 12 letters and digits.</li>
  <li>The level 1 constraints hold, except that a case can make up to 1,500 calls to <code>log</code> and 1,500 calls to <code>search</code>.</li>
</ul>
<p><strong>Follow-up:</strong> a hidden case runs 1,500 lookups over 1,500
stored messages. How would you optimize the time of each lookup, and what
does that cost in memory?</p>
`,
    },
    {
      level: 3,
      minutes: 15,
      stretch: true,
      title: 'Chained handlers',
      goal: 'A handler built from steps that feed each other',
      description: 'Chain handler steps into a pipeline, and add prefix and suffix kinds.',
      statement: `
<p>Handlers can now be chained, and there are two more kinds. All earlier
rules still apply.</p>
<ul>
  <li><code>"PREFIX"</code> prints <code>arg</code> followed by the message.</li>
  <li><code>"SUFFIX"</code> prints the message followed by <code>arg</code>.</li>
  <li><code>void addChain(list&lt;string&gt; kinds, list&lt;string&gt; args)</code> adds one handler made of <strong>steps</strong>, after the handlers already added. Step <code>i</code> is the kind <code>kinds[i]</code> configured with <code>args[i]</code>, as in <code>addHandler</code>.</li>
</ul>
<p>A chain passes the message through its steps in order:</p>
<ul>
  <li>The first step gets the original message. Every later step gets the previous step's result instead of printing it.</li>
  <li>After the last step, the chain prints the result once.</li>
  <li>If the last step is <code>"STORE"</code>, the chain stores the result instead and prints nothing. <code>"STORE"</code> only appears as the last step.</li>
  <li>A chain of one step behaves exactly like <code>addHandler</code> with that step.</li>
  <li>A chain is one handler among the others. It receives the original message like every handler. No other handler sees its steps' results.</li>
  <li>A result it stores gets the next id like any stored message. <code>search</code> matches the words of that stored text: after <code>["UPPERCASE", "STORE"]</code>, only uppercase keywords find it.</li>
</ul>
<!-- examples -->
<p><strong>Constraints:</strong></p>
<ul>
  <li><code>1 &lt;= kinds.length == args.length &lt;= 6</code></li>
  <li>A PREFIX or SUFFIX <code>arg</code> has at most 10 characters.</li>
  <li>The earlier constraints hold, with chains counted as handlers.</li>
</ul>
<p><strong>Follow-up:</strong> if messages could contain punctuation, and a
search for <code>"ok"</code> should find <code>"ok,"</code>, how would you
split text into words so that stored messages and keywords are split the same
way?</p>
`,
    },
  ],
  hints: [
    'The kinds differ only in what they do with one message. Give every handler the same method, handle(message), that returns the line to print or nothing, and let log loop over the handlers.',
    'Pass each handler the original message, not the previous handler\'s output. The worked example only comes out right that way: REMOVE, TRUNCATE and UPPERCASE all start from "user secret token ok".',
    'A negative slice bound counts from the end: text[:-3] in Python and text.slice(0, -3) in JavaScript both keep most of the text. Clamp N at 0 first.',
    'For lookups, build an inverted index when a message is stored: each word maps to the ids of the messages that contain it. Ids only grow, so every list is already sorted.',
    'A lookup is the union of its keywords\' lists. Collect them in a set so a message with two keywords comes back once, then sort.',
    'For chains, split a handler into a transform (text to text) and a sink (print or store). A chain is a transform that runs other transforms in order, and STORE is just the other sink.',
  ],
  editorial: `
<p>The code here is short. What the reports say gets graded is the design
(one interface, a logger that never branches on the kind), the handler edge
cases, and whether the lookup is built for speed rather than as a scan. Expect
to be asked which pattern you used and why.</p>

<h3>Clarify before you write anything</h3>
<ul>
  <li><strong>Do handlers see the original message or the previous handler's output?</strong> The original, here. The worked example settles it: <code>"user secre"</code> is the original cut to 10 characters, not the REMOVE output cut. Some versions of this round chain them instead, which is level 3.</li>
  <li><strong>What does REMOVE do with the spaces around a match?</strong> Nothing. Removing <code>"secret"</code> leaves two spaces, and the example configures <code>"secret "</code> with its trailing space for that reason.</li>
  <li><strong>One pass or until nothing is left?</strong> One pass. Removing <code>"ab"</code> from <code>"aabb"</code> leaves <code>"ab"</code>.</li>
  <li><strong>Empty remove string, N of zero or below, N past the end?</strong> No change, empty, whole message.</li>
  <li><strong>Does STORE keep the original or a changed copy?</strong> The original. Ask anyway: in the pipeline version it keeps whatever the chain made.</li>
  <li><strong>For lookups: whole words or substrings, what order, and is the same text twice one result or two?</strong> Whole words, case sensitive, ids ascending, two results.</li>
</ul>

<h3>Level 1: one interface, one loop</h3>
<p>This is the strategy pattern. Every kind implements the same method, and
the logger loops over a list of them without knowing which is which:</p>
<pre><code>def log(self, message):
    printed = []
    for handler in self._handlers:
        line = handler.handle(message)   # the original, every time
        if line is not None:
            printed.append(line)
    return printed</code></pre>
<p>Split each handler into two parts and the rest falls out. A
<em>transform</em> turns text into text: remove, truncate, uppercase. A
<em>sink</em> decides where the result goes: printed, or kept. STORE is then
the store sink behind a transform that changes nothing, and every other kind
is the print sink behind its own transform. Adding a kind is one class and one
entry in a map from kind name to constructor, the factory the logger builds
handlers through. The logger itself never changes, which is the open closed
answer the interviewer is fishing for. Writing to a file is a new sink, not a
new transform.</p>
<p>The edge cases are one liners, and each has a trap. <code>text[:n]</code>
with a negative <code>n</code> cuts from the end in Python, and so does
<code>slice(0, n)</code> in JavaScript, so clamp <code>n</code> at 0.
<code>replace(arg, "")</code> is exactly one left to right pass. A hand written
removal loop over an empty pattern never advances, so guard
<code>arg == ""</code> even if your language's replace copes.</p>
<p>Every call is O(h &middot; m) for h handlers and a message of length m.</p>

<h3>Level 2: an inverted index</h3>
<p>The scan reads every stored message on every lookup: O(total stored text)
per call. Move the work to the moment a message is stored. Split it into
words once and add its id to each word's list:</p>
<pre><code>def add(self, text):
    self._messages.append(text)
    message_id = len(self._messages)
    for word in set(text.split()):
        self._index.setdefault(word, []).append(message_id)

def ids_with_any(self, keywords):
    found = set()
    for word in set(keywords):
        found.update(self._index.get(word, ()))
    return sorted(found)</code></pre>
<p>Ids only grow, so each list is sorted as it is built. The
<code>set</code> over a message's words keeps an id from appearing twice in
one list. The <code>set</code> of found ids is the "no duplicates" rule: a
message holding two keywords is in two lists. For k keywords whose lists
hold R ids between them, r of them distinct, a lookup costs
O(k + R + r log r), and it never reads a message that does not match.
Merging the k sorted lists with a heap instead gives O(R log k).</p>
<p>Memory: one id per distinct word per message, so the index is about the
size of the stored text. Splitting with <code>text.split()</code> in Python or
<code>split(' ').filter(Boolean)</code> in JavaScript handles runs of spaces.
<code>split(' ')</code> alone indexes the empty string.</p>

<h3>Level 3: chains</h3>
<p>With transforms and sinks apart, a chain is a transform made of
transforms, applied in order. That is the decorator (or composite) shape the
pipeline reports used, each step wrapping the one before:</p>
<pre><code>class Chain(Transform):
    def __init__(self, steps):
        self._steps = steps

    def apply(self, text):
        for step in self._steps:
            text = step.apply(text)
        return text</code></pre>
<p>A trailing STORE picks the store sink instead of the print sink, and
<code>addHandler</code> becomes a chain of one step. PREFIX and SUFFIX are two
more transforms and one line each in the factory map. What gets stored is the
chain's result, and the index is built from that text, so a chain that
uppercases before storing is found only by upper case keywords.</p>

<h3>Common traps</h3>
<ul>
  <li>Feeding each handler the previous one's output in level 1. The example's second line comes out as <code>"user token"</code> instead of <code>"user secre"</code>.</li>
  <li>An <code>if kind == ...</code> chain inside <code>log</code>. It works, and it is exactly what the design question is checking for.</li>
  <li>A negative N slicing from the end.</li>
  <li>Collapsing the double space REMOVE leaves behind, or trimming the message.</li>
  <li>Substring matching for keywords: <code>"ok" in message</code> finds <code>"token"</code>.</li>
  <li>Deduplicating by text instead of by id, so two stored copies of one text come back as one.</li>
  <li>Building the index from the original message in level 3, when the chain stored something else.</li>
</ul>

<h3>Follow-ups interviewers push</h3>
<ul>
  <li><strong>Punctuation and fuzzy matching.</strong> Normalize in one place, a tokenizer that lowercases if asked, strips punctuation and splits, and run both stored text and keywords through it. For fuzzy matching, look keywords up within edit distance 1 or 2 with a BK-tree or a trie walk, or index character trigrams and verify candidates.</li>
  <li><strong>The logger in production.</strong> A log call runs inside the caller's request, so do the minimum there: put an immutable record on a bounded queue and let a background worker run the handlers. Decide what happens when the queue is full (drop, block, or sample), isolate handler failures so one bad handler cannot stop the rest, and make the handler list safe to change while other threads log, for example copy on write.</li>
  <li><strong>Very many messages.</strong> Memory grows without end. Keep a retention window, split the store and its index into time segments so old ones drop as a unit, and compress the id lists (delta encoding) since they are sorted.</li>
  <li><strong>All keywords instead of any.</strong> Intersect the lists instead of uniting them, starting from the shortest.</li>
</ul>
`,
  starter: { python: starterPython, javascript: starterJavaScript },
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
  reference: { python: referencePython, javascript: referenceJavaScript },
  loadTests: () =>
    import('./rippling-logger-handlers.tests.json').then((module) => module.default as TestCase[]),
}
