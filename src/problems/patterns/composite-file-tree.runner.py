class ArchiveNode:
    """A node written by the judge.

    It inherits from nothing you wrote. It is a leaf that reports two files
    inside itself, so a directory holding one has to trust the interface.
    """

    def __init__(self, name, size):
        self.name = name
        self._size = int(size)

    def size(self):
        return self._size

    def count(self):
        return 2

    def listing(self, prefix):
        half = self._size // 2
        return [
            (prefix + self.name + '!/one', half),
            (prefix + self.name + '!/two', self._size - half),
        ]

    def render(self, depth):
        return ['  ' * depth + '%s [%d]' % (self.name, self._size)]


_nodes = {}

for _raw in TEST_INPUT.strip().splitlines():
    _parts = _raw.split()
    if not _parts:
        continue
    _cmd = _parts[0]
    if _cmd == 'File':
        _nodes[_parts[1]] = FileNode(_parts[2], int(_parts[3]))
    elif _cmd == 'Dir':
        _nodes[_parts[1]] = Directory(_parts[2])
    elif _cmd == 'Archive':
        _nodes[_parts[1]] = ArchiveNode(_parts[2], int(_parts[3]))
    elif _cmd == 'Add':
        _nodes[_parts[1]].add(_nodes[_parts[2]])
    elif _cmd == 'TryAdd':
        try:
            _nodes[_parts[1]].add(_nodes[_parts[2]])
            emit('tryadd ok')
        except ValueError as _exc:
            emit('tryadd error %s' % _exc)
    elif _cmd == 'Remove':
        emit('remove %s %s' % (
            _parts[2], 'true' if _nodes[_parts[1]].remove(_parts[2]) else 'false'
        ))
    elif _cmd == 'Size':
        emit('size %s %d' % (_parts[1], _nodes[_parts[1]].size()))
    elif _cmd == 'Count':
        emit('count %s %d' % (_parts[1], _nodes[_parts[1]].count()))
    elif _cmd == 'Find':
        _found = _nodes[_parts[1]].find(_parts[2])
        if _found is None:
            emit('find %s none' % _parts[2])
        else:
            emit('find %s %s %d' % (_parts[2], _found.name, _found.size()))
    elif _cmd == 'Largest':
        _rows = _nodes[_parts[1]].largest(int(_parts[2]))
        emit('largest %s' % (' '.join(_rows) or '-'))
    elif _cmd == 'Render':
        emit('render %s' % _parts[1])
        for _line in _nodes[_parts[1]].render(0):
            emit('  ' + _line)
    else:
        raise ValueError('Unknown command: ' + _cmd)
