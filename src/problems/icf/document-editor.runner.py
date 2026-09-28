def _flag(value):
    if value is True:
        return 'true'
    if value is False:
        return 'false'
    return str(value)


_editor = None

# The text after the command word is taken whole, so it can hold spaces.
for _raw in TEST_INPUT.strip('\n').splitlines():
    if not _raw.strip():
        continue
    _cmd, _, _rest = _raw.partition(' ')
    if _cmd == 'New':
        _editor = TextEditor()
    elif _cmd == 'Append':
        emit('append [%s]' % _editor.append(_rest))
    elif _cmd == 'Move':
        emit('move [%s]' % _editor.move(int(_rest)))
    elif _cmd == 'Delete':
        emit('delete [%s]' % _editor.delete(int(_rest)))
    elif _cmd == 'Select':
        _start, _end = _rest.split()
        emit('select [%s]' % _editor.select(int(_start), int(_end)))
    elif _cmd == 'Copy':
        emit('copy [%s]' % _editor.copy())
    elif _cmd == 'Cut':
        emit('cut [%s]' % _editor.cut())
    elif _cmd == 'Paste':
        emit('paste [%s]' % _editor.paste())
    elif _cmd == 'Undo':
        emit('undo [%s]' % _editor.undo())
    elif _cmd == 'Redo':
        emit('redo [%s]' % _editor.redo())
    elif _cmd == 'Create':
        emit('create %s %s' % (_rest, _flag(_editor.create(_rest))))
    elif _cmd == 'Switch':
        emit('switch %s %s' % (_rest, _flag(_editor.switch(_rest))))
    else:
        raise ValueError('Unknown command: ' + _cmd)
