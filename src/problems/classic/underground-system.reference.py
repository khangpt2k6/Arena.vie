class UndergroundSystem:
    """Two maps: open trips by card, and running totals per (start, end) route.

    A route keeps a total time and a trip count rather than a list of trip
    times, so average_time is one lookup and memory grows with the number of
    routes, not the number of trips.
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
        route = (start, station)
        total, trips = self._routes.get(route, (0, 0))
        self._routes[route] = (total + t - started_at, trips + 1)
        return True

    def average_time(self, start, end):
        totals = self._routes.get((start, end))
        if totals is None:
            return None
        total, trips = totals
        return total / trips
