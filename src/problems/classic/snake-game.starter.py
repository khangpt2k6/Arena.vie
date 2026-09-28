class SnakeGame:
    """A snake on a grid of height rows and width columns that eats food in order."""

    DIRECTIONS = {'U': (-1, 0), 'D': (1, 0), 'L': (0, -1), 'R': (0, 1)}

    def __init__(self, width: int, height: int, food: list[list[int]]) -> None:
        raise NotImplementedError

    def move(self, direction: str) -> int:
        """The score after this move, or -1 once the game is over."""
        raise NotImplementedError

    def score(self) -> int:
        """Pieces of food eaten so far."""
        raise NotImplementedError

    def length(self) -> int:
        """Cells in the snake, head and tail included."""
        raise NotImplementedError
