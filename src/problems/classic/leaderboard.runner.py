board = None

for _raw in TEST_INPUT.strip().splitlines():
    _parts = _raw.split()
    if not _parts:
        continue
    _cmd = _parts[0]
    if _cmd == 'New':
        board = Leaderboard()
    elif _cmd == 'Add':
        emit('add %s %s' % (_parts[1], board.add_score(_parts[1], int(_parts[2]))))
    elif _cmd == 'Top':
        emit('top %s %s' % (_parts[1], board.top(int(_parts[1]))))
    elif _cmd == 'Reset':
        board.reset(_parts[1])
    elif _cmd == 'Rank':
        _rank = board.rank(_parts[1])
        emit('rank %s %s' % (_parts[1], 'none' if _rank is None else _rank))
    else:
        raise ValueError('Unknown command: ' + _cmd)
