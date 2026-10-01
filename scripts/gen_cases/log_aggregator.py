"""Hidden cases for log-aggregator.

Commands: New | Ingest <line> | Rate service | Slow k | Classes | Rejected

Everything after "Ingest " is the log line, so a case can hold tabs, runs of
spaces and a bare Ingest for an empty line.
"""

TS = '2026-09-01T10:00:00Z'


def line(service, path, status, latency, extra=''):
    text = '%s service=%s path=%s status=%s latency_ms=%s' % (
        TS, service, path, status, latency)
    return 'Ingest ' + text + (' ' + extra if extra else '')


def targeted():
    return [
        ('Fields can come in any order', [
            'New',
            'Ingest service=a path=/x status=200 latency_ms=10',
            'Ingest latency_ms=20 status=201 path=/x service=a',
            'Ingest path=/x latency_ms=30 service=a status=503',
            'Ingest status=204 %s latency_ms=40 service=a path=/y' % TS,
            'Rate a', 'Slow 5', 'Classes', 'Rejected',
        ]),
        ('Unknown fields are ignored, whatever they hold', [
            'New',
            line('a', '/x', 200, 5, 'method=GET region= trace=ab=cd'),
            'Ingest service=a Status=500 status=200 path=/x latency_ms=5 SERVICE=b',
            line('a', '/x', 200, 5, 'retry=1 retry=2 method=GET method=POST'),
            'Rate a', 'Rate b', 'Classes', 'Rejected',
        ]),
        ('Tokens without an equals sign are skipped', [
            'New',
            'Ingest GET service=a /x path=/x 200 status=200 latency_ms=1 ok',
            'Ingest %s service = a path=/x status=200 latency_ms=1' % TS,
            'Ingest %s' % TS,
            'Ingest just some words',
            'Rejected', 'Classes', 'Rate a',
        ]),
        ('Blank and whitespace only lines are not rejections', [
            'New',
            'Ingest',
            'Ingest     ',
            'Ingest \t ',
            line('a', '/x', 200, 1),
            'Ingest',
            'Rejected', 'Classes', 'Rate a',
        ]),
        ('A missing field rejects the line', [
            'New',
            'Ingest %s path=/x status=200 latency_ms=1' % TS,
            'Ingest %s service=a status=200 latency_ms=1' % TS,
            'Ingest %s service=a path=/x latency_ms=1' % TS,
            'Ingest %s service=a path=/x status=200' % TS,
            'Rejected', 'Classes', 'Rate a', 'Slow 3',
        ]),
        ('An empty value counts as missing', [
            'New',
            line('', '/x', 200, 1),
            line('a', '', 200, 1),
            line('a', '/x', '', 1),
            line('a', '/x', 200, ''),
            line('a', '/x', 200, 1),
            'Rejected', 'Rate a', 'Slow 2',
        ]),
        ('Status must be three digits from 100 to 599', [
            'New',
            line('a', '/x', 'abc', 1),
            line('a', '/x', '5xx', 1),
            line('a', '/x', '50', 1),
            line('a', '/x', '0500', 1),
            line('a', '/x', '099', 1),
            line('a', '/x', '600', 1),
            line('a', '/x', '-50', 1),
            line('a', '/x', '+200', 1),
            line('a', '/x', '200.0', 1),
            line('a', '/x', '2OO', 1),
            line('a', '/x', 100, 1),
            line('a', '/x', 599, 1),
            line('a', '/x', 200, 1),
            'Rejected', 'Classes', 'Rate a',
        ]),
        ('Latency must be plain digits', [
            'New',
            line('a', '/neg', 200, '-1'),
            line('a', '/frac', 200, '12.5'),
            line('a', '/exp', 200, '1e3'),
            line('a', '/word', 200, 'abc'),
            line('a', '/unit', 200, '12ms'),
            line('a', '/under', 200, '1_000'),
            line('a', '/plus', 200, '+5'),
            line('a', '/zero', 200, '0'),
            line('a', '/padded', 200, '007'),
            'Rejected', 'Slow 5', 'Classes',
        ]),
        ('A needed field given twice rejects the line', [
            'New',
            line('a', '/x', 200, 1, 'service=a'),
            line('a', '/x', 200, 1, 'status=500'),
            line('a', '/x', 200, 1, 'path=/x'),
            line('a', '/x', 200, 1, 'latency_ms=1'),
            line('b', '/y', 200, 1, 'method=GET method=GET'),
            'Rejected', 'Rate a', 'Rate b', 'Classes',
        ]),
        ('Values can hold an equals sign', [
            'New',
            line('a=b', '/search?q=x=y', 200, 50),
            line('a', '/search?q=x', 500, 10),
            'Rate a=b', 'Rate a', 'Slow 2', 'Rejected',
        ]),
        ('Tabs and runs of spaces separate fields', [
            'New',
            'Ingest service=a\tpath=/x   status=200\t\tlatency_ms=7',
            'Ingest \t service=a path=/y status=500 latency_ms=9\t',
            'Rate a', 'Slow 2', 'Rejected',
        ]),
        ('Status 500 is an error and 499 is not', [
            'New',
            line('a', '/x', 499, 1),
            line('a', '/x', 500, 1),
            line('a', '/x', 599, 1),
            line('a', '/x', 404, 1),
            line('a', '/x', 200, 1),
            'Rate a', 'Classes',
        ]),
        ('Each service has its own rate', [
            'New',
            line('auth', '/login', 500, 1),
            line('auth', '/login', 200, 1),
            line('search', '/q', 200, 1),
            line('search', '/q', 200, 1),
            line('search', '/q', 200, 1),
            line('billing', '/pay', 503, 1),
            'Rate auth', 'Rate search', 'Rate billing',
        ]),
        ('Service names are case sensitive', [
            'New',
            line('auth', '/x', 500, 1),
            line('Auth', '/x', 200, 1),
            'Rate auth', 'Rate Auth', 'Rate AUTH',
        ]),
        ('A service seen only in rejected lines has no rate', [
            'New',
            'Rate a',
            line('a', '/x', 'bad', 1),
            line('a', '/x', 500, 'slow'),
            'Rate a', 'Rejected', 'Classes',
        ]),
        ('Rates print with four decimals', [
            'New',
            line('third', '/x', 500, 1), line('third', '/x', 200, 1),
            line('third', '/x', 200, 1),
            line('two', '/x', 500, 1), line('two', '/x', 500, 1),
            line('two', '/x', 200, 1),
            line('eighth', '/x', 500, 1),
            line('eighth', '/x', 200, 1), line('eighth', '/x', 200, 1),
            line('eighth', '/x', 200, 1), line('eighth', '/x', 200, 1),
            line('eighth', '/x', 200, 1), line('eighth', '/x', 200, 1),
            line('eighth', '/x', 200, 1),
            line('all', '/x', 502, 1),
            'Rate third', 'Rate two', 'Rate eighth', 'Rate all',
        ]),
        ('The slowest path is by average, not total or maximum', [
            'New',
            line('a', '/a', 200, 100),
            line('a', '/a', 200, 0),
            line('a', '/a', 200, 0),
            line('a', '/b', 200, 60),
            line('a', '/c', 200, 50),
            line('a', '/c', 200, 50),
            'Slow 3', 'Slow 1',
        ]),
        ('Equal averages fall back to the path name', [
            'New',
            line('a', '/b', 200, 20),
            line('a', '/a', 200, 10),
            line('a', '/a', 200, 30),
            line('a', '/c', 200, 20),
            'Slow 3', 'Slow 2', 'Slow 1',
        ]),
        ('Path names sort as plain strings', [
            'New',
            line('a', '/apple', 200, 5),
            line('a', '/a/b', 200, 5),
            line('a', '/a', 200, 5),
            line('a', '/Zebra', 200, 5),
            'Slow 4',
        ]),
        ('Close averages are not ties', [
            'New',
            line('a', '/b', 200, 33),
            line('a', '/a', 200, 100),
            line('a', '/a', 200, 0),
            line('a', '/a', 200, 0),
            line('a', '/c', 200, 67),
            line('a', '/c', 200, 0),
            'Slow 3',
        ]),
        ('Slow with k past the end, and k of zero', [
            'New',
            'Slow 0', 'Slow 3',
            line('a', '/x', 200, 1),
            line('a', '/y', 200, 2),
            'Slow 0', 'Slow 2', 'Slow 10',
        ]),
        ('A path is averaged across services', [
            'New',
            line('a', '/x', 200, 100),
            line('b', '/x', 200, 0),
            line('a', '/y', 200, 60),
            'Slow 2',
        ]),
        ('Rejected lines leave every total alone', [
            'New',
            line('a', '/x', 200, 10),
            line('a', '/y', 200, 20),
            line('a', '/x', 'oops', 9999),
            line('a', '/x', 500, '9999ms'),
            'Ingest service=a path=/x status=500',
            'Rate a', 'Slow 2', 'Classes', 'Rejected',
        ]),
        ('Classes list only what was seen', [
            'New',
            line('a', '/x', 301, 1),
            line('a', '/x', 302, 1),
            line('a', '/x', 101, 1),
            'Classes',
            line('a', '/x', 429, 1),
            'Classes',
        ]),
        ('A fresh aggregator answers every query', [
            'New', 'Rate a', 'Slow 3', 'Classes', 'Rejected',
        ]),
        ('Queries change nothing', [
            'New',
            line('a', '/x', 500, 10),
            line('a', '/y', 200, 20),
            'Ingest bad line',
            'Rate a', 'Rate a', 'Slow 1', 'Slow 1', 'Classes', 'Classes',
            'Rejected', 'Rejected',
        ]),
        ('Totals keep moving as lines arrive', [
            'New',
            line('a', '/x', 200, 10), 'Rate a', 'Slow 2',
            line('a', '/y', 500, 30), 'Rate a', 'Slow 2',
            line('a', '/x', 503, 90), 'Rate a', 'Slow 2', 'Classes',
            'Ingest', 'Ingest nope', 'Rejected',
        ]),
    ]


