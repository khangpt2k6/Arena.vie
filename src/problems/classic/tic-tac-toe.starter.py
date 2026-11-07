class TicTacToe:
    """An n by n board that owns the turn order and knows when it is finished."""

    EMPTY = '.'
    NOBODY = '-'

    def __init__(self, size: int) -> None:
        raise NotImplementedError

    def play(self, row: int, col: int) -> str:
        """Place the mark on turn. Returns the winning mark, 'draw' or 'ok'."""
        raise NotImplementedError

    def turn(self) -> str:
        """'X' or 'O' for the player who moves next, or '-' once the game is over."""
        raise NotImplementedError

    def winner(self) -> str:
        raise NotImplementedError

    def over(self) -> bool:
        raise NotImplementedError

    def cell(self, row: int, col: int) -> str:
        raise NotImplementedError

    def rows(self) -> list[str]:
        """One string per row, top row first, like 'X.O'."""
        raise NotImplementedError

    # ---- level 2 ----------------------------------------------------------
    def undo(self) -> tuple[int, int]:
        """Take back the last move still on the board and return its cell."""
        raise NotImplementedError
