# Search the game tree with backtracking: place a mark, check only the lines
# through that cell, recurse, take the mark back. Whose turn it is follows
# from the counts (X moves first), so the board alone decides what can
# happen next. That is what makes level 3 fast: the same position is reached
# by many move orders, so remember its answer the first time.
#
# The board is two bitmasks, one per player, and each line is a mask too, so
# "did that move win" is (mine & line) == line for the few lines through it.
from typing import Dict, List, Tuple


def _line_masks(rows: int, cols: int, k: int) -> List[int]:
    """Every run of k cells in a row, column or diagonal, as a bitmask."""
    out = []
    for r in range(rows):
        for c in range(cols):
            for dr, dc in ((0, 1), (1, 0), (1, 1), (1, -1)):
                end_r, end_c = r + dr * (k - 1), c + dc * (k - 1)
                if 0 <= end_r < rows and 0 <= end_c < cols:
                    mask = 0
                    for i in range(k):
                        mask |= 1 << ((r + dr * i) * cols + c + dc * i)
                    out.append(mask)
    return out


def _solve(board: List[str], k: int) -> List[int]:
    rows, cols = len(board), len(board[0])
    size = rows * cols
    lines = _line_masks(rows, cols, k)
    through = [[m for m in lines if m >> i & 1] for i in range(size)]
    x = o = 0
    for i, ch in enumerate(ch for row in board for ch in row):
        if ch == "X":
            x |= 1 << i
        elif ch == "O":
            o |= 1 << i

    # A board that is already over has one way to finish: no more moves.
    if any(x & m == m for m in lines):
        return [1, 0, 0]
    if any(o & m == m for m in lines):
        return [0, 1, 0]
    full = (1 << size) - 1
    if x | o == full:
        return [0, 0, 1]

    memo: Dict[Tuple[int, int], Tuple[int, int, int]] = {}

    def count(mover: int, other: int) -> Tuple[int, int, int]:
        # Returns (wins for the player to move, wins for the other, draws).
        key = (mover, other)
        if key in memo:
            return memo[key]
        mine = theirs = draws = 0
        free = full & ~(mover | other)
        last = free & (free - 1) == 0  # exactly one empty cell
        while free:
            bit = free & -free
            free ^= bit
            placed = mover | bit
            won = False
            for m in through[bit.bit_length() - 1]:
                if placed & m == m:
                    won = True
                    break
            if won:
                mine += 1
            elif last:
                draws += 1
            else:
                a, b, c = count(other, placed)  # the other player moves next
                mine += b
                theirs += a
                draws += c
        result = (mine, theirs, draws)
        memo[key] = result
        return result

    if bin(x).count("1") == bin(o).count("1"):  # X to move
        a, b, c = count(x, o)
        return [a, b, c]
    a, b, c = count(o, x)
    return [b, a, c]


class Solution:
    # ---- level 1 ----------------------------------------------------------
    def countGames(self, board: List[str]) -> int:
        return sum(_solve(board, 3))

    # ---- level 2 ----------------------------------------------------------
    def countOutcomes(self, board: List[str]) -> List[int]:
        return _solve(board, 3)

    # ---- level 3 ----------------------------------------------------------
    def countOutcomesK(self, board: List[str], k: int) -> List[int]:
        return _solve(board, k)
