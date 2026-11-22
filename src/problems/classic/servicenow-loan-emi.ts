import type { Problem, TestCase } from '../types'
import referencePython from './servicenow-loan-emi.reference.py?raw'
import runnerPython from './servicenow-loan-emi.runner.py?raw'
import starterPython from './servicenow-loan-emi.starter.py?raw'

const description = `
<h3>Your task</h3>
<p>Build <code>LoanDesk</code> for a lender. It quotes the monthly installment (the EMI) for any loan terms, opens loans for customers, and takes one installment at a time until a loan is paid off. The follow-up adds advance payments.</p>
<h3>Money and rates</h3>
<ul>
<li>All money is in integer cents: <code>1200000</code> is $12,000.00.</li>
<li>A rate is basis points per year: <code>1200</code> is 12% a year. One month's rate is <code>r = rate_bp / 120000</code>.</li>
<li>The EMI for principal <code>P</code> over <code>n</code> months is <code>P * r * (1 + r)**n / ((1 + r)**n - 1)</code>, rounded half up to a whole cent with <code>math.floor(x + 0.5)</code>. With a rate of 0 it is <code>P / n</code>, rounded half up. Tests never land within a thousandth of a cent of a half.</li>
<li>A month's interest is <code>balance * rate_bp / 120000</code>, rounded half up to a whole cent. Integer math gets it exactly: <code>(2 * balance * rate_bp + 120000) // 240000</code>.</li>
</ul>
<h3>Input guarantees</h3>
<ul>
<li>Valid terms are a principal of 10,000 to 100,000,000 cents, <code>rate_bp</code> from 0 to 2,400, and 1 to 120 months. Loan ids and customer names are non-empty tokens.</li>
<li>Every method except <code>open_loan</code> gets a loan id that exists. Implement only the checks each part asks for.</li>
</ul>
<pre><code>class LoanDesk:
    def __init__(self)
    def quote(self, principal, rate_bp, months) -&gt; int
    def open_loan(self, loan_id, customer, principal, rate_bp, months) -&gt; int
    def pay(self, loan_id) -&gt; int
    def balance(self, loan_id) -&gt; int
    def installments_left(self, loan_id) -&gt; int
    def interest_paid(self, loan_id) -&gt; int
    def loans_of(self, customer) -&gt; list[str]</code></pre>
<p>Part 1 is the main exercise. Part 2 is one follow-up using the same objects. Explain which class owns each piece of state as you code.</p>
`

