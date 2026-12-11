# One engine for all three levels. A column is a list from its top disc down
# to the newest one, so a push is an append, and the disc in row r of a column
# of height h sits at index h - 1 - r. The columns live in a dict keyed by
# column number, which is what lets level 3 drop the edges of the board.


def push(stacks: Dict[int, List[str]], player: str, column: int, rows: Optional[int]) -> None:
    """Drop one disc in at the bottom. A full column loses its top disc."""
    stack = stacks.setdefault(column, [])
    stack.append(player)
    if rows is not None and len(stack) > rows:
        del stack[0]


def disc_at(stacks: Dict[int, List[str]], row: int, column: int) -> str:
    stack = stacks.get(column)
    if stack is None or row >= len(stack):
        return ""
    return stack[len(stack) - 1 - row]


def row_run(stacks: Dict[int, List[str]], row: int, column: int, k: int) -> int:
    """How many equal discs sit side by side through this cell, counted up to k."""
    player = disc_at(stacks, row, column)
    run = 1
    for step in (-1, 1):
        c = column + step
        while run < k and disc_at(stacks, row, c) == player:
            run += 1
            c += step
    return run


def winners_after(stacks: Dict[int, List[str]], column: int, k: int) -> Set[str]:
    """Who has k in a line right after a push into this column."""
    stack = stacks[column]
    won = set()
    # Up the column: the old discs moved together, so only the run that
    # starts at the new disc can be longer than it was.
    bottom = 1
    while bottom < k and bottom < len(stack) and stack[-1 - bottom] == stack[-1]:
        bottom += 1
    if bottom >= k:
        won.add(stack[-1])
    # Along the rows: every row this column reaches holds a different disc now.
    for row in range(len(stack)):
        if row_run(stacks, row, column, k) >= k:
            won.add(disc_at(stacks, row, column))
    return won


def first_winner(k: int, players: str, columns: List[int], rows: Optional[int]) -> List[int]:
    stacks = {}
    for move, (player, column) in enumerate(zip(players, columns), start=1):
        push(stacks, player, column, rows)
        won = winners_after(stacks, column, k)
        if won:
            return [move, int("B" in won), int("R" in won)]
    return [-1, 0, 0]


class Solution:
    # ---- level 1 ----------------------------------------------------------
    def finalBoard(self, rows: int, cols: int, players: str, columns: List[int]) -> List[str]:
        stacks = {}
        for player, column in zip(players, columns):
            push(stacks, player, column, rows)
        board = []
        for row in range(rows - 1, -1, -1):  # top row first
            board.append("".join(disc_at(stacks, row, c) or "." for c in range(cols)))
        return board

    # ---- level 2 ----------------------------------------------------------
    def firstWinner(self, rows: int, cols: int, k: int, players: str, columns: List[int]) -> List[int]:
        return first_winner(k, players, columns, rows)

    # ---- level 3 ----------------------------------------------------------
    def firstWinnerUnbounded(self, k: int, players: str, columns: List[int]) -> List[int]:
        # No ceiling, so nothing is ever pushed off the top.
        return first_winner(k, players, columns, None)
