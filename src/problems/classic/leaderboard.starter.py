class Leaderboard:
    """Running totals per player."""

    def __init__(self) -> None:
        raise NotImplementedError

    def add_score(self, player: str, points: int) -> int:
        """Add points to the player's total and return the new total."""
        raise NotImplementedError

    def top(self, k: int) -> int:
        """The sum of the k highest totals on the board."""
        raise NotImplementedError

    def reset(self, player: str) -> None:
        """Take the player off the board."""
        raise NotImplementedError

    # ---- level 2 ----------------------------------------------------------
    def rank(self, player: str) -> int | None:
        """The player's 1 based rank, or None if they are not on the board."""
        raise NotImplementedError
