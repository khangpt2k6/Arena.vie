class Controller:
    def __init__(self, passive_capacity, active_capacity, core_ids):
        raise NotImplementedError

    def set_core_load(self, timestamp, core_id, load):
        """Queues a pending load. It only lands on the next tick."""
        raise NotImplementedError

    def tick(self, timestamp):
        """A list of 'core_id=status' strings for cores whose status changed."""
        raise NotImplementedError

    def get_core_temperature(self, core_id):
        raise NotImplementedError

    def get_core_status(self, core_id):
        """One of 'idle', 'cooling', 'shutdown'."""
        raise NotImplementedError
