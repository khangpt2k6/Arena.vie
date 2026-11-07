class Elevator:
    """One cabin. The system tells it where to go, never how to get there."""

    def __init__(self, elevator_id: int, floor: int = 1) -> None:
        self.id = elevator_id
        self._floor = floor
        self._direction = 'idle'
        self._stops = set()
        self._in_service = True

    # The system is allowed to ask where a cabin is and which way it is going,
    # because that is what dispatch scores on. It is not allowed to write any
    # of it: every change here goes through a method that keeps the direction
    # and the stop set consistent with each other.
    @property
    def floor(self) -> int:
        return self._floor

    @property
    def direction(self) -> str:
        return self._direction

    @property
    def in_service(self) -> bool:
        return self._in_service

    def go_out_of_service(self) -> list:
        """Stand down, and hand back the stops this cabin can no longer serve."""
        orphans = sorted(self._stops)
        self._stops = set()
        self._direction = 'idle'
        self._in_service = False
        return orphans

    def return_to_service(self) -> None:
        self._in_service = True
        self._direction = 'idle'
        self._stops = set()

    def add_stop(self, floor: int) -> None:
        self._stops.add(floor)
        self._retarget()

    def _retarget(self) -> None:
        """Keep sweeping while there is work ahead, otherwise turn or rest."""
        above = any(stop > self._floor for stop in self._stops)
        below = any(stop < self._floor for stop in self._stops)
        if self._direction == 'up' and above:
            return
        if self._direction == 'down' and below:
            return
        if above:
            self._direction = 'up'
        elif below:
            self._direction = 'down'
        else:
            self._direction = 'idle'

    def step(self):
        if not self._in_service:
            return None
        if self._floor in self._stops:
            self._stops.discard(self._floor)
            self._retarget()
            return 'E%d open %d' % (self.id, self._floor)
        if not self._stops:
            self._direction = 'idle'
            return None
        self._retarget()
        self._floor += 1 if self._direction == 'up' else -1
        return 'E%d move %d %s' % (self.id, self._floor, self._direction)

    def label(self) -> str:
        stops = ','.join(str(stop) for stop in sorted(self._stops)) or '-'
        direction = self._direction if self._in_service else 'oos'
        return 'E%d %d %s %s' % (self.id, self._floor, direction, stops)


class ElevatorSystem:
    """Owns dispatch and nothing else. Movement belongs to the cabin.

    The system only ever adds stops and asks each cabin to step. Taking a
    cabin out of service is the same move in reverse: pull its stops off and
    hand them to the others through the add_stop dispatch already uses.
    """

    def __init__(self, elevators: int, floors: int) -> None:
        self.floors = floors
        self.elevators = [Elevator(index) for index in range(elevators)]

    def _check_floor(self, floor: int) -> None:
        if floor < 1 or floor > self.floors:
            raise ValueError('bad floor: %d' % floor)

    def _score(self, elevator: Elevator, floor: int, direction: str) -> int:
        distance = abs(floor - elevator.floor)
        if elevator.direction == 'idle':
            return distance
        if elevator.direction == 'up' and direction == 'up' and floor >= elevator.floor:
            return distance
        if elevator.direction == 'down' and direction == 'down' and floor <= elevator.floor:
            return distance
        return distance + self.floors

    def request_external(self, floor: int, direction: str) -> int:
        self._check_floor(floor)
        if direction not in ('up', 'down'):
            raise ValueError('bad direction: ' + direction)
        available = [e for e in self.elevators if e.in_service]
        if not available:
            return -1
        best = min(available, key=lambda e: (self._score(e, floor, direction), e.id))
        best.add_stop(floor)
        return best.id

    def request_internal(self, elevator_id: int, floor: int) -> None:
        self._check_floor(floor)
        elevator = self.elevators[elevator_id]
        if elevator.in_service:
            elevator.add_stop(floor)

    def set_service(self, elevator_id: int, in_service: bool) -> None:
        elevator = self.elevators[elevator_id]
        if elevator.in_service == in_service:
            return
        if in_service:
            elevator.return_to_service()
            return
        orphans = elevator.go_out_of_service()
        others = [e for e in self.elevators if e.in_service]
        for floor in orphans:
            if not others:
                break
            best = min(others, key=lambda e: (abs(floor - e.floor), e.id))
            best.add_stop(floor)

    def step(self) -> list:
        events = []
        for elevator in self.elevators:
            event = elevator.step()
            if event is not None:
                events.append(event)
        return events

    def status(self) -> str:
        return ' | '.join(elevator.label() for elevator in self.elevators)
