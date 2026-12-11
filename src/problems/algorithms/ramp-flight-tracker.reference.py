# Count flight records per user, then answer "where was this user at this
# time" by sorting each user's flights once and binary searching the
# departure times.
from bisect import bisect_right
from typing import Dict, List, Tuple

# A flight row is [departureAirport, departureTime, arrivalAirport, arrivalTime, userId].
# The times are ISO-8601 UTC strings of one fixed shape, so comparing them as
# strings compares them as moments.


class Solution:
    # ---- level 1 ----------------------------------------------------------
    def mostFlights(self, flights: List[List[str]]) -> str:
        counts: Dict[str, int] = {}
        for flight in flights:
            user = flight[4]
            counts[user] = counts.get(user, 0) + 1
        # Most records first, then the smaller id. Empty input has no winner.
        return min(counts, key=lambda user: (-counts[user], user), default='')


# ---- level 2 ----------------------------------------------------------
class FlightTracker:

    def __init__(self, flights: List[List[str]]):
        # user -> that user's flights as (departs, arrives, origin, destination),
        # sorted by departure. A user's flights never overlap, so this is also
        # the order they were flown in.
        self.trips: Dict[str, List[Tuple[str, str, str, str]]] = {}
        for origin, departs, destination, arrives, user in flights:
            self.trips.setdefault(user, []).append((departs, arrives, origin, destination))
        self.departures: Dict[str, List[str]] = {}
        for user, trips in self.trips.items():
            trips.sort()
            self.departures[user] = [trip[0] for trip in trips]

    def locationAt(self, userId: str, time: str) -> str:
        trips = self.trips.get(userId)
        if not trips:
            return 'unknown'
        # The last flight that has left by `time`, if any.
        i = bisect_right(self.departures[userId], time) - 1
        if i < 0:
            return trips[0][2]  # still waiting at the first airport
        departs, arrives, origin, destination = trips[i]
        if time < arrives:
            return origin + '->' + destination  # in the air
        return destination
