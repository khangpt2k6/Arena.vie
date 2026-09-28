class BrowserHistory:
    """The back and forward history of one browser tab.

    visit runs in amortized O(1) time. back and forward run in O(1) time,
    however large steps is. current and can_forward run in O(1) time.
    """

    def __init__(self, homepage: str) -> None:
        raise NotImplementedError

    def visit(self, url: str) -> None:
        """Drop every forward entry, then make url the current page."""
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
