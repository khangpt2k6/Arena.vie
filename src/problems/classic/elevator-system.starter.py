class Elevator:
    """One cabin. It owns its floor, its direction and the stops it still owes."""

    def __init__(self, elevator_id: int, floor: int = 1) -> None:
        raise NotImplementedError


class ElevatorSystem:
    def __init__(self, elevators: int, floors: int) -> None:
        raise NotImplementedError

    def request_external(self, floor: int, direction: str) -> int:
        """Give a hallway call to one cabin. Returns that cabin's id."""
        raise NotImplementedError

    def request_internal(self, elevator_id: int, floor: int) -> None:
        """Add a stop to this cabin only."""
        raise NotImplementedError

    def step(self) -> list:
        """Run one tick. Returns the events, in cabin id order."""
        raise NotImplementedError

    def status(self) -> str:
        """Shaped like 'E0 3 up 5,7 | E1 1 idle -'."""
        raise NotImplementedError

    # ---- level 2 ----------------------------------------------------------
    def set_service(self, elevator_id: int, in_service: bool) -> None:
        """Take a cabin out of service, or put it back."""
        raise NotImplementedError
