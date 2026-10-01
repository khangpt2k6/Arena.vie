import type { Problem, ReviewSpec } from '../types'
import apiBefore from './review-wallet-transfer/before/wallet/api.py?raw'
import apiAfter from './review-wallet-transfer/after/wallet/api.py?raw'
import ledgerBefore from './review-wallet-transfer/before/wallet/ledger.py?raw'
import ledgerAfter from './review-wallet-transfer/after/wallet/ledger.py?raw'
import testTransfersAfter from './review-wallet-transfer/after/tests/test_transfers.py?raw'

const review: ReviewSpec = {
  title: 'Wallet to wallet transfers',
  author: 'priya-raman',
  description: `
<p>Adds <code>POST /transfers</code> so a user can send money from their
wallet to anyone else's.</p>
<ul>
  <li><code>ledger.transfer()</code> runs the whole move inside one database
  transaction, so it is atomic and safe under concurrent requests.</li>
  <li>Instant transfers cost 1.5%, standard ones are free.</li>
  <li>Amounts are validated the same way deposits are.</li>
  <li>The response carries both balances so the app can update the screen
  without a second request.</li>
</ul>
<p>Tests cover the happy path, insufficient funds and sending to yourself.</p>
`,
  files: [
    { path: 'wallet/api.py', before: apiBefore, after: apiAfter },
    { path: 'wallet/ledger.py', before: ledgerBefore, after: ledgerAfter },
    { path: 'tests/test_transfers.py', before: '', after: testTransfersAfter },
  ],
  issues: [
    {
      id: 'sender-not-owned',
      file: 'wallet/api.py',
      anchor: 'sender = ledger.get_account(body["from_account_id"])',
      extra: 2,
      severity: 'critical',
      title: 'Anyone can send money out of any account',
      explanation: `
<p>The sending account comes straight from the request body, and nothing
checks that it belongs to <code>request.user</code>. Any logged in user who
learns or guesses an account id can move that account's balance into their
own. Both handlers above this one check ownership. This one dropped it.</p>
<p>Keep the same 404 for "missing" and "not yours" that the other handlers
use, so the endpoint cannot be used to probe which ids exist.</p>
`,
      fix: `sender = ledger.get_account(body["from_account_id"])
recipient = ledger.get_account(body["to_account_id"])
if sender is None or sender.owner_id != request.user.id or recipient is None:
    return error(404, "account not found")`,
    },
    {
      id: 'lost-update',
      file: 'wallet/ledger.py',
      anchor: 'sender = tx.fetch_one(SELECT_BALANCE, (from_id,))',
      extra: 8,
      severity: 'critical',
      title: 'A transaction is not a lock: two transfers can spend the same balance',
      explanation: `
<p>The description says the transaction makes this safe under concurrency. It
does not. Under the default isolation level two transfers from an account
holding $100 both read 10000, both pass the funds check, and both write a
balance computed from that stale read. Two $80 transfers both go through and
the account ends at $20, as if only one had happened. The second <code>UPDATE</code> also overwrites any deposit
that landed in between.</p>
<p><code>deposit()</code> in the same file already shows the safe shape: let
the database do the arithmetic. For the debit, make the funds check part of
the <code>UPDATE</code> and look at how many rows it touched. Touch the two
rows in a fixed order (say, by id), or two opposite transfers between the same
accounts will deadlock.</p>
`,
      fix: `debited = tx.execute(
    "UPDATE accounts SET balance_cents = balance_cents - %s "
    "WHERE id = %s AND balance_cents >= %s",
    (amount_cents + fee_cents, from_id, amount_cents + fee_cents),
)
if debited == 0:
    raise InsufficientFunds()
tx.execute(
    "UPDATE accounts SET balance_cents = balance_cents + %s WHERE id = %s",
    (amount_cents, to_id),
)`,
    },
    {
      id: 'negative-amount',
      file: 'wallet/api.py',
      anchor: 'amount_cents = int(body["amount_cents"])',
      severity: 'major',
      title: 'A negative amount pulls money out of the recipient',
      explanation: `
<p>The description says amounts are validated the way deposits are, but the
<code>amount_cents &lt;= 0</code> check that <code>deposit</code> has is
missing here. Send <code>-5000</code> and the funds check passes (any balance
is at least -5000), the sender gains $50 and the recipient loses it. A zero
amount writes an empty transfer row.</p>
`,
      fix: `amount_cents = int(body["amount_cents"])
if amount_cents <= 0:
    return error(400, "amount must be positive")`,
    },
    {
      id: 'float-fee',
      file: 'wallet/ledger.py',
      anchor: 'fee_cents = amount_cents * INSTANT_FEE_RATE if instant else 0',
      severity: 'major',
      title: 'The fee is a float, so balances stop being whole cents',
      explanation: `
<p><code>1999 * 0.015</code> is <code>29.985</code>, and <code>1234 * 0.015</code>
is <code>18.509999999999998</code>. That float is subtracted
from the balance, written to an integer column and returned to the client as
<code>"fee_cents": 29.985</code>. The database rounds it one way, the response
says another, and the ledger drifts from the sum of its transfers a fraction
of a cent at a time. Decide the rounding rule on purpose and do it in integer
cents.</p>
`,
      fix: `INSTANT_FEE_BASIS_POINTS = 150  # 1.5%

# round half up, in whole cents
fee_cents = (amount_cents * INSTANT_FEE_BASIS_POINTS + 5_000) // 10_000 if instant else 0`,
    },
    {
      id: 'token-in-logs',
      file: 'wallet/api.py',
      anchor: 'log.info("POST /transfers headers=%s body=%s", dict(request.headers), request.json)',
      severity: 'major',
      title: "Every transfer writes the caller's bearer token to the logs",
      explanation: `
<p><code>request.headers</code> includes <code>Authorization</code>. Logging
it puts a live session token for every user who sends money into the log
pipeline, where anyone with log access can replay it. Log the fields you need,
the way <code>deposit</code> does.</p>
`,
      fix: `log.info(
    "transfer of %s cents from %s to %s",
    body.get("amount_cents"), body.get("from_account_id"), body.get("to_account_id"),
)`,
    },
    {
      id: 'recipient-balance-leak',
      file: 'wallet/api.py',
      anchor: '"recipient_balance_cents": result.recipient_balance_cents,',
      severity: 'major',
      title: "The response tells the sender the recipient's balance",
      explanation: `
<p>Send someone one cent and the response says how much money they have. The
recipient's balance is their private data, and the sender's app has no reason
to update a screen it does not show. Return the sender's own balance only.</p>
`,
      fix: `return json_response(
    {
        "transfer_id": result.transfer_id,
        "fee_cents": result.fee_cents,
        "balance_cents": result.sender_balance_cents,
    },
    status=201,
)`,
    },
    {
      id: 'test-asserts-the-mock',
      file: 'tests/test_transfers.py',
      anchor: 'assert transfer.return_value.sender_balance_cents == 7_500',
      severity: 'minor',
      title: 'The happy path test checks the value it handed to its own mock',
      explanation: `
<p><code>transfer.return_value</code> is the <code>TransferResult</code> the
test built at its top, so this assertion compares 7500 with 7500. It
passes even if the handler ignores the result. With <code>ledger.transfer</code>
mocked, nothing in the file runs the code where the race and the fee live.
Assert on what the handler returned, and test <code>ledger.transfer</code>
against a real database.</p>
`,
      fix: `assert response.status == 201
assert response.json["balance_cents"] == 7_500
transfer.assert_called_once_with("acc-alice", "acc-bob", 2_500, instant=False)`,
    },
  ],
}

