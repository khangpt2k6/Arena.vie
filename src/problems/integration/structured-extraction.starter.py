class ReplyParser:
    """Turns one model reply into a person record, or None."""

    def parse(self, reply) -> dict | None:
        raise NotImplementedError


class Extractor:
    """Asks the model for a person record and retries bad replies."""

    def __init__(self, model, max_attempts=3):
        raise NotImplementedError

    def extract(self, text) -> dict | None:
        raise NotImplementedError
