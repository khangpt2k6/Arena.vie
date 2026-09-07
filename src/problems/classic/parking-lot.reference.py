SIZES = ("small", "medium", "large")
RANK = {"small": 0, "medium": 1, "large": 2}
HOURLY_RATE = {"small": 5, "medium": 10, "large": 20}


class Spot:
    """One parking spot. It knows whether it is free and who is parked."""

    def __init__(self, label, size):
        self.label = label
        self.size = size
        self._plate = None

    @property
    def is_free(self):
        return self._plate is None

    def fits(self, vehicle_size):
        return RANK[self.size] >= RANK[vehicle_size]

    def take(self, plate):
        self._plate = plate

    def release(self):
        self._plate = None


class Level:
    """A group of spots that all share one size."""

    def __init__(self, size, count):
        self.size = size
        prefix = size[0].upper()
        self.spots = [Spot("%s%d" % (prefix, i + 1), size) for i in range(count)]

    def first_free(self):
        for spot in self.spots:
            if spot.is_free:
                return spot
        return None

    def free_count(self):
        return sum(1 for spot in self.spots if spot.is_free)


class ParkingLot:
    def __init__(self, small, medium, large):
        counts = {"small": small, "medium": medium, "large": large}
        self._levels = {size: Level(size, counts[size]) for size in SIZES}
        self._parked = {}

    def park(self, plate, size):
        if plate in self._parked:
            return "already parked"
        spot = self._choose_spot(size)
        if spot is None:
            return "full"
        spot.take(plate)
        self._parked[plate] = spot
        return spot.label

    def _choose_spot(self, vehicle_size):
        """Smallest fitting spot first, so big spots stay free for big vehicles."""
        for size in SIZES:
            if RANK[size] < RANK[vehicle_size]:
                continue
            spot = self._levels[size].first_free()
            if spot is not None:
                return spot
        return None

    def leave(self, plate, hours):
        spot = self._parked.pop(plate, None)
        if spot is None:
            return "not found"
        label = spot.label
        fee = HOURLY_RATE[spot.size] * max(1, int(hours))
        spot.release()
        return "%s %d" % (label, fee)

    def find(self, plate):
        spot = self._parked.get(plate)
        return spot.label if spot else "not found"

    def available(self, vehicle_size):
        return sum(
            self._levels[size].free_count()
            for size in SIZES
            if RANK[size] >= RANK[vehicle_size]
        )

    def occupancy(self):
        parts = []
        for size in SIZES:
            level = self._levels[size]
            used = len(level.spots) - level.free_count()
            parts.append("%s %d/%d" % (size[0].upper(), used, len(level.spots)))
        return " ".join(parts)