export const reviewWalletTransfer: Problem = {
  slug: 'review-wallet-transfer',
  title: 'Review: Wallet Transfer Endpoint',
  difficulty: 'Medium',
  budgetMinutes: 40,
  category: 'review',
  group: 'review',
  topics: ['Code review', 'Authorization', 'Concurrency', 'Money', 'Security'],
  oopFocus: [
    'Comparing a new handler with the ones next to it to find the check it dropped',
    'Spotting a check-then-act race that a transaction does not prevent',
    'Reading a response body and a log line as data that leaves the service',
  ],
  summary:
    'Review an endpoint that moves money between wallets. Seven problems, two of them critical, in a PR whose description says it is safe.',
  description:
    '<p>Review a pull request that adds wallet to wallet transfers. Comment on every line that should not merge as written.</p>',
  levels: [],
  hints: [
    'The two handlers that were already in api.py both check something the new one does not.',
    'Run two transfers from the same account at the same time in your head. What does each one read, and what does it write?',
    'Every value in a log line and in a response body leaves the service. Whose data is each one?',
    'Work out the fee on an amount that is not a round number.',
  ],
  editorial: `
<p>Money endpoints reward a fixed reading order: who is allowed, what goes in,
what happens under concurrency, and what comes out.</p>

<h3>Who is allowed</h3>
<p>Start with the code that already exists. Both handlers above the new one
load an account and compare <code>owner_id</code> with
<code>request.user.id</code>. The new handler loads two accounts and compares
neither. When a PR adds a sibling to existing code, diff it against its
siblings, not just against the old file.</p>

<h3>What goes in</h3>
<p><code>deposit</code> rejects amounts at or below zero. The transfer takes
<code>amount_cents</code> as given, so a negative transfer runs backwards. The
description says amounts are validated "the same way deposits are", so this is
a claim you can check line by line.</p>

<h3>Concurrency</h3>
<p>"Runs in one transaction, so it is safe" is the most common false claim in
money code. A transaction makes the writes all or nothing; it does not stop two
transactions from reading the same balance. Read, check in Python, write back:
that is a lost update. <code>deposit</code> in the same file does the arithmetic
in SQL, which is the pattern to point at.</p>

<h3>What comes out</h3>
<p>Read the log line and the response as data leaving the service. The log
carries the <code>Authorization</code> header. The response carries a stranger's
balance. Then the fee: a float rate times integer cents is a float.</p>

<h3>The tests</h3>
<p>An assertion on <code>mock.return_value</code> checks the mock. When the unit
under test is mocked out, ask which file actually exercises it.</p>

<h3>What is not a bug</h3>
<ul>
  <li><code>body.get("instant") is True</code> looks fussy, and it is right:
  <code>bool("false")</code> is <code>True</code>, so only a real JSON
  <code>true</code> should buy an instant transfer.</li>
  <li>The same-account check is correct, and important: with the read then write
  in <code>ledger.transfer</code>, a transfer to yourself would mint money.</li>
  <li>Catching <code>InsufficientFunds</code> in the handler and returning 409
  is fine. It is a specific exception, not a blanket <code>except</code>.</li>
  <li>No idempotency key is a fair question for the service, but
  <code>deposit</code> has none either. It is not this PR's bug.</li>
</ul>
`,
  starter: {},
  runner: {},
  reference: {},
  loadTests: () => Promise.resolve([]),
  review,
}
