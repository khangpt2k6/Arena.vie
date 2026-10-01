class LanguageMatcher:
    """Picks which of the server's supported languages an Accept-Language header asks for."""

    def __init__(self, supported: list[str]) -> None:
        """supported holds language tags in the server's own order of preference."""
        raise NotImplementedError

    def parse(self, header: str) -> list[tuple[str, float]]:
        """The well-formed parts of the header, in header order, as (lowercase tag, q)."""
        raise NotImplementedError

    def match(self, header: str) -> list[str]:
        """The supported tags the header accepts, best first, spelled as in supported."""
        raise NotImplementedError
