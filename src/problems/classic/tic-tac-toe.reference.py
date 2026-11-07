class TicTacToe:
    """An n by n board that owns the turn order and knows when it is finished.

    Every line keeps a running signed count instead of being rescanned. X
    adds one and O subtracts one, so a line is full of one mark the moment its
    count reaches plus or minus the board size, and only the four lines
    through the new cell ever need a look. That keeps play constant time.

    Undo needs the order of the moves, so accepted moves go on a stack. Taking
    one back adds the opposite step to the same four counts, which leaves
    every count exactly as it was before the move.
    """

    EMPTY = '.'
    NOBODY = '-'

    def __init__(self, size):
        self._size = size
        self._cells = [[self.EMPTY] * size for _ in range(size)]
        self._turn = 'X'
        self._winner = self.NOBODY
        self._history = []
        # One count per row, per column, and one for each diagonal.
        self._rows = [0] * size
        self._cols = [0] * size
        self._diag = 0
        self._anti = 0

    def play(self, row, col):
        """Place the mark on turn and report what that move did."""
        # Order matters: a finished game refuses a move before it looks at
        # the coordinates.
        if self._turn == self.NOBODY:
            raise ValueError('the game is over')
        self._require_cell(row, col)
        if self._cells[row][col] != self.EMPTY:
            raise ValueError('cell is taken')

        mark = self._turn
        self._cells[row][col] = mark
        self._history.append((row, col))
        # The win test comes first: the last free cell can also complete a line.
        if self._count(row, col, 1 if mark == 'X' else -1):
            self._winner = mark
            self._turn = self.NOBODY
            return mark
        if len(self._history) == self._size * self._size:
            self._turn = self.NOBODY
            return 'draw'
        self._turn = 'O' if mark == 'X' else 'X'
        return 'ok'

    def undo(self):
        """Take back the last move. Returns its cell as (row, col)."""
        if not self._history:
            raise ValueError('nothing to undo')
        row, col = self._history.pop()
        mark = self._cells[row][col]
        self._cells[row][col] = self.EMPTY
        self._count(row, col, -1 if mark == 'X' else 1)
        # Nothing can be played after a win, so if the game was won, the move
        # just taken back was the winning one. Either way the game is open.
        self._winner = self.NOBODY
        self._turn = mark
        return (row, col)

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

    def _require_cell(self, row, col):
        if not (0 <= row < self._size and 0 <= col < self._size):
            raise ValueError('coordinates must be on the board')

    def _count(self, row, col, step):
        """Add step to the four lines through (row, col). True if one is now full."""
        size = self._size
        self._rows[row] += step
        self._cols[col] += step
        full = abs(self._rows[row]) == size or abs(self._cols[col]) == size
        if row == col:
            self._diag += step
            full = full or abs(self._diag) == size
        if row + col == size - 1:
            self._anti += step
            full = full or abs(self._anti) == size
        return full
