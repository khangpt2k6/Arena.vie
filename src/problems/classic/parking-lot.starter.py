SIZES = ("small", "medium", "large")
RANK = {"small": 0, "medium": 1, "large": 2}
HOURLY_RATE = {"small": 5, "medium": 10, "large": 20}


class Spot:
    """One parking spot."""

    def __init__(self, label, size):
        self.label = label
        self.size = size
        self.plate = None

    @property
    def is_free(self):
        raise NotImplementedError

    def fits(self, vehicle_size):
        raise NotImplementedError


class Level:
    """A group of spots that all share one size."""

    def __init__(self, size, count):
        self.size = size
        prefix = size[0].upper()
        self.spots = [Spot("%s%d" % (prefix, i + 1), size) for i in range(count)]

    def first_free(self):
        raise NotImplementedError

    def free_count(self):
        raise NotImplementedError


class ParkingLot:
    def __init__(self, small, medium, large):
        counts = {"small": small, "medium": medium, "large": large}
        self._levels = {size: Level(size, counts[size]) for size in SIZES}
        self._parked = {}

    def park(self, plate, size):
        raise NotImplementedError

    def leave(self, plate, hours):
        raise NotImplementedError

    def find(self, plate):
        raise NotImplementedError

    def available(self, vehicle_size):
        raise NotImplementedError

    def occupancy(self):
        raise NotImplementedError
