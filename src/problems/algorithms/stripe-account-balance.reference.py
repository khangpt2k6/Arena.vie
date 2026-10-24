class Solution:
    def _balances(self, transactions):
        rows = []
        for index, line in enumerate(transactions):
            account, stamp, currency, amount = (field.strip() for field in line.split(','))
            rows.append((int(stamp), index, account, currency, int(amount)))
        balances = {}
        for _stamp, _index, account, currency, amount in sorted(rows):
            current = balances.get((account, currency), 0)
            # A debit that would go below zero is rejected, but the pair is still listed.
            balances[(account, currency)] = current + amount if current + amount >= 0 else current
        return balances

    # ---- levels 1 and 2 ---------------------------------------------------
    def computeBalances(self, transactions: List[str]) -> List[str]:
        balances = self._balances(transactions)
        return ['%s,%s,%d' % (account, currency, balances[(account, currency)])
                for account, currency in sorted(balances)]

    # ---- level 3 ----------------------------------------------------------
    def rebalance(self, transactions: List[str], minimum: int) -> List[str]:
        balances = self._balances(transactions)
        first_seen = {}
        for line in transactions:
            first_seen.setdefault(line.split(',')[0].strip(), len(first_seen))

        out = []
        for currency in sorted({currency for _, currency in balances}):
            accounts = sorted((a for a, c in balances if c == currency), key=first_seen.get)
            held = [balances[(a, currency)] for a in accounts]
            if sum(held) < minimum * len(accounts):
                out.append(currency + ',INSUFFICIENT')
                continue
            donors = [[a, h - minimum] for a, h in zip(accounts, held) if h > minimum]
            d = 0
            for account, have in zip(accounts, held):
                need = minimum - have
                while need > 0:
                    give = min(need, donors[d][1])
                    out.append('%s,%s,%s,%d' % (donors[d][0], account, currency, give))
                    need -= give
                    donors[d][1] -= give
                    if donors[d][1] == 0:
                        d += 1
        return out
