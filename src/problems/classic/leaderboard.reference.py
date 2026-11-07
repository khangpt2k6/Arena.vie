import heapq


class Leaderboard:
    """One dict from player to total is the whole board.

    A player is on the board exactly when they are in the dict, so reset
    deletes the key instead of storing 0. add_score and reset are O(1) on
    average. top is O(n log k) and rank is O(n) for n players, since both read
    the totals of everyone on the board.
    """

    def __init__(self):
        self._totals = {}

    def add_score(self, player, points):
        total = self._totals.get(player, 0) + points
        self._totals[player] = total
        return total

    def top(self, k):
        return sum(heapq.nlargest(k, self._totals.values()))

    def reset(self, player):
        self._totals.pop(player, None)

    def rank(self, player):
        """1 plus the players strictly ahead, so equal totals share a rank."""
        total = self._totals.get(player)
        if total is None:
            return None
        ahead = sum(1 for other in self._totals.values() if other > total)
        return ahead + 1
