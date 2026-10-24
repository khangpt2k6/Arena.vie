const matchPayment = (payment, invoices, forgiveness) => {
  const first = payment.indexOf(',');
  const second = payment.indexOf(',', first + 1);
  const paymentId = payment.slice(0, first).trim();
  const amount = Number(payment.slice(first + 1, second).trim());
  const memo = payment.slice(second + 1).trim();
  const rows = invoices.map((line) => {
    const [invoiceId, due, owed] = line.split(',').map((field) => field.trim());
    return { invoiceId, due, owed: Number(owed) };
  });

  // 1. The memo names an invoice: the text after its last colon.
  if (memo.includes(':')) {
    const named = memo.slice(memo.lastIndexOf(':') + 1).trim();
    const hit = rows.find((row) => row.invoiceId === named);
    if (hit) return `${paymentId} pays off ${amount} for ${hit.invoiceId} due on ${hit.due}`;
  }

  // 2. Otherwise the earliest due invoice whose amount is close enough. Ties keep list order.
  let best = null;
  for (const row of rows) {
    if (Math.abs(amount - row.owed) <= forgiveness && (best === null || row.due < best.due)) best = row;
  }
  if (best === null) return `${paymentId} could not be matched`;
  let line = `${paymentId} pays off ${amount} for ${best.invoiceId} due on ${best.due}`;
  if (amount < best.owed) line += ` (short by ${best.owed - amount})`;
  else if (amount > best.owed) line += ` (over by ${amount - best.owed})`;
  return line;
};

// ---- level 1 ----------------------------------------------------------
/**
 * @param {string} payment
 * @param {string[]} invoices
 * @return {string}
 */
var reconcile = function(payment, invoices) {
  return matchPayment(payment, invoices, 0);
};

// ---- level 3 ----------------------------------------------------------
/**
 * @param {string} payment
 * @param {string[]} invoices
 * @param {number} forgiveness
 * @return {string}
 */
var reconcileWithForgiveness = function(payment, invoices, forgiveness) {
  return matchPayment(payment, invoices, forgiveness);
};
