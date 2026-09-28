class Task:
    """One unit of work and the count of things it is still waiting on."""

    def __init__(self, name, priority, sequence, blockers):
        self.name = name
        self.priority = int(priority)
        self.sequence = sequence
        self.blockers = blockers
        self.cancelled = False
        self.done = False
