class TsvExporter(Exporter):
    """An exporter written by the judge.

    It subclasses your Exporter and overrides only the three required steps.
    Everything else comes from your defaults, so a template that inlines the
    work of escape, row_separator or include_footer fails here.
    """

    name = 'tsv'

    def header(self, columns):
        return '\t'.join(columns)

    def row(self, columns, values):
        return '\t'.join(values)

    def footer(self, count):
        return '# %d' % count


class BareExporter(Exporter):
    """Another judge exporter. Its header and footer are both empty."""

    name = 'bare'

    def header(self, columns):
        return ''

    def row(self, columns, values):
        return ' '.join(values)

    def footer(self, count):
        return ''


_registry = None
_columns = []
_rows = []


def _show(text):
    if text == '':
        emit('  <empty>')
        return
    for _line in text.split('\n'):
        emit('  |' + _line)


for _raw in TEST_INPUT.strip('\n').splitlines():
    if not _raw.strip():
        continue
    _cmd, _, _rest = _raw.partition(' ')

    if _cmd == 'New':
        _registry = ExportRegistry()
        _columns = []
        _rows = []
    elif _cmd == 'Cols':
        _columns = _rest.split('|') if _rest else []
        emit('cols %d' % len(_columns))
    elif _cmd == 'Row':
        _rows.append(_rest.split('|') if _rest else [])
        emit('row %d' % len(_rows))
    elif _cmd == 'Clear':
        _rows = []
        emit('clear')
    elif _cmd == 'Reg':
        _built = {
            'csv': CsvExporter,
            'json': JsonExporter,
            'markdown': MarkdownExporter,
            'tsv': TsvExporter,
            'bare': BareExporter,
        }[_rest]()
        _registry.register(_built)
        emit('reg %s' % _rest)
    elif _cmd == 'Names':
        emit('names %s' % (','.join(_registry.names()) or '-'))
    elif _cmd == 'Export':
        emit('export %s' % _rest)
        _show(_registry.export(_rest, _columns, _rows))
    elif _cmd == 'TryExport':
        try:
            _registry.export(_rest, _columns, _rows)
            emit('tryexport ok')
        except KeyError as _exc:
            emit('tryexport error %s' % _exc.args[0])
    elif _cmd == 'Direct':
        # Direct <format>: call the exporter without going through a registry,
        # to show the template method works on its own.
        _built = {
            'csv': CsvExporter,
            'json': JsonExporter,
            'markdown': MarkdownExporter,
            'tsv': TsvExporter,
            'bare': BareExporter,
        }[_rest]()
        emit('direct %s' % _rest)
        _show(_built.export(_columns, _rows))
    elif _cmd == 'Hooks':
        # Hooks <format>: read the three defaulted hooks straight off it.
        _built = {
            'csv': CsvExporter,
            'json': JsonExporter,
            'markdown': MarkdownExporter,
            'tsv': TsvExporter,
            'bare': BareExporter,
        }[_rest]()
        emit('hooks %s sep=%r footer=%s escape=%s' % (
            _rest,
            _built.row_separator(),
            'true' if _built.include_footer() is True else
            ('false' if _built.include_footer() is False else 'NOT-A-BOOL'),
            _built.escape('a,b"c|d'),
        ))
    else:
        raise ValueError('Unknown command: ' + _cmd)
