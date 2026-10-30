import type { Problem, TestCase } from '../types'
import referencePython from './browser-history.reference.py?raw'
import runnerPython from './browser-history.runner.py?raw'
import starterPython from './browser-history.starter.py?raw'

const description = `
<h3>Objective</h3>
<p>You are modeling the history of one browser tab. The tab starts on a
homepage, visits new pages, and moves back and forward through visited pages.</p>

<p>Implement the following methods in the provided <code>BrowserHistory</code> class:</p>

<pre><code>class BrowserHistory:
    def __init__(self, homepage)
    def visit(self, url) -&gt; None
    def back(self, steps) -&gt; str
    def forward(self, steps) -&gt; str
    def current(self) -&gt; str
    def can_forward(self) -&gt; bool</code></pre>

<h3>History</h3>
<ul>
  <li>The <strong>history</strong> is an ordered list of urls with one <strong>current page</strong>.</li>
  <li>A new history holds only <code>homepage</code>, and <code>homepage</code> is the current page.</li>
  <li>Pages before the current page are <strong>back entries</strong>. Pages after it are <strong>forward entries</strong>.</li>
  <li>Only <code>visit</code> adds or removes entries. <code>back</code> and <code>forward</code> only change the current page.</li>
  <li>The first entry is always <code>homepage</code> and is never removed.</li>
</ul>

<h3>BrowserHistory(homepage)</h3>
<p>Create a history that holds only <code>homepage</code>, with <code>homepage</code> as the current page.</p>

<h3>BrowserHistory.visit(url)</h3>
<p>Open <code>url</code> from the current page. Return nothing.</p>
<p>Requirements:</p>
<ul>
  <li>First, remove every forward entry. A removed entry can never be reached again.</li>
  <li>Then add <code>url</code> directly after the current page and make it the current page.</li>
  <li>The back entries do not change.</li>
  <li><code>url</code> is added even if it equals the current page, which creates a second entry for it.</li>
</ul>

<h3>BrowserHistory.back(steps)</h3>
<p>Move back up to <code>steps</code> pages. Return the url of the new current page.</p>
<p>Requirements:</p>
<ul>
  <li>If there are fewer than <code>steps</code> back entries, move to the first entry and stop there.</li>
  <li><code>back(0)</code> does not move and returns the current url.</li>
  <li>No entry is removed. The pages moved past become forward entries.</li>
</ul>

<h3>BrowserHistory.forward(steps)</h3>
<p>Move forward up to <code>steps</code> pages. Return the url of the new current page.</p>
<p>Requirements:</p>
<ul>
  <li>If there are fewer than <code>steps</code> forward entries, move to the last entry and stop there.</li>
  <li><code>forward(0)</code> does not move and returns the current url.</li>
  <li>No entry is removed.</li>
</ul>

<h3>BrowserHistory.current(), BrowserHistory.can_forward()</h3>
<ul>
  <li><code>current()</code> returns the url of the current page.</li>
  <li><code>can_forward()</code> returns <code>True</code> if there is at least one forward entry, otherwise <code>False</code>. It is always <code>False</code> directly after a <code>visit</code>.</li>
</ul>

<h3>Constraints</h3>
<ul>
  <li><code>homepage</code> and <code>url</code> are non-empty strings with no spaces.</li>
  <li><code>steps</code> is an int, <code>0</code> or more. It can be larger than the number of entries.</li>
  <li><code>visit</code> runs in amortized O(1) time. <code>back</code> and <code>forward</code> run in O(1) time, however large <code>steps</code> is. <code>current</code> and <code>can_forward</code> run in O(1) time.</li>
</ul>

<h3>Important</h3>
<p>The tests check the url returned by every <code>back</code>, <code>forward</code>
and <code>current</code> call, and the bool returned by every
<code>can_forward</code> call. No method raises.</p>
<p>If a <code>visit</code> after <code>back</code> keeps the old forward entries,
a later <code>forward</code> returns a page that should be gone, and
<code>can_forward()</code> returns <code>True</code> where it must return
<code>False</code>.</p>

<h3>Example</h3>
<pre><code>history = BrowserHistory('home.com')
history.visit('a.com')
history.visit('b.com')
history.back(1)        # 'a.com'
history.can_forward()  # True
history.visit('c.com') # drops 'b.com'
history.can_forward()  # False
history.forward(1)     # 'c.com'
history.back(5)        # 'home.com'
history.current()      # 'home.com'</code></pre>
`

