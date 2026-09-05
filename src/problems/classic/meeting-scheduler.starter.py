class Room:
    def __init__(self, room_id: str, capacity: int) -> None:
        raise NotImplementedError

    def is_free(self, start: int, end: int) -> bool:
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

    def move(self, meeting_id: str, start: int, end: int) -> str | None:
        raise NotImplementedError

    def availability(self, start: int, end: int, attendees: int) -> list:
        raise NotImplementedError

    def schedule(self, room_id: str) -> list:
        """'meeting_id start-end' for each booking, earliest first."""
        raise NotImplementedError
