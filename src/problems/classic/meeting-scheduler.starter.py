class Room:
    """One room. It owns its capacity and its own calendar."""

    def __init__(self, room_id: str, capacity: int) -> None:
        raise NotImplementedError


class Scheduler:
    def __init__(self) -> None:
        raise NotImplementedError

    def add_room(self, room_id: str, capacity: int) -> bool:
        raise NotImplementedError

    def book(self, meeting_id: str, start: int, end: int, attendees: int) -> str | None:
        """The room that took it, or None."""
        raise NotImplementedError

    def cancel(self, meeting_id: str) -> bool:
        raise NotImplementedError

    def availability(self, start: int, end: int, attendees: int) -> list:
        """Ids of every room that can take this meeting, sorted."""
        raise NotImplementedError

    def schedule(self, room_id: str) -> list:
        """'meeting_id start-end' for each booking, earliest first."""
        raise NotImplementedError

    # ---- level 2 ----------------------------------------------------------
    def move(self, meeting_id: str, start: int, end: int) -> str | None:
        """Give the meeting a new time. Return its room, or None and change nothing."""
        raise NotImplementedError
