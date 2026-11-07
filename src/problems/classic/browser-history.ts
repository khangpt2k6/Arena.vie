import type { Problem, TestCase } from '../types'
import referencePython from './browser-history.reference.py?raw'
import runnerPython from './browser-history.runner.py?raw'
import starterPython from './browser-history.starter.py?raw'

const description = `
<h3>The idea</h3>
<p>A browser tab remembers the pages you opened, so its back and forward
buttons work. You build that memory for one tab.</p>

<p>This problem has two parts, like the real interview. Part 1 is the basic
history. Part 2 is the follow-up the interviewer asks next, and it opens once
Part 1 passes.</p>

<pre><code>class BrowserHistory:
    def __init__(self, homepage)
    def visit(self, url) -&gt; None
    def back(self, steps) -&gt; str
    def forward(self, steps) -&gt; str
    def current(self) -&gt; str
    def can_forward(self) -&gt; bool</code></pre>

<h3>How the history looks</h3>
<ul>
  <li>The history is a list of urls, oldest first, with one <strong>current page</strong>.</li>
  <li>Pages before the current one are the <strong>back pages</strong>. Pages
  after it are the <strong>forward pages</strong>.</li>
  <li>A new tab holds only <code>homepage</code>, and it is the current page.</li>
  <li><code>back</code> and <code>forward</code> only move the current page.
  They never add or remove a page.</li>
</ul>

<h3>Rules for every part</h3>
<ul>
  <li><code>homepage</code> and <code>url</code> are non-empty strings with no spaces.</li>
  <li><code>steps</code> is an integer, 0 or more. It can be bigger than the whole history.</li>
  <li><code>back</code> and <code>forward</code> run in O(1) time, however big
  <code>steps</code> is. Do not walk one page at a time.</li>
  <li>No method raises. The tests check every url and every bool the methods return.</li>
</ul>
`

