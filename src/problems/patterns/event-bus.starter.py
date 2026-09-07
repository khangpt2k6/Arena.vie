WILDCARD = '*'


class Recorder:
    """Appends every event it receives. The judge reads self.entries."""

    def __init__(self, name):
        self.name = name
        self.entries = []

    def handle(self, topic, payload):
        raise NotImplementedError


class Failing:
    """Raises on every event, after recording that it was reached."""

    def __init__(self, name):
        self.name = name
        self.entries = []

    def handle(self, topic, payload):
        raise NotImplementedError


class Unsubscriber:
    """Removes another subscription while the bus is still dispatching."""

    def __init__(self, name, bus, target):
        self.name = name
        self.entries = []
        raise NotImplementedError

    def handle(self, topic, payload):
        raise NotImplementedError


class Resubscriber:
    """Adds a subscription while the bus is still dispatching."""

    def __init__(self, name, bus, topic, handler):
        self.name = name
        self.entries = []
        raise NotImplementedError

    def handle(self, topic, payload):
        raise NotImplementedError


class EventBus:
    def __init__(self):
        raise NotImplementedError

    def subscribe(self, topic, handler, priority=0):
        raise NotImplementedError

    def unsubscribe(self, token):
        raise NotImplementedError

    def count(self, topic):
        raise NotImplementedError

    def topics(self):
        raise NotImplementedError

    def failures(self):
        raise NotImplementedError

    def publish(self, topic, payload):
        raise NotImplementedError
