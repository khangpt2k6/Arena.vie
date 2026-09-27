import json as _json


class ModelTimeout(Exception):
    """Raised by the judge's model client when a scripted reply is a timeout."""


class ModelClient:
    """Written by the judge. Replies come from the test script, in order.

    The prompt is accepted and ignored. Asking for a reply the script does not
    have raises, because that is a call the statement said not to make.
    """

    def __init__(self):
        self._replies = []
        self._calls = 0

    def add(self, reply):
        self._replies.append(reply)

    def complete(self, prompt):
        if not self._replies:
            raise RuntimeError('no scripted reply left')
        self._calls += 1
        reply = self._replies.pop(0)
        if reply is ModelTimeout:
            raise ModelTimeout('model timed out')
        return reply

    @property
    def calls(self):
        return self._calls


def _show(value):
    return 'None' if value is None else _json.dumps(value, sort_keys=True)


_model = ModelClient()
_extractor = None
_parser = None

for _raw in TEST_INPUT.strip().splitlines():
    _parts = _raw.split(None, 1)
    if not _parts:
        continue
    _cmd = _parts[0]
    _rest = _parts[1] if len(_parts) > 1 else ''
    if _cmd == 'Reply':
        # A reply is written as a JSON string literal so it can hold newlines.
        _model.add(ModelTimeout if _rest == '!timeout' else _json.loads(_rest))
    elif _cmd == 'New':
        _extractor = Extractor(_model, int(_rest))
    elif _cmd == 'Extract':
        if _extractor is None:
            _extractor = Extractor(_model)
        emit('result ' + _show(_extractor.extract(_rest)))
        emit('calls %d' % _model.calls)
    elif _cmd == 'Parse':
        if _parser is None:
            _parser = ReplyParser()
        emit('parsed ' + _show(_parser.parse(_json.loads(_rest))))
    else:
        raise ValueError('Unknown command: ' + _cmd)
