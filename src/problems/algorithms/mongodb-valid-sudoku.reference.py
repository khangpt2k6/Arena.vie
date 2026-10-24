# One pass over the cells with a set per row, column and box. Level 1 stops at
# the first repeat; level 2 counts every value per unit, then reports each
# cell whose value repeats in any of its three units. Level 3 fills the board
# by backtracking over the empty cells, with the same sets kept up to date.


class Solution:
    # ---- level 1 ----------------------------------------------------------
    def isValidSudoku(self, board: List[List[str]]) -> bool:
        seen = set()
        for r in range(9):
            for c in range(9):
                digit = board[r][c]
                if digit == ".":
                    continue
                # One key per unit the cell belongs to.
                keys = (("row", r, digit), ("col", c, digit), ("box", r // 3, c // 3, digit))
                if any(key in seen for key in keys):
                    return False
                seen.update(keys)
        return True

    # ---- level 2 ----------------------------------------------------------
    def findConflicts(self, board: List[List[int]]) -> List[List[int]]:
        n = len(board)
        k = int(round(n ** 0.5))
        rows, cols, boxes = Counter(), Counter(), Counter()
        for r in range(n):
            for c in range(n):
                value = board[r][c]
                if value:
                    rows[r, value] += 1
                    cols[c, value] += 1
                    boxes[r // k, c // k, value] += 1
        conflicts = []
        for r in range(n):  # row by row, so the answer comes out sorted
            for c in range(n):
                value = board[r][c]
                if value and (rows[r, value] > 1 or cols[c, value] > 1 or boxes[r // k, c // k, value] > 1):
                    conflicts.append([r, c])
        return conflicts

    # ---- level 3 ----------------------------------------------------------
    def solveSudoku(self, board: List[List[str]]) -> None:
        rows = [set() for _ in range(9)]
        cols = [set() for _ in range(9)]
        boxes = [set() for _ in range(9)]
        empty = []
        for r in range(9):
            for c in range(9):
                digit = board[r][c]
                if digit == ".":
                    empty.append((r, c))
                else:
                    rows[r].add(digit)
                    cols[c].add(digit)
                    boxes[r // 3 * 3 + c // 3].add(digit)

        def fill(at: int) -> bool:
            if at == len(empty):
                return True
            r, c = empty[at]
            b = r // 3 * 3 + c // 3
            for digit in "123456789":
                if digit in rows[r] or digit in cols[c] or digit in boxes[b]:
                    continue
                board[r][c] = digit
                rows[r].add(digit)
                cols[c].add(digit)
                boxes[b].add(digit)
                if fill(at + 1):
                    return True
                rows[r].remove(digit)
                cols[c].remove(digit)
                boxes[b].remove(digit)
            board[r][c] = "."
            return False

        fill(0)