export const browserHistory: Problem = {
  slug: 'browser-history',
  title: 'Browser History',
  difficulty: 'Easy',
  budgetMinutes: 20,
  category: 'classic',
  group: 'state',
  topics: ['State', 'Lists', 'Navigation'],
  oopFocus: [
    'One list plus one index as the whole state',
    'A single method that owns every change to the list',
    'Clamping at the ends instead of raising',
  ],
  summary:
    'Model the back and forward history of a browser tab with one list and an index, where a new visit cuts off the forward pages.',
  description,
  levels: [],
  hints: [
    'The whole history fits in one list. What single number tells you where you are in it?',
    'Everything before that index is reachable with back and everything after it with forward. So back and forward only move the index, clamped to the ends of the list.',
    'visit is the only method that changes the list. Cut the list right after the index before you append, or forward can still reach the pages the new visit replaced.',
    'can_forward needs no extra state. Compare the index with the last position in the list.',
  ],
  editorial: `
<h3>The state is one list and one index</h3>
<p>A browser tab looks like it needs two stacks, one for back and one for forward.
It does not. Keep every page in one list and an index to the current page. The
back entries are the slice before the index and the forward entries are the slice
after it. Nothing else needs storing.</p>
<p>With that state, <code>back</code> and <code>forward</code> are one line each:
move the index by <code>steps</code> and clamp it to the ends of the list. They
never touch the list itself, which is why going back and then forward again
lands on the same pages.</p>

<h3>The one method that changes the list</h3>
<pre><code>def visit(self, url):
    del self._pages[self._index + 1:]   # the forward entries are gone for good
    self._pages.append(url)
    self._index += 1</code></pre>
<p>The truncation is the whole lesson. After going back, the pages ahead of you
are a future that a new visit replaces. Forgetting the <code>del</code> passes
every test that never visits after a back, then fails the first one that does:
<code>forward</code> reaches a page that should be gone and
<code>can_forward</code> says <code>True</code>.</p>
<p>The delete is amortized O(1). Every page is appended once and deleted at most
once, so the total work over any sequence of calls is linear in the number of
visits.</p>

<h3>Common traps</h3>
<ul>
  <li>Cutting at <code>self._index</code> instead of <code>self._index + 1</code>, which throws away the current page too.</li>
  <li>Stepping one page at a time in a loop. It gives the right answer but costs O(steps). A clamp with <code>max</code> and <code>min</code> costs O(1).</li>
  <li>Clamping <code>forward</code> to <code>len(self._pages)</code> instead of <code>len(self._pages) - 1</code>, which indexes one past the end.</li>
</ul>

<h3>Follow-ups</h3>
<ul>
  <li><strong>No delete at all.</strong> Keep a second integer for the last valid position. <code>visit</code> overwrites the slot after the index, or appends when the list is full, and sets that bound to the new index. Old forward pages stay in memory but can never be reached.</li>
  <li><strong>A history size limit.</strong> When the list is full, <code>visit</code> drops the oldest page and the index moves back by one. A ring buffer does that without shifting the list.</li>
  <li><strong>can_back.</strong> The mirror of <code>can_forward</code>: the index is greater than zero.</li>
</ul>
`,
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  loadTests: () =>
    import('./browser-history.tests.json').then((module) => module.default as TestCase[]),
}
