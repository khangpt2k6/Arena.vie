AMBIENT = 20.0
SHUTDOWN_TEMP = 80.0
RESTART_TEMP = 50.0
ACTIVE_TEMP = 60.0
ACTIVE_RATE = 0.5
PASSIVE_DEMAND = 2.0
HEAT_FACTOR = 0.02


def vibration_penalty(count):
    """Sum of 10 / F_i percent, where F is 1, 2, 3, 5, 8 and onward."""
    a, b = 1, 2
    total = 0.0
    for _ in range(count):
        total += 10.0 / a
        a, b = b, a + b
    return total


class Core:
    """One processing core. It owns its state and reports its own changes."""

    def __init__(self, core_id):
        self.core_id = core_id
        self.temperature = AMBIENT
        self.load = 0.0
        self.is_shutdown = False
        self.active_cooling = False
        self._pending_load = None
        self._reported_status = "idle"

    @property
    def status(self):
        if self.is_shutdown:
            return "shutdown"
        return "cooling" if self.active_cooling else "idle"

    def demand(self):
        return self.load + PASSIVE_DEMAND

    def drift(self, delta):
        self.temperature = max(AMBIENT, self.temperature + delta)

    def shutdown(self):
        self.is_shutdown = True
        self.load = 0.0
        self.active_cooling = False

    def queue_load(self, load):
        self._pending_load = float(load)

    def take_pending(self):
        pending, self._pending_load = self._pending_load, None
        return pending

    def report(self):
        """A report string when the status changed, otherwise None."""
        if self.status == self._reported_status:
            return None
        self._reported_status = self.status
        return "{}={}".format(self.core_id, self.status)


class Controller:
    """Coordinates the cores. It never reaches into their internals."""

    def __init__(self, passive_capacity, active_capacity, core_ids):
        self._passive_capacity = float(passive_capacity)
        self._active_capacity = float(active_capacity)
        self._cores = {cid: Core(cid) for cid in core_ids}
        self._order = list(core_ids)
        self._last_timestamp = 0.0

    def set_core_load(self, timestamp, core_id, load):
        self._cores[core_id].queue_load(load)

    def get_core_temperature(self, core_id):
        return self._cores[core_id].temperature

    def get_core_status(self, core_id):
        return self._cores[core_id].status

    def tick(self, timestamp):
        dt = float(timestamp) - self._last_timestamp
        self._last_timestamp = float(timestamp)
        if dt > 0:
            self._advance(dt)
        self._trip_overheated()
        self._apply_pending()
        self._select_active_cooling()
        return [line for line in (self._cores[c].report() for c in self._order) if line]

    def _effective_passive(self, active_count):
        penalty = vibration_penalty(active_count)
        return max(0.0, self._passive_capacity * (1.0 - penalty / 100.0))

    def _allocate(self, active_count):
        demands = {cid: self._cores[cid].demand() for cid in self._order}
        total = sum(demands.values())
        capacity = self._effective_passive(active_count)
        if total <= capacity or total == 0.0:
            return demands
        return {cid: capacity * value / total for cid, value in demands.items()}

    def _rate(self, core, allocation, active_ids):
        cooled = self._active_capacity if core.core_id in active_ids else 0.0
        return HEAT_FACTOR * (core.load - allocation[core.core_id] - cooled)

    def _advance(self, dt):
        active_ids = {c for c in self._order if self._cores[c].active_cooling}
        allocation = self._allocate(len(active_ids))
        for cid in self._order:
            core = self._cores[cid]
            core.drift(self._rate(core, allocation, active_ids) * dt)

    def _trip_overheated(self):
        for cid in self._order:
            core = self._cores[cid]
            if not core.is_shutdown and core.temperature >= SHUTDOWN_TEMP:
                core.shutdown()

    def _apply_pending(self):
        for cid in self._order:
            core = self._cores[cid]
            pending = core.take_pending()
            if pending is None:
                continue
            if not core.is_shutdown:
                core.load = pending
            elif core.temperature < RESTART_TEMP:
                core.is_shutdown = False
                core.load = pending

    def _select_active_cooling(self):
        for cid in self._order:
            self._cores[cid].active_cooling = False
        active_ids = set()
        while True:
            allocation = self._allocate(len(active_ids))
            engaged = self._next_to_engage(allocation, active_ids)
            if engaged is None:
                break
            active_ids.add(engaged)
        for cid in active_ids:
            self._cores[cid].active_cooling = True

    def _next_to_engage(self, allocation, active_ids):
        """The first core over a threshold given the current active set."""
        for cid in self._order:
            core = self._cores[cid]
            if core.is_shutdown or cid in active_ids:
                continue
            hot = core.temperature > ACTIVE_TEMP
            climbing = self._rate(core, allocation, active_ids) > ACTIVE_RATE
            if hot or climbing:
                return cid
        return None
