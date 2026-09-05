class ParkingLot:
    def __init__(self, small, medium, large):
        raise NotImplementedError

    def park(self, plate, size):
        """A spot label, or 'full', or 'already parked'."""
        raise NotImplementedError

    def leave(self, plate, hours):
        """'LABEL FEE', or 'not found'."""
        raise NotImplementedError

    def find(self, plate):
        raise NotImplementedError

    def available(self, vehicle_size):
        raise NotImplementedError

    def occupancy(self):
        """Shaped like 'S 1/2 M 0/2 L 1/1'."""
        raise NotImplementedError
