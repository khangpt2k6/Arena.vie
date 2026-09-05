SUPPORTED_METHODS = ('GET', 'POST', 'PUT', 'PATCH', 'DELETE')
BODYLESS_METHODS = ('GET', 'DELETE')


def canonical(name: str) -> str:
    return '-'.join(part.capitalize() for part in name.split('-'))


class Request:
    """Holds only copies, and hands out only copies."""

    def __init__(self, method, url, headers, body):
        self._method = method
        self._url = url
        self._headers = dict(headers)
        self._body = body

    @property
    def method(self) -> str:
        return self._method

    @property
    def url(self) -> str:
        return self._url

    @property
    def headers(self) -> dict:
        # A copy, so a caller poking at the result cannot reach back in here.
        return dict(self._headers)

    @property
    def body(self):
        return self._body

    def render(self) -> str:
        lines = ['%s %s' % (self._method, self._url)]
        for name in sorted(self._headers):
            lines.append('%s: %s' % (name, self._headers[name]))
        if self._body is not None:
            lines.append('')
            lines.append(self._body)
        return '\n'.join(lines)


class RequestBuilder:
    def __init__(self, base_url: str) -> None:
        self._base = base_url.rstrip('/')
        self._method = 'GET'
        self._segments = []
        self._query = []
        self._headers = {}
        self._body = None

    def method(self, verb: str) -> 'RequestBuilder':
        self._method = verb.upper()
        return self

    def path(self, segment: str) -> 'RequestBuilder':
        cleaned = segment.strip('/')
        if cleaned:
            self._segments.append(cleaned)
        return self

    def query(self, key: str, value: str) -> 'RequestBuilder':
        self._query.append((key, value))
        return self

    def header(self, name: str, value: str) -> 'RequestBuilder':
        self._headers[canonical(name)] = value
        return self

    def body(self, text: str) -> 'RequestBuilder':
        self._body = text
        return self

    def _url(self) -> str:
        url = self._base
        if self._segments:
            url += '/' + '/'.join(self._segments)
        if self._query:
            url += '?' + '&'.join('%s=%s' % pair for pair in self._query)
        return url

    def build(self) -> Request:
        if self._method not in SUPPORTED_METHODS:
            raise ValueError('unsupported method: ' + self._method)
        if self._body is not None and self._method in BODYLESS_METHODS:
            raise ValueError('body not allowed on ' + self._method)
        # Snapshot everything, so later calls on this builder cannot touch it.
        return Request(self._method, self._url(), self._headers, self._body)
