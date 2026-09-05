class Elevator:
    """One cabin. It owns its floor, its direction and the stops it still owes."""

    def __init__(self, elevator_id: int, floor: int = 1) -> None:
        raise NotImplementedError


class ElevatorSystem:
    def __init__(self, elevators: int, floors: int) -> None:
        raise NotImplementedError

    def request_external(self, floor: int, direction: str) -> int:
        """Dispatch a hall call. Returns the id of the elevator that took it."""
        raise NotImplementedError

    def request_internal(self, elevator_id: int, floor: int) -> None:
        raise NotImplementedError

    def set_service(self, elevator_id: int, in_service: bool) -> None:
        raise NotImplementedError

    def step(self) -> list:
        """Advance one tick. Returns the events, in elevator id order."""
        raise NotImplementedError

    def status(self) -> str:
        """Shaped like 'E0 3 up 5,7 | E1 1 idle -'."""
        raise NotImplementedError
