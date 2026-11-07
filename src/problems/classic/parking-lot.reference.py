SIZES = ("small", "medium", "large")
RANK = {"small": 0, "medium": 1, "large": 2}
HOURLY_RATE = {"small": 5, "medium": 10, "large": 20}


def fitting_sizes(vehicle_size):
    """The spot sizes a vehicle fits, smallest first."""
    return SIZES[RANK[vehicle_size]:]


class Spot:
    """One parking spot. It knows whether it is free and who is parked."""

    def __init__(self, label, size):
        self.label = label
        self.size = size
        self._plate = None

    @property
    def is_free(self):
        return self._plate is None

    def take(self, plate):
        self._plate = plate

    def release(self):
        self._plate = None


class Floor:
    """The spots of one floor, grouped by size, each group in label order."""

    def __init__(self, spots_by_size):
        self._spots = spots_by_size

    def first_free(self, vehicle_size):
        """Smallest fitting size first, then the lowest number in that size."""
        for size in fitting_sizes(vehicle_size):
            spot = next((s for s in self._spots[size] if s.is_free), None)
            if spot is not None:
                return spot
        return None

    def free_count(self, vehicle_size):
        return sum(self.total(size) - self.used(size) for size in fitting_sizes(vehicle_size))

    def used(self, size):
        return sum(1 for spot in self._spots[size] if not spot.is_free)

    def total(self, size):
        return len(self._spots[size])


class ParkingLot:
    """Floors in order from the ground up, plus an index from plate to spot.

    The constructor builds floor 1 the same way add_floor builds every later
    floor. Label numbers count across floors, so the lot, not the floor,
    remembers how many spots of each size exist so far.
    """

    def __init__(self, small, medium, large):
        self._floors = []
        self._made = {size: 0 for size in SIZES}
        self._parked = {}
        self.add_floor(small, medium, large)

    def add_floor(self, small, medium, large):
        counts = {"small": small, "medium": medium, "large": large}
        spots = {size: self._new_spots(size, counts[size]) for size in SIZES}
        self._floors.append(Floor(spots))
        return len(self._floors)

    def _new_spots(self, size, count):
        first = self._made[size] + 1
        self._made[size] += count
        letter = size[0].upper()
        return [Spot("%s%d" % (letter, number), size) for number in range(first, first + count)]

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
        """Lowest floor first. Only go up when nothing on this floor fits."""
        for floor in self._floors:
            spot = floor.first_free(vehicle_size)
            if spot is not None:
                return spot
        return None

    def leave(self, plate, hours):
        spot = self._parked.pop(plate, None)
        if spot is None:
            return "not found"
        fee = HOURLY_RATE[spot.size] * max(1, int(hours))
        spot.release()
        return "%s %d" % (spot.label, fee)

    def find(self, plate):
        spot = self._parked.get(plate)
        return spot.label if spot else "not found"

    def available(self, vehicle_size):
        return sum(floor.free_count(vehicle_size) for floor in self._floors)

    def occupancy(self):
        parts = []
        for size in SIZES:
            used = sum(floor.used(size) for floor in self._floors)
            total = sum(floor.total(size) for floor in self._floors)
            parts.append("%s %d/%d" % (size[0].upper(), used, total))
        return " ".join(parts)
