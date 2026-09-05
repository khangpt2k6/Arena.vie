SUPPORTED_METHODS = ('GET', 'POST', 'PUT', 'PATCH', 'DELETE')


class Request:
    """The finished product. Nothing on it may change after build() returns."""

    @property
    def method(self) -> str:
        raise NotImplementedError

    @property
    def url(self) -> str:
        raise NotImplementedError

    @property
    def headers(self) -> dict:
        raise NotImplementedError

    @property
    def body(self):
        raise NotImplementedError

    def render(self) -> str:
        raise NotImplementedError


class RequestBuilder:
    def __init__(self, base_url: str) -> None:
        raise NotImplementedError

    def method(self, verb: str) -> 'RequestBuilder':
        raise NotImplementedError

    def path(self, segment: str) -> 'RequestBuilder':
        raise NotImplementedError

    def query(self, key: str, value: str) -> 'RequestBuilder':
        raise NotImplementedError

    def header(self, name: str, value: str) -> 'RequestBuilder':
        raise NotImplementedError

    def body(self, text: str) -> 'RequestBuilder':
        raise NotImplementedError

    def build(self) -> Request:
        raise NotImplementedError