export const servicenowLoanEmi: Problem = {
  slug: 'servicenow-loan-emi',
  title: 'Loan Management with EMIs',
  difficulty: 'Medium',
  budgetMinutes: 40,
  companies: ['servicenow'],
  category: 'classic',
  group: 'modelling',
  topics: ['Modelling', 'Money', 'Amortization', 'Rounding'],
  oopFocus: [
    'Keep the EMI math in a calculator with no state, so a quote never touches a loan',
    'Let each loan own its balance and schedule; the desk only finds loans',
    'Write the payment rule once, then replay it when a prepayment changes the tenure',
  ],
  summary:
    'Quote EMIs, open loans and take monthly installments until each loan is paid off. Then let customers prepay and choose a lower EMI or a shorter loan.',
  description,
  source: `
<p><a href="https://prachub.com/interview-guide/servicenow-software-engineer-interview-questions-guide-2026" target="_blank" rel="noreferrer">PracHub's ServiceNow Software Engineer interview guide</a>
(updated October 2026) lists this among the candidate-reported prompts for
the virtual onsite: design a low level, object oriented loan management
system that tracks customer loans, works out monthly EMIs over custom
timeframes, and handles advance payment adjustments. The guide gives no
level, location or date for the report.</p>
<p>The exact rules are filled in by this site: money in cents, rates in basis
points, the rounding, and the two ways a prepayment can be applied. ServiceNow's
2026 US intern rounds have been low level design questions coded live, with
interviewers asking about each choice as you write it, so be ready to say why
each class owns what it owns.</p>
`,
  levels: [
    {
      level: 1,
      minutes: 25,
      title: 'Quote, open and pay',
      goal: 'EMIs, loans and installments',
      description: 'Quote EMIs, open loans, take installments and report on them.',
      statement: `
<h3>Your task</h3>
<p>Quote EMIs, open loans, take installments one month at a time, and report on each loan.</p>
<h3>Methods</h3>
<ul>
<li><code>quote(principal, rate_bp, months)</code>: return the EMI for these terms. It opens nothing, so a customer can compare timeframes, say 12 months against 24.</li>
<li><code>open_loan(loan_id, customer, principal, rate_bp, months)</code>: open the loan with its balance equal to the principal and <code>months</code> installments left, and return its EMI. A reused id raises <code>ValueError('loan already exists')</code>. A principal or month count of 0 or less, or a negative rate, raises <code>ValueError('invalid loan terms')</code>. A rejected call changes nothing.</li>
<li><code>pay(loan_id)</code>: take the next installment and return the amount paid. First work out the month's interest on the current balance. The installment pays that interest, and the rest of it reduces the balance.</li>
<li>Every installment is the EMI, except the final one, which is exactly the balance plus the month's interest. An installment is final when it is the last one left, or when the EMI minus the interest would cover the whole balance.</li>
<li>A paid-off loan has balance 0 and 0 installments left. Paying it again raises <code>ValueError('loan is closed')</code>.</li>
</ul>
<h3>Reports</h3>
<ul>
<li><code>balance(loan_id)</code>: the principal still owed. <code>installments_left(loan_id)</code>: how many installments remain. <code>interest_paid(loan_id)</code>: all interest paid on the loan so far.</li>
<li><code>loans_of(customer)</code>: the customer's open loans, in the order they were opened, or <code>[]</code>.</li>
</ul>
<h3>Example</h3>
<pre><code>desk = LoanDesk()
desk.quote(1200000, 1200, 12)                   # 106619, $12,000 at 12% for a year
desk.quote(1200000, 1200, 24)                   # 56488, the same over two years
desk.open_loan('L1', 'ann', 1200000, 1200, 12)  # 106619
desk.pay('L1')                                  # 106619: 12000 interest, 94619 principal
desk.balance('L1')                              # 1105381
desk.interest_paid('L1')                        # 12000
desk.open_loan('L2', 'bob', 100000, 0, 3)       # 33333
desk.pay('L2')                                  # 33333
desk.pay('L2')                                  # 33333
desk.pay('L2')                                  # 33334, the final one clears the rest
desk.installments_left('L2')                    # 0
desk.loans_of('bob')                            # []
desk.pay('L2')                                  # ValueError('loan is closed')</code></pre>
`,
    },
    {
      level: 2,
      minutes: 15,
      title: 'Advance payments',
      goal: 'Lower the EMI or shorten the loan',
      description: 'The follow-up: pay extra principal now, then keep either the tenure or the EMI.',
      statement: `
<h3>Your task</h3>
<p>Follow-up: a customer may pay extra principal ahead of schedule. Add two methods.</p>
<pre><code>def prepay(self, loan_id, amount, keep) -&gt; int
def emi(self, loan_id) -&gt; int</code></pre>
<h3>The new rules</h3>
<ul>
<li><code>prepay</code> takes <code>amount</code> off the balance at once, with no interest charged, and returns the amount applied. An amount at or above the balance applies only the balance and closes the loan: balance 0 and 0 installments left.</li>
<li><code>keep='tenure'</code>: the installments left stay the same, and the EMI is worked out again with the Part 1 formula, from the new balance over the installments left.</li>
<li><code>keep='emi'</code>: the EMI stays the same, and the installments left become the number of installments it now takes to clear the balance under the Part 1 payment rule. The last one may be smaller.</li>
<li>An amount of 0 or less raises <code>ValueError('amount must be positive')</code>. A closed loan raises <code>ValueError('loan is closed')</code>. Check the amount first.</li>
<li><code>emi(loan_id)</code> returns the loan's current EMI. Every Part 1 method keeps working, and later installments use the new EMI and count.</li>
<li>Inputs guarantee that a prepayment either closes the loan or leaves at least 10,000 cents owed.</li>
</ul>
<p>Why this is harder: in Part 1 the EMI and the number of installments were fixed when the loan opened. A solution that built the whole schedule up front, or worked the balance out from the count of installments paid, now has to keep live state instead.</p>
<h3>Example</h3>
<pre><code>desk = LoanDesk()
desk.open_loan('L1', 'ann', 1200000, 1200, 12)  # 106619
desk.pay('L1')                                  # 106619
desk.pay('L1')                                  # 106619, 10 installments left
desk.prepay('L1', 300000, 'tenure')             # 300000
desk.emi('L1')                                  # 74944, still 10 installments left
desk.pay('L1')                                  # 74944, 9 left
desk.prepay('L1', 200000, 'emi')                # 200000
desk.installments_left('L1')                    # 7, the EMI stays 74944
desk.prepay('L1', 0, 'emi')                     # ValueError('amount must be positive')</code></pre>
`,
    },
  ],
  hints: [
    'Part 1: split the math from the state. An EMI calculator with an emi function and an interest function has nothing to remember, so quote can use it without touching any loan.',
    'A Loan owns its balance, installments left, EMI and interest paid. The desk only maps ids to loans, and loans_of filters them in the order they were added.',
    'pay: work out the interest first, then decide whether this installment is final (the last one left, or the EMI minus the interest covers the balance). A final one pays the balance plus the interest; any other pays the EMI. The balance drops by the payment minus the interest.',
    'Rounding: use integers for the interest, (2 * balance * rate_bp + 120000) // 240000. For the EMI use math.floor(x + 0.5), not round(), which sends halves to the even number.',
    'Part 2: prepay lowers the balance, then fixes one of the two numbers. keep="tenure" runs the EMI formula again over the installments left. keep="emi" replays the payment rule on a copy of the balance and counts the installments.',
  ],
  editorial: `
<h3>Part 1: a calculator, a loan, a desk</h3>
<p>Three owners. <code>EmiCalculator</code> is pure math: the EMI formula and
the monthly interest, no state. A <code>Loan</code> owns its balance,
installments left, EMI and interest paid. <code>LoanDesk</code> maps ids to
loans and nothing else.</p>
<pre><code>class Loan:
    def pay(self):
        interest = EmiCalculator.interest(self.balance, self.rate_bp)
        final = self.left == 1 or self.emi - interest &gt;= self.balance
        amount = self.balance + interest if final else self.emi
        self.balance -= amount - interest
        self.interest_paid += interest
        self.left = 0 if self.balance == 0 else self.left - 1
        return amount</code></pre>
<ul>
  <li>Interest first, then principal. That is what makes the early installments mostly interest.</li>
  <li>The final installment is the balance plus interest, not the EMI. Rounding the EMI to a cent leaves a few cents over or under, and the last payment absorbs them.</li>
  <li><code>quote</code> and <code>open_loan</code> call the same calculator, so a quote and a loan with the same terms can never disagree.</li>
  <li><code>loans_of</code> walks the desk's dict, which keeps insertion order, and skips closed loans. No second list per customer to keep in step.</li>
</ul>
<p>The rounding traps: Python's <code>round</code> sends 0.5 to the even
number, so it is not half up. Interest from floats can land a hair under a
half and round the wrong way, which is why the statement gives the integer
form.</p>

<h3>Part 2: change the balance, then fix one number</h3>
<pre><code>def prepay(self, amount, keep):
    applied = min(amount, self.balance)
    self.balance -= applied
    if self.balance == 0:
        self.left = 0
    elif keep == 'tenure':
        self.emi = EmiCalculator.emi(self.balance, self.rate_bp, self.left)
    else:
        self.left = self._months_at_current_emi()
    return applied</code></pre>
<p>Keeping the tenure is one call to the formula you already have. Keeping
the EMI means counting how many installments the payment rule now needs, so
replay that rule on a copy of the balance. A closed form with logarithms
exists, but it would have to match the cent rounding exactly; the replay
matches by construction. Keeping the EMI pays the loan off sooner and saves
more interest, which is the trade-off the interviewer wants you to name.</p>

<h3>Optional discussion after the exercise</h3>
<p>Conversation topics only; no extra implementation is required.</p>
<ul>
  <li><strong>The tables.</strong> customers, loans(id, customer_id, principal, rate_bp, emi, balance, installments_left, status), and an append-only payments ledger (loan_id, due_month, amount, interest, principal). Balance can be rebuilt from the ledger.</li>
  <li><strong>Missed and late payments.</strong> A due date per installment, a late fee, and what happens to interest while a payment is late.</li>
  <li><strong>A payment posted twice.</strong> Give each payment request an id and ignore a repeat, so a retry never charges twice.</li>
  <li><strong>The full schedule.</strong> Generate the amortization table on demand from the same payment rule, instead of storing it.</li>
</ul>
`,
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  loadTests: () =>
    import('./servicenow-loan-emi.tests.json').then((module) => module.default as TestCase[]),
}
