class Notification:
    """Hop dong gui tin. Moi kenh gui la mot lop rieng."""

    def send(self, recipient, message):
        raise NotImplementedError


class EmailNotification(Notification):
    def __init__(self, sender="no-reply"):
        self.sender = sender

    def send(self, recipient, message):
        return "email %s -> %s: %s" % (self.sender, recipient, message)


class SmsNotification(Notification):
    def __init__(self, max_length=20):
        self.max_length = int(max_length)

    def send(self, recipient, message):
        body = message
        if len(body) > self.max_length:
            body = body[: self.max_length - 3] + "..."
        return "sms -> %s: %s" % (recipient, body)


class PushNotification(Notification):
    def __init__(self, priority="normal"):
        self.priority = priority

    def send(self, recipient, message):
        return "push[%s] -> %s: %s" % (self.priority, recipient, message)


class NotificationFactory:
    """So dang ky kenh gui. Khong biet ten lop nao, chi biet cac ham dung."""

    def __init__(self):
        self._builders = {}

    def register(self, kind, builder):
        self._builders[kind] = builder

    def unregister(self, kind):
        self._builders.pop(kind, None)

    def kinds(self):
        return list(self._builders)

    def create(self, kind, config=None):
        if kind not in self._builders:
            raise KeyError(kind)
        return self._builders[kind](dict(config or {}))

    def send(self, kind, recipient, message, config=None):
        return self.create(kind, config).send(recipient, message)


def default_factory():
    factory = NotificationFactory()
    factory.register("email", lambda cfg: EmailNotification(cfg.get("sender", "no-reply")))
    factory.register("sms", lambda cfg: SmsNotification(int(cfg.get("max_length", 20))))
    factory.register("push", lambda cfg: PushNotification(cfg.get("priority", "normal")))
    return factory
