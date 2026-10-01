class RiderBook:
    """How many trips each rider has completed. A rider never seen has 0."""

    def __init__(self, completed: dict[str, int] | None = None):
        self._completed = dict(completed or {})

    def completed(self, rider_id: str) -> int:
        return self._completed.get(rider_id, 0)

    def record_trip(self, rider_id: str) -> None:
        self._completed[rider_id] = self.completed(rider_id) + 1
