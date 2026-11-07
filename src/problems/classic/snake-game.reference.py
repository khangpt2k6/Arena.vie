from collections import deque


class SnakeGame:
    """A snake on a grid of height rows and width columns that eats food in order.

    The body is held twice, and both copies always hold the same cells. The
    deque runs from head to tail, so adding a head and dropping a tail are
    O(1). The set answers "is this cell part of the body" in O(1).

    The growth the snake still owes is one number. A move keeps the tail
    exactly when that number is above zero, so the tail rule asks it, not
    whether this particular move eats.
    """

    DIRECTIONS = {'U': (-1, 0), 'D': (1, 0), 'L': (0, -1), 'R': (0, 1)}

    def __init__(self, width, height, food):
        self._width = width
        self._height = height
        # Each piece is (cell, size). A plain [row, col] piece has size 1.
        self._food = [((piece[0], piece[1]), piece[2] if len(piece) > 2 else 1) for piece in food]
        self._eaten = 0
        self._owed = 0
        self._body = deque([(0, 0)])
        self._cells = {(0, 0)}
        self._over = False

    def move(self, direction):
        if self._over:
            return -1
        target = self._next_head(direction)
        food_cell, size = self._food_on_grid()
        eats = target == food_cell
        owed = self._owed + (size if eats else 0)
        keeps_tail = owed > 0
        if not self._inside(target) or self._hits_body(target, keeps_tail):
            self._over = True
            return -1

        # The move is legal. Only now does anything change.
        if eats:
            self._eaten += 1
        if keeps_tail:
            owed -= 1
        else:
            self._cells.discard(self._body.pop())
        self._owed = owed
        self._body.appendleft(target)
        self._cells.add(target)
        return self._eaten

    def score(self):
        return self._eaten

    def length(self):
        return len(self._body)

    def _next_head(self, direction):
        row_step, col_step = self.DIRECTIONS[direction]
        row, col = self._body[0]
        return (row + row_step, col + col_step)

    def _food_on_grid(self):
        """(cell, size) of the piece on the grid, or (None, 0) once all are eaten."""
        if self._eaten < len(self._food):
            return self._food[self._eaten]
        return None, 0

    def _inside(self, cell):
        row, col = cell
        return 0 <= row < self._height and 0 <= col < self._width

    def _hits_body(self, target, keeps_tail):
        """True when target is a body cell that is still there after this move.

        The tail leaves its cell on the same move the head arrives, unless the
        snake is still growing. Only a leaving tail frees its cell.
        """
        if target not in self._cells:
            return False
        return keeps_tail or target != self._body[-1]
