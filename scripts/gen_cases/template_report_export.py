"""Hidden cases for template-report-export.

Commands: New | Cols a|b|c | Row v1|v2|v3 | Clear | Reg format | Names |
Export format | TryExport format | Direct format | Hooks format

Formats: csv json markdown tsv bare (tsv and bare are the judge's subclasses).
"""

FORMATS = ['csv', 'json', 'markdown']
ALL = FORMATS + ['tsv', 'bare']

VISIBLE = {
    'The three formats over the same report',
    'Escaping is per format',
    'CSV turns the footer off, the others keep it',
    'A judge subclass relying on your defaults',
    'A report with no rows',
    'The registry replaces a name and reports what it holds',
    'An unregistered name raises',
    'The template works without a registry',
    'Clearing the rows then exporting again',
}


def report(lines, cols, rows):
    lines.append('Cols ' + '|'.join(cols))
    for row in rows:
        lines.append('Row ' + '|'.join(row))


def targeted():
    plain = (['name', 'city'], [['ada', 'london'], ['linus', 'helsinki']])
    return [
        ('The three formats over the same report', [
            'New', 'Reg csv', 'Reg json', 'Reg markdown',
            'Cols name|city', 'Row ada|london', 'Row linus|helsinki',
            'Names', 'Export csv', 'Export json', 'Export markdown',
        ]),
        ('A report with no rows', [
            'New', 'Reg csv', 'Reg json', 'Reg markdown', 'Cols name|city',
            'Export csv', 'Export json', 'Export markdown',
        ]),
        ('A report with one row', [
            'New', 'Reg csv', 'Reg json', 'Reg markdown', 'Cols name',
            'Row ada', 'Export csv', 'Export json', 'Export markdown',
        ]),
        ('A report with no columns', [
            'New', 'Reg csv', 'Reg json', 'Reg markdown', 'Cols',
            'Export csv', 'Export json', 'Export markdown',
        ]),
        ('One column, many rows', [
            'New', 'Reg csv', 'Reg json', 'Reg markdown', 'Cols id',
            'Row 1', 'Row 2', 'Row 3', 'Row 4',
            'Export csv', 'Export json', 'Export markdown',
        ]),
        ('CSV turns the footer off, the others keep it', [
            'New', 'Reg csv', 'Reg json', 'Reg markdown',
            'Cols a', 'Row x', 'Row y', 'Row z',
            'Hooks csv', 'Hooks json', 'Hooks markdown',
            'Export csv', 'Export markdown',
        ]),
        ('Markdown counts one row in the singular', [
            'New', 'Reg markdown', 'Cols a', 'Row one', 'Export markdown',
            'Row two', 'Export markdown', 'Clear', 'Export markdown',
        ]),
        ('Escaping is per format', [
            'New', 'Reg csv', 'Reg json', 'Reg markdown', 'Cols text',
            'Row a,b', 'Row c"d', 'Row e|f', 'Row plain',
            'Export csv', 'Export json', 'Export markdown',
        ]),
        ('CSV quotes a field holding the delimiter', [
            'New', 'Reg csv', 'Cols a|b', 'Row x,y|plain',
            'Row "quoted"|z', 'Export csv', 'Hooks csv',
        ]),
        ('JSON escapes a backslash before a quote', [
            'New', 'Reg json', 'Cols path', 'Row c:\\dir', 'Row say"hi',
            'Row both\\"x', 'Export json', 'Hooks json',
        ]),
        ('Markdown escapes a pipe', [
            'New', 'Reg markdown', 'Cols expr', 'Row a|b', 'Row a||b',
            'Export markdown', 'Hooks markdown',
        ]),
        ('A value that needs no escaping is untouched', [
            'New', 'Reg csv', 'Reg json', 'Reg markdown', 'Cols a',
            'Row simple', 'Export csv', 'Export json', 'Export markdown',
        ]),
        ('An empty value in every format', [
            'New', 'Reg csv', 'Reg json', 'Reg markdown', 'Cols a|b',
            'Row |filled', 'Export csv', 'Export json', 'Export markdown',
        ]),
        ('A judge subclass relying on your defaults', [
            'New', 'Reg tsv', 'Cols name|city', 'Row ada|london',
            'Row linus|helsinki', 'Names', 'Hooks tsv', 'Export tsv',
        ]),
        ('The judge subclass gets your escape default', [
            'New', 'Reg tsv', 'Cols text', 'Row a,b', 'Row c"d', 'Row e|f',
            'Export tsv', 'Hooks tsv',
        ]),
        ('The judge subclass keeps the footer on', [
            'New', 'Reg tsv', 'Cols a', 'Export tsv', 'Row one',
            'Export tsv', 'Row two', 'Export tsv',
        ]),
        ('A judge subclass with an empty header and footer', [
            'New', 'Reg bare', 'Cols a|b', 'Row x|y', 'Row p|q',
            'Export bare', 'Hooks bare', 'Clear', 'Export bare',
        ]),
        ('Both judge subclasses alongside yours', [
            'New', 'Reg csv', 'Reg tsv', 'Reg bare', 'Reg json', 'Names',
            'Cols a|b', 'Row 1|2', 'Export csv', 'Export tsv',
            'Export bare', 'Export json',
        ]),
        ('The registry replaces a name and reports what it holds', [
            'New', 'Names', 'Reg csv', 'Names', 'Reg json', 'Names',
            'Reg csv', 'Names', 'Cols a', 'Row x', 'Export csv',
        ]),
        ('An unregistered name raises', [
            'New', 'Reg csv', 'Cols a', 'Row x', 'TryExport csv',
            'TryExport json', 'TryExport xml', 'Names',
        ]),
        ('An empty registry raises for everything', [
            'New', 'Cols a', 'Row x', 'Names', 'TryExport csv',
            'TryExport markdown',
        ]),
        ('The template works without a registry', [
            'New', 'Cols name|city', 'Row ada|london',
            'Direct csv', 'Direct json', 'Direct markdown', 'Direct tsv',
            'Direct bare',
        ]),
        ('The same exporter used twice holds no state', [
            'New', 'Reg json', 'Cols a', 'Row one', 'Export json',
            'Export json', 'Row two', 'Export json', 'Export json',
        ]),
        ('Clearing the rows then exporting again', [
            'New', 'Reg csv', 'Reg json', 'Reg markdown', 'Cols a',
            'Row x', 'Row y', 'Export markdown', 'Clear',
            'Export markdown', 'Export json', 'Export csv',
        ]),
        ('Many rows in markdown', [
            'New', 'Reg markdown', 'Cols n|sq',
            'Row 1|1', 'Row 2|4', 'Row 3|9', 'Row 4|16', 'Row 5|25',
            'Export markdown',
        ]),
        ('Many columns in csv', [
            'New', 'Reg csv', 'Cols a|b|c|d|e|f',
            'Row 1|2|3|4|5|6', 'Row 7|8|9|10|11|12', 'Export csv',
        ]),
        ('Hooks read straight off every format', [
            'New', 'Hooks csv', 'Hooks json', 'Hooks markdown',
            'Hooks tsv', 'Hooks bare',
        ]),
        ('A column name that needs escaping is not escaped', [
            'New', 'Reg csv', 'Reg markdown', 'Cols a,b|c|d',
            'Row 1|2|3', 'Export csv', 'Export markdown',
        ]),
    ]


def fuzz(rng, count):
    made = []
    values = ['plain', 'a,b', 'c"d', 'e|f', 'g\\h', '', 'x y', '42']
    for index in range(count):
        lines = ['New']
        chosen = rng.sample(ALL, rng.randint(1, len(ALL)))
        for fmt in chosen:
            lines.append('Reg %s' % fmt)
        lines.append('Names')
        width = rng.randint(1, 4)
        lines.append('Cols ' + '|'.join('c%d' % i for i in range(width)))
        for _row in range(rng.randint(0, 4)):
            lines.append('Row ' + '|'.join(rng.choice(values) for _ in range(width)))
        for fmt in chosen:
            lines.append('Export %s' % fmt)
        for fmt in rng.sample(ALL, 2):
            lines.append('Hooks %s' % fmt)
        made.append(('Random report %d' % (index + 1), lines))
    return made


def cases(rng):
    out = []
    for name, lines in targeted():
        out.append({
            'name': name,
            'level': 1,
            'sample': name in VISIBLE,
            'input': '\n'.join(lines),
        })
    for name, lines in fuzz(rng, 22):
        out.append({'name': name, 'level': 1, 'input': '\n'.join(lines)})
    return out
