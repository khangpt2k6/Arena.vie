history = None


def _show_bool(value):
    # A real bool, not something truthy. 1 and True must not read the same.
    if value is True:
        return 'true'
    if value is False:
        return 'false'
    return 'NOT-A-BOOL:' + repr(value)


for _raw in TEST_INPUT.strip().splitlines():
    _parts = _raw.split()
    if not _parts:
        continue
    _cmd = _parts[0]
    if _cmd == 'New':
        # New <homepage> [limit]: with no limit the history keeps every page.
        if len(_parts) > 2:
            history = BrowserHistory(_parts[1], int(_parts[2]))
        else:
            history = BrowserHistory(_parts[1])
    elif _cmd == 'Visit':
        history.visit(_parts[1])
    elif _cmd == 'Back':
        emit('back %s %s' % (_parts[1], history.back(int(_parts[1]))))
    elif _cmd == 'Forward':
        emit('forward %s %s' % (_parts[1], history.forward(int(_parts[1]))))
    elif _cmd == 'Current':
        emit('current %s' % history.current())
    elif _cmd == 'CanForward':
        emit('can_forward %s' % _show_bool(history.can_forward()))
    else:
        raise ValueError('Unknown command: ' + _cmd)
