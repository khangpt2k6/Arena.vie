class Exporter:
    """The skeleton of an export, with the varying steps left to subclasses.

    export is the template method: the order of the steps is fixed here and a
    subclass never overrides it. Everything a format can change is one of the
    hooks below.
    """

    name = 'exporter'

    def export(self, columns, rows):
        pieces = []

        head = self.header(columns)
        if head:
            pieces.append(head)

        body = self.row_separator().join(
            self.row(columns, [self.escape(value) for value in values])
            for values in rows
        )
        if body:
            pieces.append(body)

        if self.include_footer():
            foot = self.footer(len(rows))
            if foot:
                pieces.append(foot)

        return '\n'.join(pieces)

    # --- steps every format must provide ---------------------------------

    def header(self, columns):
        raise NotImplementedError

    def row(self, columns, values):
        raise NotImplementedError

    def footer(self, count):
        raise NotImplementedError

    # --- hooks with a default a format may keep --------------------------

    def escape(self, value):
        return value

    def row_separator(self):
        return '\n'

    def include_footer(self):
        return True


class CsvExporter(Exporter):
    name = 'csv'

    def header(self, columns):
        return ','.join(columns)

    def row(self, columns, values):
        return ','.join(values)

    def footer(self, count):
        return ''

    def escape(self, value):
        # A field holding the delimiter has to be quoted, or the row grows a
        # column and every reader downstream misparses it.
        if ',' in value or '"' in value:
            return '"%s"' % value.replace('"', '""')
        return value

    def include_footer(self):
        return False


class JsonExporter(Exporter):
    name = 'json'

    def header(self, columns):
        return '['

    def row(self, columns, values):
        fields = ', '.join(
            '"%s": "%s"' % (column, value)
            for column, value in zip(columns, values)
        )
        return '  {%s}' % fields

    def footer(self, count):
        return ']'

    def escape(self, value):
        return value.replace('\\', '\\\\').replace('"', '\\"')

    def row_separator(self):
        return ',\n'


class MarkdownExporter(Exporter):
    name = 'markdown'

    def header(self, columns):
        titles = '| %s |' % ' | '.join(columns)
        rule = '| %s |' % ' | '.join('---' for _ in columns)
        return '%s\n%s' % (titles, rule)

    def row(self, columns, values):
        return '| %s |' % ' | '.join(values)

    def footer(self, count):
        return '_%d row%s_' % (count, '' if count == 1 else 's')

    def escape(self, value):
        return value.replace('|', '\\|')


class ExportRegistry:
    """Holds exporters by name and runs one over a report."""

    def __init__(self):
        self._exporters = {}

    def register(self, exporter):
        self._exporters[exporter.name] = exporter

    def names(self):
        return sorted(self._exporters)

    def export(self, name, columns, rows):
        if name not in self._exporters:
            raise KeyError('unknown exporter: ' + name)
        return self._exporters[name].export(columns, rows)
