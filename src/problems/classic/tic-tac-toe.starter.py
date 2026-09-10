class TicTacToe:
    """An n by n board that owns the turn order and knows when it is finished."""

    EMPTY = '.'
    NOBODY = '-'

    def __init__(self, size):
        raise NotImplementedError

    def play(self, row, col):
        raise NotImplementedError

    def turn(self):
        raise NotImplementedError

    def winner(self):
        raise NotImplementedError

    def over(self):
        raise NotImplementedError

    def cell(self, row, col):
        raise NotImplementedError

    def rows(self):
        raise NotImplementedError

    def moves(self):
        raise NotImplementedError

    def reset(self):
        raise NotImplementedError
