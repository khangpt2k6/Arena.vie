AMBIENT = 20.0
SHUTDOWN_TEMP = 80.0
RESTART_TEMP = 50.0
ACTIVE_TEMP = 60.0
ACTIVE_RATE = 0.5
PASSIVE_DEMAND = 2.0
HEAT_FACTOR = 0.02


class Core:
    """Trang thai cua mot nhan. Cho nhan tu giu du lieu va hanh vi cua no."""

    def __init__(self, core_id):
        self.core_id = core_id
        self.temperature = AMBIENT
        self.load = 0.0
        self.is_shutdown = False
        self.active_cooling = False


class Controller:
    def __init__(self, passive_capacity, active_capacity, core_ids):
        self.passive_capacity = float(passive_capacity)
        self.active_capacity = float(active_capacity)
        self.cores = {cid: Core(cid) for cid in core_ids}
        self.order = list(core_ids)
        self.last_timestamp = 0.0

    def set_core_load(self, timestamp, core_id, load):
        raise NotImplementedError

    def tick(self, timestamp):
        raise NotImplementedError

    def get_core_temperature(self, core_id):
        return self.cores[core_id].temperature

    def get_core_status(self, core_id):
        raise NotImplementedError
