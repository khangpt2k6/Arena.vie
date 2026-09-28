from collections import deque


class SnakeGame:
    """A snake on a grid of height rows and width columns that eats food in order.

    The body is held twice, and both copies always hold the same cells. The
    deque runs from head to tail, so adding a head and dropping a tail are
    O(1). The set answers "is this cell part of the body" in O(1). Neither
    structure gives both on its own.
    """

    DIRECTIONS = {'U': (-1, 0), 'D': (1, 0), 'L': (0, -1), 'R': (0, 1)}

    def __init__(self, width, height, food):
        self._width = width
        self._height = height
        self._food = [tuple(cell) for cell in food]
        self._eaten = 0
        self._body = deque([(0, 0)])
        self._cells = {(0, 0)}
        self._over = False

    def move(self, direction):
        if self._over:
            return -1
        target = self._next_head(direction)
        grows = target == self._current_food()
        if not self._inside(target) or self._hits_body(target, grows):
            self._over = True
            return -1
        if grows:
            self._eaten += 1
        else:
            self._cells.discard(self._body.pop())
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

    def _current_food(self):
        if self._eaten < len(self._food):
            return self._food[self._eaten]
        return None

    def _inside(self, cell):
        row, col = cell
        return 0 <= row < self._height and 0 <= col < self._width

    def _hits_body(self, target, grows):
        """True when target is a body cell that is still there after this move.

        On a move that does not eat, the tail leaves its cell on the same
        move, so the head may take it. On a move that eats, the tail stays.
        """
        if target not in self._cells:
            return False
        return grows or target != self._body[-1]
