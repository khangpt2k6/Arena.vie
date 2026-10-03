import json as _json
import re as _re
from datetime import date as _date, timedelta as _timedelta

_DAY = 86400000
_EPOCH = _date(1970, 1, 1)


class HubSpotClient:
    """Written by the judge. Serves one dataset and grades one answer, the way the
    candidateTest endpoints did, with no network in between.

    get returns the parsed JSON body, a fresh copy every time. Every request is
    counted, because the tests judge the count as well as the answer. A path
    that is not one of the two endpoints raises.
    """

    DATASET = '/candidateTest/v3/problem/dataset'
    RESULT = '/candidateTest/v3/problem/result'

    def __init__(self, records):
        self._records = records
        self._wire = _json.dumps({'callRecords': records})
        self.gets = 0
        self.posts = 0
        self.posted = None
        self.status = None
        self.lines = []

    def get(self, path):
        if path.split('?')[0] != self.DATASET:
            raise RuntimeError('no such endpoint: GET ' + path)
        self.gets += 1
        return _json.loads(self._wire)

    def post(self, path, body):
        if path.split('?')[0] != self.RESULT:
            raise RuntimeError('no such endpoint: POST ' + path)
        self.posts += 1
        # Through the wire and back, so a set or a custom object fails here the
        # way it would fail to serialise for a real request.
        self.posted = _json.loads(_json.dumps(body))
        correct, self.lines = _grade(self._records, self.posted)
        self.status = 200 if correct else 400
        return (self.status, 'Correct' if correct else 'Incorrect answer')


