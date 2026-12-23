import { defineCodebase } from '../build'
import { hidden, solution, workspace } from './files.gen'

export const apiIdempotentRefunds = defineCodebase({
  slug: 'api-idempotent-refunds',
  title: 'API Round: Idempotent Refunds',
  difficulty: 'Advanced',
  budgetMinutes: 60,
  category: 'integration',
  group: 'integration',
  topics: ['API integration', 'Idempotency', 'Retry', 'Reconciliation'],
  oopFocus: [
    'Treating a timeout as "I do not know", not as "it failed"',
    'Deriving an idempotency key from the business identity of an operation, so a rerun is safe',
    'Keeping how to send (the client) apart from what to send and how to report it (the job)',
  ],
  summary:
    'Make a refund job safe to retry and safe to rerun after a crash: idempotency keys, timeouts and 5xx that hide a refund already made, 409 conflicts, and a reconciliation report.',
  hints: [
    'Run python main.py and compare the report with the audit under it. The audit is what the server really did.',
    'Look at where the starter makes its Idempotency-Key. How many keys does one refund get when the first answer is lost?',
    'A timeout and a 502 can both hide a refund that was made. Send them again with the same key and let the API sort it out.',
    'A key built from uuid4() or hash() is different next run. A key built from the amount refunds a corrected row a second time. What identifies the request itself?',
    'The duplicate check is about this file, not about the API: a set of request ids you have already sent.',
  ],
  editorial: `
<p>Every hard part of this task is one question asked in different places:
did the refund happen? A timeout cannot tell you. A 502 cannot tell you. A
crash halfway through the file cannot tell you. The design answers it by
never needing to know: every send is safe to repeat.</p>

<h3>One key per operation, not per send</h3>
<p>The starter makes a fresh UUID inside its retry loop. The first send
refunds the customer, the answer is lost, the retry carries a new key, and
the API, doing exactly what it was told, refunds them again. Choosing the key
once, before the first send, fixes retries inside one call. That is the
client's job, which is why <code>create_refund</code> makes a key for the
whole call when it is not given one.</p>

<h3>A key that survives a rerun</h3>
<p>A key chosen per call is still lost when the process dies. Rerunning the
job then sends every row with a new key and refunds every row that already
went through. The key has to come from something that outlives the process:
the request id in the CSV. <code>"refund-" + request_id</code> is enough.
<code>uuid4()</code> and <code>hash()</code> change between runs, a row index
moves when a row is added on top, and a key that includes the amount turns a
corrected row into a second refund instead of a 409 for a person to read.</p>

<h3>Timeouts are not failures</h3>
<p>The client treats a timeout, a 429 and a 5xx the same way: no answer yet,
so wait and send again with the same key. Only a 4xx is a final answer,
because the request was understood and refused, and sending it again changes
nothing. A row that runs out of attempts is reported as
<code>failed</code>, which honestly means unknown, and the next run settles
it.</p>

<h3>Two layers, two jobs</h3>
<p><code>PaymentsClient</code> knows HTTP: keys on the wire, retry rules,
waits. <code>run_refunds</code> knows the business: which key a row gets,
what a 409 means for the report, which rows are duplicates. Mixing them, for
example by catching timeouts in the job, is how a retry ends up with a
different key from the first send.</p>

<h3>Why the grader reads the server</h3>
<p>A report can say <code>refunded re_0004</code> while the bank shows two
refunds. So the hidden tests check the sandbox's own record of refunds, run
the job under chaos where answers are lost after the refund is made, kill it
partway through and run it again from the top.</p>
`,
  files: workspace,
  solution,
  hidden,
  open: ['README.md', 'API.md', 'refunds/client.py'],
})
