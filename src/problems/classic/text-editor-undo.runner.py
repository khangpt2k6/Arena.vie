editor = None


def _view():
    _text = editor.text()
    _cursor = editor.cursor()
    return _text[:_cursor] + '|' + _text[_cursor:]


for _raw in TEST_INPUT.strip('\n').splitlines():
    if not _raw.strip():
        continue
    _cmd, _, _rest = _raw.partition(' ')
    if _cmd == 'New':
        editor = TextEditor()
    elif _cmd == 'Type':
        editor.type(_rest)
        print('> ' + _view())
    elif _cmd == 'Delete':
        editor.delete(int(_rest))
        print('> ' + _view())
    elif _cmd == 'Move':
        editor.move(int(_rest))
        print('> ' + _view())
    elif _cmd == 'Undo':
        editor.undo()
        print('undo ' + _view())
    elif _cmd == 'Redo':
        editor.redo()
        print('redo ' + _view())
    elif _cmd == 'Text':
        print('text [%s]' % editor.text())
    elif _cmd == 'Cursor':
        print('cursor %d' % editor.cursor())
    else:
        raise ValueError('Lenh khong hop le: ' + _cmd)
