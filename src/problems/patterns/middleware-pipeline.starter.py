class Terminal:
    """The innermost handler. Nothing sits behind it, so it takes no next."""

    name = 'terminal'

    def __init__(self, prefix):
        raise NotImplementedError

    def handle(self, request):
        raise NotImplementedError


class TagMiddleware:
    def __init__(self, tag):
        raise NotImplementedError

    def handle(self, request, nxt):
        raise NotImplementedError


class AuthMiddleware:
    name = 'auth'

    def __init__(self, token):
        raise NotImplementedError

    def handle(self, request, nxt):
        raise NotImplementedError


class RewriteMiddleware:
    name = 'rewrite'

    def __init__(self, find, replace):
        raise NotImplementedError

    def handle(self, request, nxt):
        raise NotImplementedError


class CacheMiddleware:
    name = 'cache'

    def __init__(self):
        """The judge reads self.hits and self.misses directly."""
        raise NotImplementedError

    def handle(self, request, nxt):
        raise NotImplementedError


class Pipeline:
    def __init__(self, terminal):
        raise NotImplementedError

    def use(self, middleware):
        raise NotImplementedError

    def names(self):
        raise NotImplementedError

    def handle(self, request):
        raise NotImplementedError
