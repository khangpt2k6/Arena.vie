class BrowserHistory:
    """The back and forward history of one browser tab.

    back and forward run in O(1) time, however large steps is.
    """

    def __init__(self, homepage: str) -> None:
        raise NotImplementedError

    def visit(self, url: str) -> None:
        """Drop every forward page, then make url the current page."""
        raise NotImplementedError

    def back(self, steps: int) -> str:
        """Move back at most steps pages and return the current url."""
        raise NotImplementedError

    def forward(self, steps: int) -> str:
        """Move forward at most steps pages and return the current url."""
        raise NotImplementedError

    def current(self) -> str:
        raise NotImplementedError

    def can_forward(self) -> bool:
        raise NotImplementedError
