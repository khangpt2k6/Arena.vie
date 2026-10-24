# Three tallies over the same ballots: one vote per cell, then points by
# position, then a full ranking with a tie-break. Each is one pass to count
# and one sort of the distinct names, never a scan per name.


def _same_length(votes):
    # Ballots of different lengths make the round's answer an empty list.
    return all(len(ballot) == len(votes[0]) for ballot in votes)


def _leaders(score):
    if not score:
        return []
    best = max(score.values())
    return sorted(name for name, total in score.items() if total == best)


def _points(votes):
    # In a ballot of m names, position j (0 based) is worth m - j points.
    points = defaultdict(int)
    for ballot in votes:
        size = len(ballot)
        for position, name in enumerate(ballot):
            points[name] += size - position
    return points


class Solution:
    # ---- level 1 ----------------------------------------------------------
    def mostVoted(self, votes: List[List[str]]) -> List[str]:
        if not _same_length(votes):
            return []
        counts = Counter(name for ballot in votes for name in ballot)
        return _leaders(counts)

    # ---- level 2 ----------------------------------------------------------
    def mostPoints(self, votes: List[List[str]]) -> List[str]:
        if not _same_length(votes):
            return []
        return _leaders(_points(votes))

    # ---- level 3 ----------------------------------------------------------
    def rankRestaurants(self, votes: List[List[str]]) -> List[str]:
        if not _same_length(votes):
            return []
        points = _points(votes)
        firsts = Counter(ballot[0] for ballot in votes if ballot)
        return sorted(points, key=lambda name: (-points[name], -firsts[name], name))
