# Search the game tree with backtracking: place a mark, check only the lines
# through that cell, recurse, take the mark back. Whose turn it is follows
# from the counts (X moves first), so the board alone decides what can
# happen next. That is what makes level 3 fast: the same position is reached
# by many move orders, so remember its answer the first time.
#
# The board is two bitmasks, one per player, and each line is a mask too, so
# "did that move win" is (mine & line) == line for the few lines through it.
from functools import lru_cache
from typing import Callable, List, Tuple


def _line_masks(rows: int, cols: int, k: int) -> List[int]:
    """Every run of k cells in a row, column or diagonal, as a bitmask."""
    out = []
    for r in range(rows):
        for c in range(cols):
            for dr, dc in ((0, 1), (1, 0), (1, 1), (1, -1)):
                end_r, end_c = r + dr * (k - 1), c + dc * (k - 1)
                if 0 <= end_r < rows and 0 <= end_c < cols:
                    out.append(sum(1 << ((r + dr * i) * cols + c + dc * i) for i in range(k)))
    return out


def _counter(lines: List[int], size: int) -> Callable[[int, int], Tuple[int, int, int]]:
    """How the games from a position end, each position worked out once."""
    full = (1 << size) - 1
    through = [[m for m in lines if m >> i & 1] for i in range(size)]

    @lru_cache(maxsize=None)
    def count(mover: int, other: int) -> Tuple[int, int, int]:
        # Returns (wins for the player to move, wins for the other, draws).
        mine = theirs = draws = 0
        free = full & ~(mover | other)
        last = free & (free - 1) == 0  # exactly one empty cell
        while free:
            bit = free & -free
            free ^= bit
            placed = mover | bit
            if any(placed & m == m for m in through[bit.bit_length() - 1]):
                mine += 1
            elif last:
                draws += 1
            else:
                a, b, c = count(other, placed)  # the other player moves next
                mine += b
                theirs += a
                draws += c
        return mine, theirs, draws

    return count


def _solve(board: List[str], k: int) -> List[int]:
    lines = _line_masks(len(board), len(board[0]), k)
    cells = "".join(board)
    x = sum(1 << i for i, ch in enumerate(cells) if ch == "X")
    o = sum(1 << i for i, ch in enumerate(cells) if ch == "O")

    # A board that is already over has one way to finish: no more moves.
    if any(x & m == m for m in lines):
        return [1, 0, 0]
    if any(o & m == m for m in lines):
        return [0, 1, 0]
    if "." not in cells:
        return [0, 0, 1]

    count = _counter(lines, len(cells))
    if cells.count("X") == cells.count("O"):  # X to move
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
