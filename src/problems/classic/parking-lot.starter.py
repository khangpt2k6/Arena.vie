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
        """A spot label, or 'not found'."""
        raise NotImplementedError

    def available(self, vehicle_size: str) -> int:
        """Free spots that fit this vehicle size, bigger sizes included."""
        raise NotImplementedError

    def occupancy(self) -> str:
        """Shaped like 'S 1/2 M 0/2 L 1/1'."""
        raise NotImplementedError

    # ---- level 2 ----------------------------------------------------------
    def add_floor(self, small: int, medium: int, large: int) -> int:
        """Build a new floor on top and return its number."""
        raise NotImplementedError
