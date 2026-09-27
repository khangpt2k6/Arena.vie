import json
import re

FENCE = '```'
TRAILING_COMMA = re.compile(r',\s*([}\]])')


class ReplyParser:
    """Turns one model reply into a person record, or None.

    Pure: no model, no retries, no state. That is what lets it be tested one
    reply at a time, and it keeps Extractor down to a loop.
    """

    def parse(self, reply) -> dict | None:
        data = self._load(self._unfence(reply.strip()))
        if not isinstance(data, dict):
            return None
        name, email, age = data.get('name'), data.get('email'), data.get('age')
        if not isinstance(name, str) or not name:
            return None
        if not isinstance(email, str) or '@' not in email:
            return None
        # bool is a subclass of int, so True would otherwise pass as age 1.
        if not isinstance(age, int) or isinstance(age, bool) or not 0 <= age <= 150:
            return None
        return {'name': name, 'email': email, 'age': age}

    @staticmethod
    def _unfence(text):
        if not text.startswith(FENCE):
            return text
        lines = text.split('\n')[1:]
        if lines and lines[-1].strip() == FENCE:
            lines = lines[:-1]
        return '\n'.join(lines).strip()

    @staticmethod
    def _load(text):
        try:
            return json.loads(TRAILING_COMMA.sub(r'\1', text))
        except ValueError:
            return None


class Extractor:
    """Asks the model for a person record and retries bad replies."""

    def __init__(self, model, max_attempts=3):
        self._model = model
        self._max_attempts = max_attempts
        self._parser = ReplyParser()

    def extract(self, text) -> dict | None:
        prompt = (
            'Return a JSON object with keys name, email and age for the person '
            'described below.\n\n' + text
        )
        for _ in range(self._max_attempts):
            try:
                reply = self._model.complete(prompt)
            except Exception:
                continue
            # A refusal will not change on a retry, so it ends the call.
            if '{' not in reply:
                return None
            record = self._parser.parse(reply)
            if record is not None:
                return record
        return None
