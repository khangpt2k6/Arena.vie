_game = None

for _raw in TEST_INPUT.strip().splitlines():
    _parts = _raw.split()
    if not _parts:
        continue
    _cmd = _parts[0]
    if _cmd == 'New':
        # New <width> <height> <food>: food pieces split by ';', each row,col or
        # row,col,size, or '-' for no food at all.
        _food = []
        if _parts[3] != '-':
            _food = [[int(_n) for _n in _pair.split(',')] for _pair in _parts[3].split(';')]
        _game = SnakeGame(int(_parts[1]), int(_parts[2]), _food)
    elif _cmd == 'Move':
        emit('move %s %s' % (_parts[1], _game.move(_parts[1])))
    elif _cmd == 'Path':
        # Path <letters>: one move per letter, every result on one line.
        _results = [str(_game.move(_letter)) for _letter in _parts[1]]
        emit('path %s %s' % (_parts[1], ' '.join(_results)))
    elif _cmd == 'Score':
        emit('score %s' % _game.score())
    elif _cmd == 'Length':
        emit('length %s' % _game.length())
    else:
        raise ValueError('Unknown command: ' + _cmd)
