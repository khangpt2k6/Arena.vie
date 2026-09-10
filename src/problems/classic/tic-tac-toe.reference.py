class TicTacToe:
    """An n by n board that owns the turn order and knows when it is finished.

    Every line carries a running signed tally rather than being rescanned. X
    adds one and O subtracts one, so a line is complete the moment its tally
    reaches plus or minus the board size, and only the four lines a move sits
    on ever have to be looked at. That is what keeps `play` constant time on a
    board large enough for a scan to cost something.
    """

    EMPTY = '.'
    NOBODY = '-'

    def __init__(self, size):
        if not isinstance(size, int) or isinstance(size, bool):
            raise ValueError('size must be a whole number')
        if size < 1:
            raise ValueError('size must be at least 1')
        self._size = size
        self._clear()

    def _clear(self):
        """The starting position. Called by the constructor and by reset."""
        size = self._size
        self._cells = [[self.EMPTY] * size for _ in range(size)]
        self._turn = 'X'
        self._winner = self.NOBODY
        self._moves = 0
        # One tally per row, per column, and one for each diagonal.
        self._rows = [0] * size
        self._cols = [0] * size
        self._diag = 0
        self._anti = 0

    def _require_cell(self, row, col):
        for value in (row, col):
            if not isinstance(value, int) or isinstance(value, bool):
                raise ValueError('coordinates must be whole numbers')
            if not 0 <= value < self._size:
                raise ValueError('coordinates must be on the board')

    def _require_open(self, row, col):
        # Order matters: a finished game refuses a move before it is asked
        # whether the coordinates make sense.
        if self._turn == self.NOBODY:
            raise ValueError('the game is over')
        self._require_cell(row, col)
        if self._cells[row][col] != self.EMPTY:
            raise ValueError('cell is taken')

    def _completes_line(self, row, col, step):
        """Fold the move into its four tallies, and say if one just filled."""
        size = self._size
        self._rows[row] += step
        self._cols[col] += step
        if row == col:
            self._diag += step
        if row + col == size - 1:
            self._anti += step

        if abs(self._rows[row]) == size or abs(self._cols[col]) == size:
            return True
        if row == col and abs(self._diag) == size:
            return True
        return row + col == size - 1 and abs(self._anti) == size

    def play(self, row, col):
        """Place the current mark and report what that move did."""
        self._require_open(row, col)
        mark = self._turn
        self._cells[row][col] = mark
        self._moves += 1

        if self._completes_line(row, col, 1 if mark == 'X' else -1):
            self._winner = mark
            self._turn = self.NOBODY
            return mark
        if self._moves == self._size * self._size:
            self._turn = self.NOBODY
            return 'draw'
        self._turn = 'O' if mark == 'X' else 'X'
        return 'ok'

    def turn(self):
        return self._turn

    def winner(self):
        return self._winner

    def over(self):
        return self._turn == self.NOBODY

    def cell(self, row, col):
        self._require_cell(row, col)
        return self._cells[row][col]

    def rows(self):
        return [''.join(row) for row in self._cells]

    def moves(self):
        return self._moves

    def reset(self):
        cleared = self._moves
        self._clear()
        return cleared
