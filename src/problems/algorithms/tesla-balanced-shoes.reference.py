# Both levels walk the line once with a running balance: +1 for a left shoe,
# -1 for a right one. A stretch of shoes is balanced exactly when the balance
# is the same at both of its ends.


class Solution:
    # ---- level 1 ----------------------------------------------------------
    def maxWorkers(self, s: str) -> int:
        # Every shoe is handed out, so the pieces tile the whole line. Cutting
        # each time the balance comes back to zero gives the most pieces: a
        # later cut could only merge two of them.
        balance = 0
        workers = 0
        for shoe in s:
            balance += 1 if shoe == "L" else -1
            if balance == 0:
                workers += 1
        return workers

    # ---- level 2 ----------------------------------------------------------
    def maxBalancedPieces(self, s: str) -> int:
        # Shoes may be left over now. Greedy by earliest end: as soon as the
        # balance repeats a value seen since the last cut, a balanced piece
        # just ended, so take it and start over from here.
        seen = {0}
        balance = 0
        pieces = 0
        for shoe in s:
            balance += 1 if shoe == "L" else -1
            if balance in seen:
                pieces += 1
                seen = {balance}
            else:
                seen.add(balance)
        return pieces
