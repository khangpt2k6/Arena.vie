class Solution:
    def _match(self, payment, invoices, forgiveness):
        payment_id, amount, memo = (field.strip() for field in payment.split(',', 2))
        amount = int(amount)
        rows = []
        for line in invoices:
            invoice_id, due, owed = (field.strip() for field in line.split(','))
            rows.append((invoice_id, due, int(owed)))

        # 1. The memo names an invoice: the text after its last colon.
        if ':' in memo:
            named = memo.rsplit(':', 1)[1].strip()
            for invoice_id, due, _ in rows:
                if invoice_id == named:
                    return '%s pays off %d for %s due on %s' % (payment_id, amount, invoice_id, due)

        # 2. Otherwise the earliest due invoice whose amount is close enough. Ties keep list order.
        best = None
        for row in rows:
            if abs(amount - row[2]) <= forgiveness and (best is None or row[1] < best[1]):
                best = row
        if best is None:
            return payment_id + ' could not be matched'
        line = '%s pays off %d for %s due on %s' % (payment_id, amount, best[0], best[1])
        if amount < best[2]:
            line += ' (short by %d)' % (best[2] - amount)
        elif amount > best[2]:
            line += ' (over by %d)' % (amount - best[2])
        return line

    # ---- level 1 ----------------------------------------------------------
    def reconcile(self, payment: str, invoices: List[str]) -> str:
        return self._match(payment, invoices, 0)

    # ---- level 3 ----------------------------------------------------------
    def reconcileWithForgiveness(self, payment: str, invoices: List[str], forgiveness: int) -> str:
        return self._match(payment, invoices, forgiveness)
