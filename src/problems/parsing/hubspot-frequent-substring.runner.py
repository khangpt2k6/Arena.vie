# The text the functions are asked about, and the stream once an Add has
# started one. Before the first Add a query goes to the level 1 and 2
# functions; after it, to the stream, which then holds the whole text.
_text = ''
_stream = None


def _chunks(_count, _length, _seed, _alphabet):
    """A fixed pseudo random stream of chunks, the same on every run."""
    _state = _seed
    for _ in range(_count):
        _letters = []
        for _ in range(_length):
            _state = (_state * 1103515245 + 12345) % 2147483648
            _letters.append(_alphabet[(_state >> 16) % len(_alphabet)])
        yield ''.join(_letters)


def _most(_k):
    return _stream.leader(_k) if _stream is not None else most_frequent(_text, _k)


def _top(_k, _n):
    return _stream.ranking(_k, _n) if _stream is not None else top_frequent(_text, _k, _n)


for _raw in TEST_INPUT.strip().splitlines():
    _parts = _raw.split()
    if not _parts:
        continue
    _cmd = _parts[0]
    if _cmd == 'New':
        # New <text>. A bare New starts from the empty string.
        _text = _parts[1] if len(_parts) > 1 else ''
        _stream = None
    elif _cmd == 'Most':
        emit('most %s %s' % (_parts[1], _most(int(_parts[1])) or '-'))
    elif _cmd == 'Top':
        _found = _top(int(_parts[1]), int(_parts[2]))
        emit('top %s %s %s' % (_parts[1], _parts[2], ','.join(_found) or '-'))
    elif _cmd == 'Add':
        if _stream is None:
            _stream = SubstringStream(_text)
        emit('add %d' % _stream.add(_parts[1]))
    elif _cmd == 'Perf':
        # Perf <chunks> <chunk length> <seed> <alphabet> <k,k,...>: add every
        # chunk, and after each one ask the stream's leader for every k. Prints
        # the final answers and how many times each leader changed on the way.
        if _stream is None:
            _stream = SubstringStream(_text)
        _ks = [int(_k) for _k in _parts[5].split(',')]
        _last = {_k: None for _k in _ks}
        _changes = {_k: 0 for _k in _ks}
        _total = 0
        for _chunk in _chunks(int(_parts[1]), int(_parts[2]), int(_parts[3]), _parts[4]):
            _total = _stream.add(_chunk)
            for _k in _ks:
                _now = _stream.leader(_k)
                if _now != _last[_k]:
                    _changes[_k] += 1
                    _last[_k] = _now
        emit('perf length %d' % _total)
        for _k in _ks:
            emit('perf most %d %s changes %d' % (_k, _last[_k] or '-', _changes[_k]))
    else:
        raise ValueError('Unknown command: ' + _cmd)
