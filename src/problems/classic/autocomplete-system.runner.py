auto = None

# Phrases hold spaces, so every phrase or prefix is quoted: Add 'i love you' 5
for _raw in TEST_INPUT.strip().splitlines():
    if not _raw.strip():
        continue
    _pieces = _raw.split("'")
    _cmd = _pieces[0].strip()
    _text = _pieces[1] if len(_pieces) > 1 else ''
    _tail = _pieces[2].strip() if len(_pieces) > 2 else ''
    if _cmd == 'New':
        auto = Autocomplete()
    elif _cmd == 'Add':
        _count = auto.add(_text, int(_tail)) if _tail else auto.add(_text)
        emit("add '%s' %s" % (_text, _count))
    elif _cmd == 'Suggest':
        emit("suggest '%s' %s" % (_text, auto.suggest(_text)))
    elif _cmd == 'Remove':
        emit("remove '%s' %s" % (_text, auto.remove(_text)))
    else:
        raise ValueError('Unknown command: ' + _cmd)