def _truth(records):
    """(customerId, date) -> the true peak, by a sweep over clipped pieces."""
    pieces = {}
    for _c in records:
        _s, _e = _c['startTimestamp'], _c['endTimestamp']
        for _d in range(_s // _DAY, (_e - 1) // _DAY + 1):
            _key = (_c['customerId'], (_EPOCH + _timedelta(days=_d)).isoformat())
            pieces.setdefault(_key, []).append((max(_s, _d * _DAY), min(_e, (_d + 1) * _DAY)))
    best = {}
    for _key, _list in pieces.items():
        _events = sorted([(_s, 1) for _s, _ in _list] + [(_e, 0) for _, _e in _list])
        _live = _top = 0
        for _, _is_start in _events:
            _live += 1 if _is_start else -1
            _top = max(_top, _live)
        best[_key] = _top
    return best


def _is_int(value):
    return isinstance(value, int) and not isinstance(value, bool)


def _shape(index, entry):
    if not isinstance(entry, dict):
        return 'results[%d] is not an object' % index
    for _k in ('customerId', 'maxConcurrentCalls', 'timestamp'):
        if not _is_int(entry.get(_k)):
            return 'results[%d].%s must be an integer, got %r' % (index, _k, entry.get(_k))
    _d = entry.get('date')
    if not isinstance(_d, str) or not _re.fullmatch(r'\d{4}-\d{2}-\d{2}', _d):
        return 'results[%d].date must be a YYYY-MM-DD string, got %r' % (index, _d)
    try:
        _date.fromisoformat(_d)
    except ValueError:
        return 'results[%d].date %r is not a real date' % (index, _d)
    _ids = entry.get('callIds')
    if not isinstance(_ids, list) or not all(isinstance(_x, str) for _x in _ids):
        return 'results[%d].callIds must be an array of strings' % index
    return None


def _peak_problem(entry, calls):
    """Why this entry's timestamp and callIds do not hold up, or None."""
    _lo = (_date.fromisoformat(entry['date']) - _EPOCH).days * _DAY
    _t = entry['timestamp']
    if not _lo <= _t < _lo + _DAY:
        return 'timestamp %d is not inside that UTC date' % _t
    _ids = entry['callIds']
    if len(set(_ids)) != len(_ids):
        return 'callIds has duplicates'
    if len(_ids) != entry['maxConcurrentCalls']:
        return '%d callIds for maxConcurrentCalls %d' % (len(_ids), entry['maxConcurrentCalls'])
    for _cid in _ids:
        if _cid not in calls:
            return 'unknown callId %s' % _cid
        _cust, _s, _e = calls[_cid]
        if _cust != entry['customerId']:
            return 'call %s belongs to customer %d' % (_cid, _cust)
        if not _s <= _t < _e:
            return 'call %s is not live at %d' % (_cid, _t)
    return None


def _grade(records, posted):
    """(correct, lines). One line per (customer, date) the answer or the truth names."""
    if not isinstance(posted, dict) or not isinstance(posted.get('results'), list):
        return False, ['bad body: expected an object with a "results" array']
    calls = {_c['callId']: (_c['customerId'], _c['startTimestamp'], _c['endTimestamp']) for _c in records}
    truth = _truth(records)
    lines, seen, dupes = [], {}, []
    for _i, _entry in enumerate(posted['results']):
        _bad = _shape(_i, _entry)
        if _bad:
            lines.append('bad ' + _bad)
            continue
        _key = (_entry['customerId'], _entry['date'])
        if _key in seen:
            dupes.append(_key)
        else:
            seen[_key] = _entry
    correct = not lines and not dupes
    for _key in sorted(set(truth) | set(seen)):
        _where = 'customer %d %s' % _key
        if _key not in seen:
            lines.append(_where + ' missing')
            correct = False
            continue
        if _key not in truth:
            lines.append(_where + ' extra, no calls that day')
            correct = False
            continue
        _entry = seen[_key]
        _why = _peak_problem(_entry, calls)
        lines.append('%s max %d peak %s' % (_where, _entry['maxConcurrentCalls'], 'bad: ' + _why if _why else 'ok'))
        if _why or _entry['maxConcurrentCalls'] != truth[_key]:
            correct = False
    for _key in dupes:
        lines.append('customer %d %s duplicate' % _key)
    return correct, lines


def _perf_records(seed, count, customers, days):
    """A large dataset from a fixed seed, built with a small LCG so the bytes do
    not depend on the Python version's random module."""
    _state = [seed]

    def _next(bound):
        _state[0] = (_state[0] * 6364136223846793005 + 1442695040888963407) % (1 << 64)
        return (_state[0] >> 33) % bound

    _base = 19800 * _DAY
    _last_end = {}
    _out = []
    for _n in range(count):
        _cust = 100 + _next(customers)
        _roll = _next(100)
        if _roll < 20 and _cust in _last_end:
            _start = _last_end[_cust]
        elif _roll < 26:
            _start = _base + _next(days) * _DAY
        else:
            _start = _base + _next(days * _DAY)
        _kind = _next(100)
        if _kind < 2:
            _length = _DAY + _next(_DAY)
        elif _kind < 15:
            _length = 1000 * (1 + _next(5))
        else:
            _length = 60000 * (1 + _next(90)) + _next(60000)
        _last_end[_cust] = _start + _length
        _out.append({'customerId': _cust, 'callId': 'p%d' % _n,
                     'startTimestamp': _start, 'endTimestamp': _start + _length})
    return _out


_records = []

for _raw in TEST_INPUT.strip().splitlines():
    _parts = _raw.split()
    if not _parts:
        continue
    _cmd = _parts[0]
    if _cmd == 'Call':
        _records.append({'customerId': int(_parts[1]), 'callId': _parts[2],
                         'startTimestamp': int(_parts[3]), 'endTimestamp': int(_parts[4])})
    elif _cmd == 'Perf':
        _records.extend(_perf_records(*[int(_p) for _p in _parts[1:5]]))
    elif _cmd == 'Run':
        _client = HubSpotClient(_records)
        ConcurrencyReport(_client).submit()
        emit('gets %d' % _client.gets)
        emit('posts %d' % _client.posts)
        if _client.posted is None:
            emit('no result posted')
            continue
        emit('status %d' % _client.status)
        _results = _client.posted.get('results') if isinstance(_client.posted, dict) else None
        emit('entries %d' % (len(_results) if isinstance(_results, list) else 0))
        for _line in _client.lines:
            emit(_line)
    else:
        raise ValueError('Unknown command: ' + _cmd)
