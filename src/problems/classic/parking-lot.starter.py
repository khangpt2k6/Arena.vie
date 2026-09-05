class ParkingLot:
    def __init__(self, small: int, medium: int, large: int) -> None:
        raise NotImplementedError

    def park(self, plate: str, size: str) -> str:
        """A spot label, or 'full', or 'already parked'."""
        raise NotImplementedError

    def leave(self, plate: str, hours: int) -> str:
        """'LABEL FEE', or 'not found'."""
        raise NotImplementedError

    def find(self, plate: str) -> str:
        raise NotImplementedError

    def available(self, vehicle_size: str) -> int:
        raise NotImplementedError

    def occupancy(self) -> str:
        """Shaped like 'S 1/2 M 0/2 L 1/1'."""
        raise NotImplementedError
