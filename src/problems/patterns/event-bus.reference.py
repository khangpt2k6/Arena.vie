WILDCARD = '*'


class Subscription:
    """One registration. The bus owns these; handlers never see them."""

    def __init__(self, token, topic, handler, priority, seq):
        self.token = token
        self.topic = topic
        self.handler = handler
        self.priority = priority
        self.seq = seq


class Recorder:
    """Appends every event it receives. The judge reads self.entries."""

    def __init__(self, name):
        self.name = name
        self.entries = []

    def handle(self, topic, payload):
        self.entries.append('%s:%s' % (topic, payload))


class Failing:
    """Raises on every event, to prove one bad handler does not stop the rest."""

    def __init__(self, name):
        self.name = name
        self.entries = []

    def handle(self, topic, payload):
        self.entries.append('raise')
        raise RuntimeError('handler %s failed' % self.name)


class Unsubscriber:
    """Removes another subscription while the bus is still dispatching."""

    def __init__(self, name, bus, target):
        self.name = name
        self.entries = []
        self._bus = bus
        self._target = target

    def handle(self, topic, payload):
        self.entries.append('%s:%s' % (topic, payload))
        self._bus.unsubscribe(self._target)


class Resubscriber:
    """Adds a subscription while the bus is still dispatching."""

    def __init__(self, name, bus, topic, handler):
        self.name = name
        self.entries = []
        self._bus = bus
        self._topic = topic
        self._handler = handler

    def handle(self, topic, payload):
        self.entries.append('%s:%s' % (topic, payload))
        self._bus.subscribe(self._topic, self._handler)


class EventBus:
    """Routes events to handlers by topic, in priority then registration order."""

    def __init__(self):
        self._subs = {}
        self._next = 0
        self._failures = 0

    def subscribe(self, topic, handler, priority=0):
        self._next += 1
        token = 's%d' % self._next
        self._subs[token] = Subscription(token, topic, handler, priority, self._next)
        return token

    def unsubscribe(self, token):
        if token not in self._subs:
            return False
        del self._subs[token]
        return True

    def count(self, topic):
        return sum(1 for sub in self._subs.values() if sub.topic == topic)

    def topics(self):
        return sorted({sub.topic for sub in self._subs.values()})

    def failures(self):
        return self._failures

    def publish(self, topic, payload):
        # The order is decided once, before any handler runs. That is what
        # keeps a handler that subscribes during dispatch out of this event,
        # and it is what makes the iteration safe against removals.
        order = sorted(
            [sub for sub in self._subs.values() if sub.topic in (topic, WILDCARD)],
            key=lambda sub: (-sub.priority, sub.seq),
        )

        ran = 0
        for sub in order:
            # An earlier handler may have unsubscribed this one. It was in the
            # snapshot, but it is no longer a subscriber, so it must not run.
            if sub.token not in self._subs:
                continue
            ran += 1
            try:
                sub.handler.handle(topic, payload)
            except Exception:
                # One failing handler is not allowed to cost the others their
                # event, so the failure is counted and dispatch continues.
                self._failures += 1
        return ran
