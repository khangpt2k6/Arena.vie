from dataclasses import dataclass


@dataclass(frozen=True)
class RetryPolicy:
    """How hard the client tries before it gives up on one request.

    A "failed send" is a send that came back 429 or 5xx, or got no answer at
    all. `max_attempts` is how many of those one request may have: with the
    default of 5, the 5th failed send is the last one.
    """

    max_attempts: int = 5
    base_delay: int = 1
    max_delay: int = 8

    def backoff(self, failures):
        """Seconds to wait after the `failures`-th failed send (1 based).

        Doubles every time and never goes above max_delay: 1, 2, 4, 8, 8, ...
        """
        return min(self.max_delay, self.base_delay * 2 ** (failures - 1))
