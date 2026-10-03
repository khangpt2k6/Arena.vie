class MessageLog:
    """Written by the judge: the client your code talks to.

    It answers one question, whether user a ever messaged user b, and counts
    every time it is asked. Asking about a user that does not exist, or about a
    user and themselves, is a call the problem told you not to make, so it
    raises instead of answering.

    The answers come from the test input. Explicit Msg and Cut lines win over
    the Spam rule, which wins over the background (Noise or Ladder).
    """

    def __init__(self, users, edges, spammer, noise):
        self._users = users
        self._edges = edges
        self._spammer = spammer
        self._noise = noise
        self._calls = 0

    def has_messaged(self, a, b):
        if not (isinstance(a, int) and isinstance(b, int)):
            raise TypeError('users are ints')
        if not (0 <= a < self._users and 0 <= b < self._users):
            raise ValueError('no such user: %r' % ((a, b),))
        if a == b:
            raise ValueError('a user cannot message themselves: %d' % a)
        self._calls += 1
        if (a, b) in self._edges:
            return self._edges[(a, b)]
        if self._spammer is not None and self._spammer in (a, b):
            return a == self._spammer
        return self._background(a, b)

    def _background(self, a, b):
        if self._noise is None:
            return False
        if self._noise == 'ladder':
            return a > b
        _seed, _percent = self._noise
        _mixed = (a * 73856093) ^ (b * 19349663) ^ (_seed * 83492791)
        _mixed = (_mixed * 2654435761) % 4294967296
        return (_mixed >> 8) % 100 < _percent

    @property
    def calls(self):
        return self._calls


_users = 0
_edges = {}
_spammer = None
_noise = None

for _raw in TEST_INPUT.strip().splitlines():
    _parts = _raw.split()
    if not _parts:
        continue
    _cmd = _parts[0]
    if _cmd == 'Users':
        # Users <n>: start a fresh log with n users, numbered 0 to n - 1.
        _users = int(_parts[1])
        _edges = {}
        _spammer = None
        _noise = None
    elif _cmd == 'Msg':
        # Msg <a> <b>: a messaged b.
        _edges[(int(_parts[1]), int(_parts[2]))] = True
    elif _cmd == 'Cut':
        # Cut <a> <b>: a never messaged b, whatever the other rules say.
        _edges[(int(_parts[1]), int(_parts[2]))] = False
    elif _cmd == 'Spam':
        # Spam <s>: s messaged everyone else and nobody messaged s.
        _spammer = int(_parts[1])
    elif _cmd == 'Noise':
        # Noise <seed> <percent>: every other ordered pair messaged with
        # roughly that chance, decided by a fixed hash, so no case is random.
        _noise = (int(_parts[1]), int(_parts[2]))
    elif _cmd == 'Ladder':
        # Ladder: every user messaged every user with a smaller number. Many
        # users then look almost like the spammer, which is what makes a
        # check-everyone search expensive.
        _noise = 'ladder'
    elif _cmd == 'Find':
        _log = MessageLog(_users, dict(_edges), _spammer, _noise)
        _found = SpamFinder(_log, _users).find_spammer()
        _limit = 3 * max(_users - 1, 0)
        emit('spammer %s' % _found)
        if _log.calls <= _limit:
            emit('calls within %d' % _limit)
        else:
            emit('calls over: %d made, limit %d' % (_log.calls, _limit))
    else:
        raise ValueError('Unknown command: ' + _cmd)
