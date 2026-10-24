# Work backwards from the goal. need[i][j] is the least health the player
# must have on stepping into cell (i, j) to finish alive. From a cell the moves
# are right or down, so only the cheaper of the two has to be survived, and the
# cell's own value is added on arrival:
#   need[i][j] = max(1, min(need[i + 1][j], need[i][j + 1]) - dungeon[i][j])
# The max(1, ...) is what a forward DP gets wrong: a big potion later cannot
# pay for dropping to 0 earlier. One row of the table is enough. O(m * n).


class Solution:
    def calculateMinimumHP(self, dungeon: List[List[int]]) -> int:
        rows, cols = len(dungeon), len(dungeon[0])
        inf = float("inf")
        # need[j] holds row i + 1 while row i is filled in, right to left.
        need = [inf] * (cols + 1)
        need[cols - 1] = 1  # standing below the goal: 1 health is enough
        for i in range(rows - 1, -1, -1):
            row = dungeon[i]
            for j in range(cols - 1, -1, -1):
                cheaper = min(need[j], need[j + 1])
                need[j] = max(1, cheaper - row[j])
            need[cols] = inf
        return int(need[0])
