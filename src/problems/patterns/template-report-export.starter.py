class Exporter:
    """The skeleton of an export, with the varying steps left to subclasses.

    export is the template method. Write the step order here once, and never
    override it in a subclass.
    """

    name = 'exporter'

    def export(self, columns, rows):
        raise NotImplementedError

    # --- steps every format must provide ---------------------------------

    def header(self, columns):
        raise NotImplementedError

    def row(self, columns, values):
        raise NotImplementedError

    def footer(self, count):
        raise NotImplementedError

    # --- hooks with a default a format may keep --------------------------

    def escape(self, value):
        raise NotImplementedError

    def row_separator(self):
        raise NotImplementedError

    def include_footer(self):
        raise NotImplementedError


class CsvExporter(Exporter):
    name = 'csv'

    def header(self, columns):
        raise NotImplementedError

    def row(self, columns, values):
        raise NotImplementedError

    def footer(self, count):
        raise NotImplementedError

    def escape(self, value):
        raise NotImplementedError

    def include_footer(self):
        raise NotImplementedError


class JsonExporter(Exporter):
    name = 'json'

    def header(self, columns):
        raise NotImplementedError

    def row(self, columns, values):
        raise NotImplementedError

    def footer(self, count):
        raise NotImplementedError

    def escape(self, value):
        raise NotImplementedError

    def row_separator(self):
        raise NotImplementedError


class MarkdownExporter(Exporter):
    name = 'markdown'

    def header(self, columns):
        raise NotImplementedError

    def row(self, columns, values):
        raise NotImplementedError

    def footer(self, count):
        raise NotImplementedError

    def escape(self, value):
        raise NotImplementedError


class ExportRegistry:
    def __init__(self):
        raise NotImplementedError

    def register(self, exporter):
        raise NotImplementedError

    def names(self):
        raise NotImplementedError

    def export(self, name, columns, rows):
        raise NotImplementedError
