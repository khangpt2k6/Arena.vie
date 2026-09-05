class Controller:
    def __init__(
        self,
        passive_capacity: float,
        active_capacity: float,
        core_ids: list[str],
    ) -> None:
        raise NotImplementedError

    def set_core_load(self, timestamp: float, core_id: str, load: float) -> None:
        """Queues a pending load. It only lands on the next tick."""
        raise NotImplementedError

    def tick(self, timestamp: float) -> list[str]:
        """'core_id=status' for every core whose status changed."""
        raise NotImplementedError

    def get_core_temperature(self, core_id: str) -> float:
        raise NotImplementedError

    def get_core_status(self, core_id: str) -> str:
        """One of 'idle', 'cooling', 'shutdown'."""
        raise NotImplementedError
