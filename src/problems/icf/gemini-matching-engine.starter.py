class MatchingEngine:
    def __init__(self) -> None:
        raise NotImplementedError

    def process(self, line: str) -> list[str]:
        """Handle one input line and return the trade lines it caused, in order."""
        raise NotImplementedError

    def remaining(self) -> list[str]:
        """Every resting order as 'OrderID Side Instrument RemainingQty Price'."""
        raise NotImplementedError
