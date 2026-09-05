class Notification:
    """The send contract every channel has to follow."""

    def send(self, recipient, message):
        raise NotImplementedError


class EmailNotification(Notification):
    def __init__(self, sender="no-reply"):
        self.sender = sender

    def send(self, recipient, message):
        raise NotImplementedError


class SmsNotification(Notification):
    def __init__(self, max_length=20):
        self.max_length = int(max_length)

    def send(self, recipient, message):
        raise NotImplementedError


class PushNotification(Notification):
    def __init__(self, priority="normal"):
        self.priority = priority

    def send(self, recipient, message):
        raise NotImplementedError


class NotificationFactory:
    def __init__(self):
        self._builders = {}

    def register(self, kind, builder):
        raise NotImplementedError

    def unregister(self, kind):
        raise NotImplementedError

    def kinds(self):
        raise NotImplementedError

    def create(self, kind, config=None):
        raise NotImplementedError

    def send(self, kind, recipient, message, config=None):
        raise NotImplementedError


def default_factory():
    """Return a factory with email, sms and push already registered."""
    raise NotImplementedError
