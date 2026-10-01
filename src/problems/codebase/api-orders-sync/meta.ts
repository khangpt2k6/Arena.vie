import { defineCodebase } from '../build'
import { hidden, solution, workspace } from './files.gen'

export const apiOrdersSync = defineCodebase({
  slug: 'api-orders-sync',
  title: 'API Round: Orders Sync',
  difficulty: 'Medium',
  budgetMinutes: 45,
  category: 'integration',
  group: 'integration',
  topics: ['API integration', 'Retry', 'Pagination', 'Authentication'],
  oopFocus: [
    'Reading third party API docs and turning each status code into one decision',
    'Keeping retries, rate limits and token refresh in the one method every call goes through',
    'Reusing the token source, retry policy and error helpers the codebase already has',
  ],
  summary:
    'Finish a client for a flaky orders API: token refresh, cursor pagination, Retry-After and capped backoff, then sync the orders into a local store.',
  hints: [
    'Read API.md before client.py. The errors table already says which statuses are worth sending again.',
    'Run pytest first. Each failing visible test points at one missing piece: pages, the 429 wait, the sync.',
    'Build the headers inside the retry loop, not before it, or the resend after a refresh carries the expired token.',
    'Count failed sends in one variable for 429 and 5xx alike, and do not touch it on a 401.',
    'Move the cursor only after a page has come back. A retry should resend the same page.',
  ],
  editorial: `
<p>The whole task is one loop in <code>request</code>, a cursor walk in
<code>list_orders</code>, and a counter in <code>sync_orders</code>. Most of
the work is reading: API.md says what every status means, and the codebase
already has a token source, a retry policy and an error type for exactly
this.</p>

<h3>One place that talks to the API</h3>
<p>Every endpoint goes through <code>request</code>, so the retry rules are
written once and <code>get_order</code> and <code>list_orders</code> get them
for free. The loop sorts each response into one of four outcomes: return it,
refresh the token and resend, wait and resend, or raise. Writing the table
from the README as that one decision is what keeps it readable.</p>

<h3>Three kinds of failure, three answers</h3>
<p>A 401 <code>token_expired</code> is routine and costs no waiting: refresh
and resend. If the send right after a refresh is refused too, the token is
not the problem, and refreshing again would loop forever. A 429 tells you
exactly how long to wait, so waiting less buys another 429 and waiting more
is time thrown away. A 5xx tells you nothing, so the client backs off on a
schedule and gives up after <code>max_attempts</code>. Everything else in the
4xx range will fail the same way every time, so it is raised at once.</p>

<h3>Build the headers inside the loop</h3>
<p>The starter builds the Authorization header before it sends. Keep that
outside the loop and the resend after a refresh carries the token that just
expired. It is the bug that makes the refresh look implemented and still
fail.</p>

<h3>The cursor moves on success only</h3>
<p><code>starting_after</code> changes only after a page has come back. A
failed page is resent with the same cursor, so no page is skipped and none is
fetched twice. The loop stops on <code>has_more</code>, not on a short page:
with an exact multiple of 100 orders, a short page never comes and the client
would ask for an empty one.</p>

<h3>Why the grader reads the log</h3>
<p>A client that retries a 400, refetches pages or fetches a token per
request still returns the right orders. The difference only shows in the
traffic and the clock, which is what an API owner sees and bills you for.
The sandbox makes both exact, so the hidden tests can hold you to them.</p>
`,
  files: workspace,
  solution,
  hidden,
  open: ['README.md', 'API.md', 'shopsync/client.py'],
})
