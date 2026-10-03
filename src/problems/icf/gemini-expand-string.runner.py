import hashlib as _hashlib


def _show(value):
    if value == '':
        return '(empty)'
    return str(value)


def _summary(value):
    # A long result is judged by its length, its ends and a digest, so the
    # suite does not have to carry a few hundred thousand characters.
    if not isinstance(value, str):
        return 'not a string: %s' % type(value).__name__
    digest = _hashlib.sha256(value.encode('utf-8')).hexdigest()[:12]
    return 'length %d head %s tail %s sha256 %s' % (
        len(value), _show(value[:12]), _show(value[-12:]), digest
    )


for _raw in TEST_INPUT.strip().splitlines():
    _parts = _raw.split()
    if not _parts:
        continue
    _cmd = _parts[0]
    # The argument is everything after the command. A bare command is the empty string.
    _arg = _parts[1] if len(_parts) > 1 else ''
    if _cmd == 'Expand':
        emit('expand %s' % _show(expand(_arg)))
    elif _cmd == 'Compress':
        emit('compress %s' % _show(compress(_arg)))
    elif _cmd == 'Decode':
        emit('decode %s' % _show(decode(_arg)))
    elif _cmd == 'Perf':
        # Perf <function> <piece> <times>: call the function once on piece * times.
        # Looked up by name when the line runs, so a level 1 solution with no
        # decode yet is never asked for one.
        _function = globals()[_parts[1]]
        _input = _parts[2] * int(_parts[3])
        emit('perf %s %s' % (_parts[1], _summary(_function(_input))))
    else:
        raise ValueError('Unknown command: ' + _cmd)
