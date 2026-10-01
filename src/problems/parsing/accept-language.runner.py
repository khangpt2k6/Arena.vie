matcher = None

for _raw in TEST_INPUT.strip().splitlines():
    _parts = _raw.split()
    if not _parts:
        continue
    _cmd = _parts[0]
    # Everything after the command word is the header, spacing and all.
    _header = _raw.lstrip()[len(_cmd) + 1:]
    if _cmd == 'New':
        # New en-US fr-FR: the supported tags, in the server's order.
        matcher = LanguageMatcher(_parts[1:])
    elif _cmd == 'Parse':
        _ranges = matcher.parse(_header)
        emit('parse %s' % (' '.join('%s:%g' % (_tag, _q) for _tag, _q in _ranges) or '-'))
    elif _cmd == 'Match':
        emit('match %s' % (' '.join(matcher.match(_header)) or '-'))
    else:
        raise ValueError('Unknown command: ' + _cmd)
