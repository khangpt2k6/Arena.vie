class EmailNotification:
    def __init__(self, sender="no-reply"):
        raise NotImplementedError

    def send(self, recipient, message):
        raise NotImplementedError


class SmsNotification:
    def __init__(self, max_length=20):
        raise NotImplementedError

    def send(self, recipient, message):
        raise NotImplementedError


class PushNotification:
    def __init__(self, priority="normal"):
        raise NotImplementedError

    def send(self, recipient, message):
        raise NotImplementedError


class NotificationFactory:
    def __init__(self):
        raise NotImplementedError

    def register(self, kind, builder):
        """A builder takes one config dict and returns a notification object."""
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
    """A factory with email, sms and push registered, in that order."""
    raise NotImplementedError
