class Booking:
    """One meeting: what it is, when it runs, and which room holds it."""

    def __init__(self, meeting_id: str, start: int, end: int, attendees: int):
        self.id = meeting_id
        self.start = start
        self.end = end
        self.attendees = attendees
        self.room = None


class Room:
    """Owns its own calendar. It answers about itself and nothing else."""

    def __init__(self, room_id: str, capacity: int) -> None:
        self.id = room_id
        self.capacity = int(capacity)
        self._bookings = []

    def is_free(self, start: int, end: int) -> bool:
        # Half open intervals, so touching at an endpoint is not a clash.
        return all(end <= b.start or start >= b.end for b in self._bookings)

    def fits(self, attendees: int) -> bool:
        return self.capacity >= attendees

    def attach(self, booking: Booking) -> None:
        self._bookings.append(booking)
        booking.room = self

    def detach(self, booking: Booking) -> None:
        self._bookings.remove(booking)
        booking.room = None

    def timetable(self) -> list:
        ordered = sorted(self._bookings, key=lambda b: (b.start, b.end, b.id))
        return ['%s %d-%d' % (b.id, b.start, b.end) for b in ordered]


class Scheduler:
    """Owns the room choice. It never touches a room's calendar directly.

    Every booking goes to the smallest room that can take it, ties broken by
    room id, and a dict from meeting id to booking makes cancel and move find
    their meeting at once. A move takes the booking out of its room first, so
    it cannot clash with itself, and puts it back untouched if nothing fits.
    """

    def __init__(self) -> None:
        self._rooms = {}
        self._meetings = {}

    def add_room(self, room_id: str, capacity: int) -> bool:
        if room_id in self._rooms:
            return False
        self._rooms[room_id] = Room(room_id, capacity)
        return True

    def _candidates(self, start: int, end: int, attendees: int) -> list:
        return [
            room
            for room in self._rooms.values()
            if room.fits(attendees) and room.is_free(start, end)
        ]

    def _best(self, start: int, end: int, attendees: int):
        rooms = self._candidates(start, end, attendees)
        if not rooms:
            return None
        return min(rooms, key=lambda room: (room.capacity, room.id))

    def book(self, meeting_id: str, start: int, end: int, attendees: int):
        if meeting_id in self._meetings or end <= start or attendees <= 0:
            return None
        room = self._best(start, end, attendees)
        if room is None:
            return None
        booking = Booking(meeting_id, start, end, attendees)
        room.attach(booking)
        self._meetings[meeting_id] = booking
        return room.id

    def cancel(self, meeting_id: str) -> bool:
        booking = self._meetings.pop(meeting_id, None)
        if booking is None:
            return False
        booking.room.detach(booking)
        return True

    def availability(self, start: int, end: int, attendees: int) -> list:
        if end <= start or attendees <= 0:
            return []
        return sorted(room.id for room in self._candidates(start, end, attendees))

    def schedule(self, room_id: str) -> list:
        room = self._rooms.get(room_id)
        return [] if room is None else room.timetable()

    def move(self, meeting_id: str, start: int, end: int):
        booking = self._meetings.get(meeting_id)
        if booking is None or end <= start:
            return None
        original = booking.room
        # Out of its room first, so the meeting cannot block its own move.
        original.detach(booking)
        room = self._best(start, end, booking.attendees)
        if room is None:
            # Nothing fits, so the meeting goes back exactly where it was.
            original.attach(booking)
            return None
        booking.start = start
        booking.end = end
        room.attach(booking)
        return room.id
