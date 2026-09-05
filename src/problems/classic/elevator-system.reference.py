class Elevator:
    """One cabin. The system tells it where to go, never how to get there."""

    def __init__(self, elevator_id: int, floor: int = 1) -> None:
        self.id = elevator_id
        self.floor = floor
        self.direction = 'idle'
        self.stops = set()
        self.in_service = True

    def add_stop(self, floor: int) -> None:
        self.stops.add(floor)
        self.retarget()

    def retarget(self) -> None:
        """Keep sweeping while there is work ahead, otherwise turn or rest."""
        above = any(stop > self.floor for stop in self.stops)
        below = any(stop < self.floor for stop in self.stops)
        if self.direction == 'up' and above:
            return
        if self.direction == 'down' and below:
            return
        if above:
            self.direction = 'up'
        elif below:
            self.direction = 'down'
        else:
            self.direction = 'idle'

    def step(self):
        if not self.in_service:
            return None
        if self.floor in self.stops:
            self.stops.discard(self.floor)
            self.retarget()
            return 'E%d open %d' % (self.id, self.floor)
        if not self.stops:
            self.direction = 'idle'
            return None
        self.retarget()
        self.floor += 1 if self.direction == 'up' else -1
        return 'E%d move %d %s' % (self.id, self.floor, self.direction)

    def label(self) -> str:
        stops = ','.join(str(stop) for stop in sorted(self.stops)) or '-'
        direction = self.direction if self.in_service else 'oos'
        return 'E%d %d %s %s' % (self.id, self.floor, direction, stops)


class ElevatorSystem:
    """Owns dispatch and nothing else. Movement belongs to the cabin."""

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
        elevator.in_service = in_service
        if in_service:
            elevator.direction = 'idle'
            return
        orphans = sorted(elevator.stops)
        elevator.stops = set()
        elevator.direction = 'idle'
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
