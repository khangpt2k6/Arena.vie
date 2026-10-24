# Degrees of connection in a social graph. Level 1 is a breadth first search
# for the distance. Level 2 returns the chain itself, and visiting neighbours
# in name order makes the first chain found the alphabetically smallest one.
# Level 3 counts mutual connections of the people two steps away.
from collections import deque
from typing import Dict, List


def _neighbours(graph, user):
    return graph.get(user, [])


class Solution:
    # ---- level 1 ----------------------------------------------------------
    def connectionDistance(self, graph: Dict[str, List[str]], userA: str, userB: str) -> int:
        if userA == userB:
            return 0
        seen = {userA}
        frontier = [userA]
        distance = 0
        while frontier:
            distance += 1
            nxt = []
            for user in frontier:
                for friend in _neighbours(graph, user):
                    if friend == userB:
                        return distance
                    if friend not in seen:
                        seen.add(friend)
                        nxt.append(friend)
            frontier = nxt
        return -1

    # ---- level 2 ----------------------------------------------------------
    def connectionPath(self, graph: Dict[str, List[str]], userA: str, userB: str) -> List[str]:
        if userA == userB:
            return [userA]
        # A FIFO queue that expands neighbours in name order reaches every
        # user first along its alphabetically smallest shortest chain, so the
        # parent recorded at discovery is the right one.
        parent = {userA: None}
        queue = deque([userA])
        while queue:
            user = queue.popleft()
            for friend in sorted(_neighbours(graph, user)):
                if friend in parent:
                    continue
                parent[friend] = user
                if friend == userB:
                    chain = [friend]
                    while parent[chain[-1]] is not None:
                        chain.append(parent[chain[-1]])
                    return chain[::-1]
                queue.append(friend)
        return []

    # ---- level 3 ----------------------------------------------------------
    def suggestFriends(self, graph: Dict[str, List[str]], user: str, k: int) -> List[str]:
        friends = set(_neighbours(graph, user))
        mutual = {}
        for friend in friends:
            for candidate in _neighbours(graph, friend):
                if candidate != user and candidate not in friends:
                    mutual[candidate] = mutual.get(candidate, 0) + 1
        ranked = sorted(mutual, key=lambda name: (-mutual[name], name))
        return ranked[:k]
