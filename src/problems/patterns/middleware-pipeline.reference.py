class Terminal:
    """The innermost handler. Nothing sits behind it, so it takes no next."""

    name = 'terminal'

    def __init__(self, prefix):
        self._prefix = prefix

    def handle(self, request):
        return '%s:%s' % (self._prefix, request)


class TagMiddleware:
    """Wraps the response, so it runs on the way in and on the way out."""

    def __init__(self, tag):
        self.name = tag

    def handle(self, request, nxt):
        return '<%s>%s</%s>' % (self.name, nxt(request), self.name)


class AuthMiddleware:
    """Refuses without ever calling the rest of the pipeline."""

    name = 'auth'

    def __init__(self, token):
        self._token = token

    def handle(self, request, nxt):
        if self._token not in request:
            return '401'
        return nxt(request)


class RewriteMiddleware:
    """Changes the request on the way in, and leaves the response alone."""

    name = 'rewrite'

    def __init__(self, find, replace):
        self._find = find
        self._replace = replace

    def handle(self, request, nxt):
        return nxt(request.replace(self._find, self._replace))


class CacheMiddleware:
    """Answers a repeat without calling the rest of the pipeline again."""

    name = 'cache'

    def __init__(self):
        self._store = {}
        self.hits = 0
        self.misses = 0

    def handle(self, request, nxt):
        if request in self._store:
            self.hits += 1
            return self._store[request]
        self.misses += 1
        response = nxt(request)
        self._store[request] = response
        return response


class Pipeline:
    """Folds the middleware around a terminal handler, outermost first."""

    def __init__(self, terminal):
        self._terminal = terminal
        self._middleware = []

    def use(self, middleware):
        self._middleware.append(middleware)
        return self

    def names(self):
        return ' '.join(m.name for m in self._middleware) or '-'

    @staticmethod
    def _link(middleware, nxt):
        """A named function, so each layer captures its own next.

        Building these in a loop with a lambda that reads the loop variable
        would give every layer the last value instead of its own.
        """
        return lambda request: middleware.handle(request, nxt)

    def handle(self, request):
        call = self._terminal.handle
        for middleware in reversed(self._middleware):
            call = self._link(middleware, call)
        return call(request)
