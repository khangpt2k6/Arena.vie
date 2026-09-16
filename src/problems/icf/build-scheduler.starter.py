class BuildScheduler:
    """A build queue: it picks what runs next, and it moves the clock as it goes.

    The clock is handed in. Ask it for the time, tell it to move, and never
    reach for a wall clock of your own.

    Nothing below this line is given to you. Which classes sit behind these
    methods, and what each one owns, is the question.
    """

    def __init__(self, clock) -> None:
        raise NotImplementedError

    # ---- level 1 ----------------------------------------------------------
    def submit(self, name: str, duration: int, priority: int) -> int:
        raise NotImplementedError

    def step(self) -> str:
        raise NotImplementedError

    def status(self, name: str) -> str:
        raise NotImplementedError

    def report(self) -> list:
        raise NotImplementedError

    # ---- level 2 ----------------------------------------------------------
    def require(self, name: str, prerequisite: str) -> int:
        raise NotImplementedError

    def ready(self) -> list:
        raise NotImplementedError

    # ---- level 3 ----------------------------------------------------------
    def flaky(self, name: str, failures: int) -> int:
        raise NotImplementedError

    def attempts(self, name: str) -> int:
        raise NotImplementedError

    # ---- level 4 ----------------------------------------------------------
    def policy(self, name: str, rule) -> int:
        raise NotImplementedError

    def plan(self, name: str) -> list:
        raise NotImplementedError
