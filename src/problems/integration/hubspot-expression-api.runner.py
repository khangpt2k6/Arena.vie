import json as _json


class HubSpotClient:
    """Written by the judge. Serves one dataset over a pretend HTTP GET.

    get returns the parsed JSON body, a fresh copy every time. Every request is
    counted, because the tests judge the count as well as the answers. A path
    that is not the dataset endpoint raises.
    """

    DATASET = '/candidateTest/v3/problem/dataset'

    def __init__(self, expressions, variables):
        self._wire = _json.dumps({'expressions': expressions, 'variables': variables})
        self.gets = 0

    def get(self, path):
        if path.split('?')[0] != self.DATASET:
            raise RuntimeError('no such endpoint: GET ' + path)
        self.gets += 1
        return _json.loads(self._wire)


def _show(value):
    try:
        return _json.dumps(value)
    except (TypeError, ValueError):
        return repr(value)


def _emit_values(part, values):
    if not isinstance(values, dict):
        emit('%s expected a dict, got %s' % (part, type(values).__name__))
        return
    for _eid in sorted(values, key=str):
        emit('%s %s %s' % (part, _eid, _show(values[_eid])))


_expressions = []
_variables = {}
_client = None
_api = None

for _raw in TEST_INPUT.strip().splitlines():
    _parts = _raw.split(None, 2)
    if not _parts:
        continue
    _cmd = _parts[0]
    if _cmd == 'Var':
        _variables[_parts[1]] = int(_parts[2])
    elif _cmd == 'Expr':
        _expressions.append({'id': _parts[1], 'root': _json.loads(_parts[2])})
    elif _cmd in ('Part1', 'Part2', 'Part3', 'Part4'):
        if _api is None:
            _client = HubSpotClient(_expressions, _variables)
            _api = ExpressionApi(_client)
        if _cmd == 'Part1':
            _emit_values('part1', _api.part1())
        elif _cmd == 'Part2':
            _emit_values('part2', _api.part2())
        elif _cmd == 'Part3':
            _emit_values('part3', _api.part3())
        else:
            emit('part4 ' + _show(_api.part4()))
        emit('gets %d' % _client.gets)
    else:
        raise ValueError('Unknown command: ' + _cmd)
