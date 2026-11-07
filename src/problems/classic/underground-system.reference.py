class UndergroundSystem:
    """Open trips by card, and running totals of trip times per route.

    A card's trip is open from check in to check out. When it finishes, its
    time goes onto the (start, end) route. Each route keeps a list of running
    totals: entry i is the sum of the first i trip times, starting at 0. The
    last k trips then add up to one subtraction, and the trip count is the
    length of the list minus one, so both averages are O(1).
    """

    def __init__(self):
        self._open_trips = {}
        self._routes = {}

    def check_in(self, card_id, station, t):
        if card_id in self._open_trips:
            return False
        self._open_trips[card_id] = (station, t)
        return True

    def check_out(self, card_id, station, t):
        trip = self._open_trips.pop(card_id, None)
        if trip is None:
            return False
        start, started_at = trip
        sums = self._routes.setdefault((start, station), [0])
        sums.append(sums[-1] + t - started_at)
        return True

    def average_time(self, start, end):
        sums = self._routes.get((start, end))
        if sums is None:
            return None
        return sums[-1] / (len(sums) - 1)

    def recent_average(self, start, end, k):
        sums = self._routes.get((start, end))
        if sums is None:
            return None
        k = min(k, len(sums) - 1)
        return (sums[-1] - sums[-1 - k]) / k