export const browserHistory: Problem = {
  slug: 'browser-history',
  title: 'Browser History',
  difficulty: 'Easy',
  budgetMinutes: 25,
  category: 'classic',
  group: 'state',
  topics: ['State', 'Lists', 'Navigation'],
  oopFocus: [
    'One list plus one index as the whole state',
    'A single method that owns every change to the list',
    'Clamping at the ends instead of raising',
  ],
  summary:
    'Model the back and forward history of a browser tab with one list and an index, then cap how many pages it keeps.',
  description,
  levels: [
    {
      level: 1,
      minutes: 15,
      title: 'Back and forward',
      goal: 'visit, back, forward, current and can_forward',
      description: 'Visit pages and move back and forward through them.',
      statement: `
<h3>Part 1: back and forward</h3>
<p>Build the history of one tab.</p>

<h3>BrowserHistory(homepage)</h3>
<p>Start a tab on <code>homepage</code>. The history holds only that page.</p>

<h3>visit(url)</h3>
<p>Open <code>url</code> from the current page. Return nothing.</p>
<ul>
  <li>First drop every forward page. They can never be reached again.</li>
  <li>Then add <code>url</code> right after the current page and make it the current page.</li>
  <li>The back pages do not change.</li>
  <li>Visiting the url you are already on still adds a new entry.</li>
</ul>

<h3>back(steps)</h3>
<p>Move back up to <code>steps</code> pages. Return the new current url.</p>
<ul>
  <li>If there are fewer back pages than <code>steps</code>, stop at the first page.</li>
  <li>The pages you moved past become forward pages.</li>
</ul>

<h3>forward(steps)</h3>
<p>Move forward up to <code>steps</code> pages. Return the new current url.</p>
<ul>
  <li>If there are fewer forward pages than <code>steps</code>, stop at the last page.</li>
</ul>
<p><code>back(0)</code> and <code>forward(0)</code> do not move. They return the current url.</p>

<h3>current() and can_forward()</h3>
<ul>
  <li><code>current()</code> returns the current url.</li>
  <li><code>can_forward()</code> returns <code>True</code> when there is at
  least one forward page, otherwise <code>False</code>. Right after a visit it
  is always <code>False</code>.</li>
</ul>

<h3>Part 1 rule</h3>
<ul>
  <li>The history keeps every back page. Nothing ever removes one, so
  <code>back</code> can always reach <code>homepage</code>.</li>
</ul>

<h3>Example</h3>
<pre><code>history = BrowserHistory('home.com')
history.visit('a.com')
history.visit('b.com')
history.back(1)        # 'a.com'
history.can_forward()  # True
history.visit('c.com') # drops 'b.com'
history.can_forward()  # False
history.forward(1)     # 'c.com', there is nothing forward
history.back(5)        # 'home.com'
history.current()      # 'home.com'</code></pre>
`,
    },
    {
      level: 2,
      minutes: 10,
      title: 'A size limit',
      goal: 'Keep at most limit pages',
      description: 'The follow-up: the same methods, but the tab forgets its oldest pages.',
      statement: `
<h3>Part 2: a size limit</h3>
<p>The interviewer's follow-up: "A real browser does not keep history forever.
Cap how many pages the tab remembers."</p>
<p>The methods stay the same. The constructor takes one more argument, and the
Part 1 rule goes away.</p>

<pre><code>    def __init__(self, homepage, limit=None)</code></pre>

<h3>What changes</h3>
<ul>
  <li><code>limit</code> is the most pages the history may hold.
  <code>None</code> means no limit, exactly like Part 1.</li>
  <li>When a <code>visit</code> leaves the history with more than
  <code>limit</code> pages, drop the oldest page, the first one in the list.
  The homepage can be dropped too.</li>
  <li>A visit drops the forward pages first, then adds the url, then checks
  the limit. So one visit drops at most one old page.</li>
  <li>The current page is still the url just visited.</li>
  <li><code>back</code> now stops at the oldest page still kept.</li>
  <li><code>limit</code> is an integer from 1 to 1,000. With
  <code>limit=1</code> the tab only remembers the current page.</li>
</ul>

<h3>Why this is harder</h3>
<p>In Part 1 the first page never moved, so the position of the current page
only changed when you moved. Now a visit can remove the first page, and every
page shifts one place left. If your index does not shift with them,
<code>current()</code> lands one page too far forward.</p>
<p>Removing the first item of a Python list also shifts the whole list, which
is O(n). That is fine at 1,000 pages, but be ready to say how you would avoid it
for a much bigger limit.</p>

<h3>Example</h3>
<pre><code>history = BrowserHistory('home.com', 3)
history.visit('a.com')
history.visit('b.com')  # 3 pages: home.com, a.com, b.com
history.visit('c.com')  # 4 is over the limit, home.com is dropped
history.current()       # 'c.com'
history.back(1)         # 'b.com'
history.back(5)         # 'a.com', the oldest page kept
history.can_forward()   # True
history.visit('d.com')  # drops b.com and c.com, keeps a.com
history.back(1)         # 'a.com'
history.forward(1)      # 'd.com'</code></pre>
`,
    },
  ],
  hints: [
    'The whole history fits in one list. What single number tells you where you are in it?',
    'Everything before that index is reachable with back and everything after it with forward. So back and forward only move the index, clamped to the ends of the list.',
    'visit is the only method that changes the list. Cut the list right after the index before you append, or forward can still reach the pages the new visit replaced.',
    'can_forward needs no extra state. Compare the index with the last position in the list.',
    'Part 2: the limit only matters inside visit, right after the append. If the list is now too long, drop index 0 and move your index back by one.',
  ],
  editorial: `
<h3>Part 1: one list and one index</h3>
<p>A browser tab looks like it needs two stacks, one for back and one for
forward. It does not. Keep every page in one list and an index to the current
page. The back pages are the slice before the index and the forward pages are
the slice after it. Nothing else needs storing.</p>
<p>With that state, <code>back</code> and <code>forward</code> are one line
each: move the index by <code>steps</code> and clamp it to the ends of the list.
They never touch the list itself, which is why going back and then forward
again lands on the same pages.</p>

<pre><code>def visit(self, url):
    del self._pages[self._index + 1:]   # the forward pages are gone for good
    self._pages.append(url)
    self._index += 1</code></pre>
<p>The cut is the whole lesson of Part 1. After going back, the pages ahead of
you are a future that a new visit replaces. Forgetting the <code>del</code>
passes every test that never visits after a back, then fails the first one that
does: <code>forward</code> reaches a page that should be gone and
<code>can_forward</code> says <code>True</code>.</p>
<p>The cut is amortized O(1). Every page is appended once and deleted at most
once, so the total work over any run of calls is linear in the number of
visits.</p>
<ul>
  <li>Cutting at <code>self._index</code> instead of <code>self._index + 1</code>
  throws away the current page too.</li>
  <li>Stepping one page at a time in a loop gives the right answer but costs
  O(steps). A clamp with <code>max</code> and <code>min</code> costs O(1).</li>
  <li>Clamping <code>forward</code> to <code>len(self._pages)</code> instead of
  <code>len(self._pages) - 1</code> indexes one past the end.</li>
</ul>

<h3>Part 2: the front of the list can move</h3>
<p>The limit breaks one quiet assumption of Part 1: index 0 was the homepage
forever, so the index only changed when you moved. Now visit can remove index 0,
and the index has to follow.</p>

<pre><code>def visit(self, url):
    del self._pages[self._index + 1:]
    self._pages.append(url)
    self._index += 1
    if self._limit is not None and len(self._pages) &gt; self._limit:
        del self._pages[0]   # every page shifts one place left
        self._index -= 1     # so the index shifts with them</code></pre>
<ul>
  <li>The forward pages go first. A visit after a long back can leave the list
  much shorter, so check the limit only after the cut and the append.</li>
  <li>After the cut the list grows by exactly one page per visit, so at most
  one old page ever has to go. An <code>if</code> is enough, not a loop.</li>
  <li><code>back</code> and <code>forward</code> do not change at all. Clamping
  to 0 now means "the oldest page kept", which is what the follow-up asks.</li>
  <li><code>del self._pages[0]</code> is O(limit). For a very big limit, keep a
  ring buffer of <code>limit</code> slots with a start position instead, so
  nothing ever shifts.</li>
</ul>

<h3>What else they might ask</h3>
<ul>
  <li><strong>No delete at all.</strong> Keep a second integer for the last
  valid position. <code>visit</code> overwrites the slot after the index, or
  appends when the list is full, and sets that bound to the new index. Old
  forward pages stay in memory but can never be reached.</li>
  <li><strong>can_back.</strong> The mirror of <code>can_forward</code>: the
  index is greater than zero.</li>
  <li><strong>Many tabs.</strong> Each tab owns its own history. A browser
  object maps tab ids to <code>BrowserHistory</code> objects and never shares
  one list between tabs.</li>
</ul>
`,
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  loadTests: () =>
    import('./browser-history.tests.json').then((module) => module.default as TestCase[]),
}