SERVICES = ['auth', 'search', 'billing', 'Auth']
PATHS = ['/login', '/logout', '/search', '/pay', '/a', '/A']
STATUSES = [100, 200, 201, 204, 301, 404, 429, 499, 500, 503, 599]
EXTRAS = ['method=GET', 'method=POST', 'region=us-east', 'trace=ab=cd', 'user=', 'GET']
BAD_STATUS = ['abc', '5xx', '600', '099', '50', '']
BAD_LATENCY = ['-1', '1.5', 'fast', '', '1e2']


def fuzz_line(rng):
    fields = [
        'service=%s' % rng.choice(SERVICES),
        'path=%s' % rng.choice(PATHS),
        'status=%d' % rng.choice(STATUSES),
        'latency_ms=%d' % rng.choice([0, 5, 10, 20, 35, 50, 120, 300]),
    ]
    roll = rng.random()
    if roll < 0.06:
        return 'Ingest' + rng.choice(['', '   ', ' \t'])
    if roll < 0.12:
        fields.pop(rng.randrange(4))
    elif roll < 0.17:
        fields[2] = 'status=' + rng.choice(BAD_STATUS)
    elif roll < 0.22:
        fields[3] = 'latency_ms=' + rng.choice(BAD_LATENCY)
    elif roll < 0.25:
        fields.append(rng.choice(fields))
    for _ in range(rng.randint(0, 2)):
        fields.append(rng.choice(EXTRAS))
    rng.shuffle(fields)
    if rng.random() < 0.7:
        fields.insert(0, TS)
    return 'Ingest ' + ' '.join(fields)


def fuzz(rng, count):
    made = []
    for index in range(count):
        lines = ['New']
        for _step in range(rng.randint(16, 26)):
            roll = rng.random()
            if roll < 0.7:
                lines.append(fuzz_line(rng))
            elif roll < 0.8:
                lines.append('Rate ' + rng.choice(SERVICES + ['nobody']))
            elif roll < 0.9:
                lines.append('Slow %d' % rng.randint(0, 7))
            elif roll < 0.95:
                lines.append('Classes')
            else:
                lines.append('Rejected')
        lines += ['Rate auth', 'Rate search', 'Slow 7', 'Classes', 'Rejected']
        made.append(('Random messy log %d' % (index + 1), lines))
    return made


def cases(rng):
    out = []
    for name, lines in targeted():
        out.append({'name': name, 'level': 1, 'input': '\n'.join(lines)})
    for name, lines in fuzz(rng, 12):
        out.append({'name': name, 'level': 1, 'input': '\n'.join(lines)})
    return out
