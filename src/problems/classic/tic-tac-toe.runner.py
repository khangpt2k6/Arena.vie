game = None
_size = 0

for _raw in TEST_INPUT.strip().splitlines():
    _parts = _raw.split()
    if not _parts:
        continue
    _cmd = _parts[0]

    if _cmd == 'New':
        _size = int(_parts[1])
        game = TicTacToe(_size)
    elif _cmd == 'Play':
        emit('play %s' % game.play(int(_parts[1]), int(_parts[2])))
    elif _cmd == 'TryPlay':
        try:
            game.play(int(_parts[1]), int(_parts[2]))
            emit('tryplay ok')
        except ValueError as _exc:
            emit('tryplay error %s' % _exc)
    elif _cmd == 'Turn':
        emit('turn %s' % game.turn())
    elif _cmd == 'Winner':
        emit('winner %s' % game.winner())
    elif _cmd == 'Over':
        emit('over %s' % ('true' if game.over() else 'false'))
    elif _cmd == 'Cell':
        _row, _col = int(_parts[1]), int(_parts[2])
        emit('cell %d %d %s' % (_row, _col, game.cell(_row, _col)))
    elif _cmd == 'TryCell':
        try:
            game.cell(int(_parts[1]), int(_parts[2]))
            emit('trycell ok')
        except ValueError as _exc:
            emit('trycell error %s' % _exc)
    elif _cmd == 'Rows':
        _rows = game.rows()
        emit('rows %d' % len(_rows))
        for _row in _rows:
            emit('  ' + _row)
    elif _cmd == 'Undo':
        _cell = game.undo()
        emit('undo %d %d' % (_cell[0], _cell[1]))
    elif _cmd == 'TryUndo':
        try:
            game.undo()
            emit('tryundo ok')
        except ValueError as _exc:
            emit('tryundo error %s' % _exc)
    elif _cmd == 'Fill':
        # Fill <m>: X takes rows 0 to m-1 and O takes rows m to 2m-1, both
        # sweeping left to right and both stopping one cell short of the right
        # edge. Every row keeps its last cell free, every column mixes the two
        # marks, and both diagonals do too, so nothing completes however long
        # this runs.
        #
        # The rows are swept rather than scattered on purpose: it leaves each
        # mark sitting behind an ever longer run of itself, which is the case
        # a solution that rescans the line has to walk end to end.
        _m = int(_parts[1])
        _width = _size - 1
        for _i in range(_m * _width):
            _r, _c = divmod(_i, _width)
            game.play(_r, _c)
            game.play(_r + _m, _c)
        emit('fill winner=%s over=%s turn=%s' % (
            game.winner(), 'true' if game.over() else 'false', game.turn()))
    else:
        raise ValueError('Unknown command: ' + _cmd)
