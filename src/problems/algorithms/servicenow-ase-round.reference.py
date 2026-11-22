# One interview round, four questions. Levels 2 and 3 are the same trick:
# follow "next" pointers with a slow and a fast walker until they meet, then
# walk again from the start to find where the loop begins.


class Solution:
    # ---- level 1 ----------------------------------------------------------
    def singleNumber(self, nums: List[int]) -> int:
        # x ^ x == 0 and x ^ 0 == x, so every pair cancels out.
        result = 0
        for value in nums:
            result ^= value
        return result

    # ---- level 2 ----------------------------------------------------------
    def findDuplicate(self, nums: List[int]) -> int:
        # Read nums as a linked list where index i points to nums[i]. No value
        # is 0, so index 0 is the head, and the repeated value is the index
        # two different arrows point at: the start of the loop.
        slow = fast = 0
        while True:
            slow = nums[slow]
            fast = nums[nums[fast]]
            if slow == fast:
                break
        slow = 0
        while slow != fast:
            slow = nums[slow]
            fast = nums[fast]
        return slow

    # ---- level 3 ----------------------------------------------------------
    def detectCycle(self, head: int, nxt: List[int]) -> int:
        slow = fast = head
        while fast != -1 and nxt[fast] != -1:
            slow = nxt[slow]
            fast = nxt[nxt[fast]]
            if slow == fast:
                return self.loopStart(head, slow, nxt)
        return -1

    def loopStart(self, head: int, meet: int, nxt: List[int]) -> int:
        # The head and the meeting point are the same number of steps away
        # from the start of the loop.
        a, b = head, meet
        while a != b:
            a, b = nxt[a], nxt[b]
        return a

    # ---- level 4 ----------------------------------------------------------
    def zombiesWin(self, grid: List[List[int]], k: int) -> bool:
        humans = sum(row.count(1) for row in grid)
        frontier = [(r, c) for r, row in enumerate(grid) for c, cell in enumerate(row) if cell == 2]
        bitten = set()
        years = 0
        # Every zombie spreads at once, so a breadth-first search by year.
        while humans and frontier and years < k:
            years += 1
            frontier = [cell for z in frontier for cell in self.bite(grid, z, bitten)]
            humans -= len(frontier)
        return humans == 0

    def bite(self, grid: List[List[int]], zombie: tuple, bitten: set) -> List[tuple]:
        r, c = zombie
        fresh = []
        for nr, nc in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
            inside = 0 <= nr < len(grid) and 0 <= nc < len(grid[0])
            if inside and grid[nr][nc] == 1 and (nr, nc) not in bitten:
                bitten.add((nr, nc))
                fresh.append((nr, nc))
        return fresh
