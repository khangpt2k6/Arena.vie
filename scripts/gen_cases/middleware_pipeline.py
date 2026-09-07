"""Hidden cases for middleware-pipeline.

Commands: Pipe p prefix | Tag h tag | Auth h token | Rewrite h find replace |
Cache h | Trace h mark | Halt h answer | Use p h | Chain p a,b,c | Names p |
Run p request | Log h | Stats h
"""

VISIBLE = {
    'An empty pipeline reaches the terminal',
    'A tag runs on the way in and the way out',
    'Auth stops the request without calling next',
    'Order decides whether the cache sees a refused request',
    'Rewrite changes the request, not the response',
    'Use returns the pipeline so calls chain',
    'A middleware the judge wrote',
    'A judge middleware that never calls next',
}


def targeted():
    return [
        ('An empty pipeline reaches the terminal', [
            'Pipe p api', 'Names p', 'Run p hello', 'Run p world',
        ]),
        ('A tag runs on the way in and the way out', [
            'Pipe p api', 'Tag t outer', 'Use p t', 'Names p', 'Run p hi',
        ]),
        ('Nested tags nest the response', [
            'Pipe p api', 'Tag a one', 'Tag b two', 'Tag c three',
            'Use p a', 'Use p b', 'Use p c', 'Names p', 'Run p hi',
        ]),
        ('The same tag used twice', [
            'Pipe p api', 'Tag t dup', 'Use p t', 'Use p t', 'Names p',
            'Run p hi',
        ]),
        ('Use returns the pipeline so calls chain', [
            'Pipe p api', 'Tag a one', 'Tag b two', 'Chain p a,b',
            'Run p hi',
        ]),
        ('Auth stops the request without calling next', [
            'Pipe p api', 'Auth g key', 'Tag t inner', 'Use p g', 'Use p t',
            'Names p', 'Run p key-hello', 'Run p nope',
        ]),
        ('Auth passes the request through untouched', [
            'Pipe p api', 'Auth g tok', 'Use p g', 'Run p has-tok-inside',
            'Run p tok', 'Run p missing',
        ]),
        ('A refused request never reaches an inner tag', [
            'Pipe p api', 'Auth g key', 'Trace t mark', 'Use p g', 'Use p t',
            'Run p nope', 'Log t', 'Run p key', 'Log t',
        ]),
        ('Auth behind a tag still wraps the refusal', [
            'Pipe p api', 'Tag t outer', 'Auth g key', 'Use p t', 'Use p g',
            'Names p', 'Run p nope', 'Run p key',
        ]),
        ('Rewrite changes the request, not the response', [
            'Pipe p api', 'Rewrite r foo bar', 'Use p r', 'Run p foo',
            'Run p foofoo', 'Run p baz',
        ]),
        ('Rewrite in front of the terminal only', [
            'Pipe p api', 'Rewrite r a X', 'Tag t tag', 'Use p t', 'Use p r',
            'Run p aaa', 'Run p bbb',
        ]),
        ('Two rewrites compose in order', [
            'Pipe p api', 'Rewrite one a b', 'Rewrite two b c', 'Use p one',
            'Use p two', 'Run p aaa', 'Names p',
        ]),
        ('Two rewrites the other way round', [
            'Pipe p api', 'Rewrite one a b', 'Rewrite two b c', 'Use p two',
            'Use p one', 'Run p aaa', 'Names p',
        ]),
        ('Rewrite can unlock auth', [
            'Pipe p api', 'Rewrite r guest key', 'Auth g key', 'Use p r',
            'Use p g', 'Run p guest', 'Run p stranger',
        ]),
        ('Rewrite behind auth cannot unlock it', [
            'Pipe p api', 'Auth g key', 'Rewrite r guest key', 'Use p g',
            'Use p r', 'Run p guest', 'Run p key',
        ]),
        ('The cache answers a repeat without going deeper', [
            'Pipe p api', 'Cache c', 'Trace t inner', 'Use p c', 'Use p t',
            'Run p one', 'Log t', 'Run p one', 'Log t', 'Stats c',
        ]),
        ('The cache keys on the exact request', [
            'Pipe p api', 'Cache c', 'Use p c', 'Run p one', 'Run p two',
            'Run p one', 'Run p two', 'Run p three', 'Stats c',
        ]),
        ('Order decides whether the cache sees a refused request', [
            'Pipe p api', 'Auth g key', 'Cache c', 'Use p g', 'Use p c',
            'Run p nope', 'Run p nope', 'Stats c', 'Run p key',
            'Run p key', 'Stats c',
        ]),
        ('A cache in front of auth serves a refused request', [
            'Pipe p api', 'Cache c', 'Auth g key', 'Use p c', 'Use p g',
            'Run p key', 'Run p key', 'Stats c', 'Run p nope',
            'Run p nope', 'Stats c',
        ]),
        ('The cache stores what the layers below produced', [
            'Pipe p api', 'Cache c', 'Tag t deep', 'Use p c', 'Use p t',
            'Run p x', 'Run p x', 'Stats c',
        ]),
        ('A cache shared by two pipelines', [
            'Pipe one alpha', 'Pipe two beta', 'Cache c', 'Use one c',
            'Use two c', 'Run one same', 'Run two same', 'Stats c',
        ]),
        ('The same cache twice in one pipeline', [
            'Pipe p api', 'Cache c', 'Use p c', 'Use p c', 'Run p one',
            'Stats c', 'Run p one', 'Stats c',
        ]),
        ('A middleware the judge wrote', [
            'Pipe p api', 'Trace t judge', 'Use p t', 'Names p', 'Run p hi',
            'Log t',
        ]),
        ('Judge middleware wrapped by yours', [
            'Pipe p api', 'Tag outer mine', 'Trace t judge', 'Use p outer',
            'Use p t', 'Names p', 'Run p hi', 'Log t',
        ]),
        ('Yours wrapped by the judge middleware', [
            'Pipe p api', 'Trace t judge', 'Tag inner mine', 'Use p t',
            'Use p inner', 'Names p', 'Run p hi', 'Log t',
        ]),
        ('Judge middleware in the middle of the stack', [
            'Pipe p api', 'Tag a one', 'Trace t judge', 'Tag b two',
            'Use p a', 'Use p t', 'Use p b', 'Names p', 'Run p hi', 'Log t',
        ]),
        ('A judge middleware that never calls next', [
            'Pipe p api', 'Halt h stopped', 'Tag t never', 'Use p h',
            'Use p t', 'Names p', 'Run p anything',
        ]),
        ('A halt behind a tag is still wrapped', [
            'Pipe p api', 'Tag t outer', 'Halt h stopped', 'Use p t',
            'Use p h', 'Run p anything',
        ]),
        ('Two judge traces both record', [
            'Pipe p api', 'Trace a first', 'Trace b second', 'Use p a',
            'Use p b', 'Run p hi', 'Log a', 'Log b',
        ]),
        ('A full stack of everything', [
            'Pipe p api', 'Trace t log', 'Auth g key', 'Cache c',
            'Rewrite r old new', 'Tag w wrap',
            'Use p t', 'Use p g', 'Use p c', 'Use p r', 'Use p w',
            'Names p', 'Run p key-old', 'Log t', 'Run p key-old',
            'Log t', 'Stats c', 'Run p nope', 'Stats c',
        ]),
        ('Two pipelines with different terminals', [
            'Pipe one alpha', 'Pipe two beta', 'Tag t same', 'Use one t',
            'Use two t', 'Run one hi', 'Run two hi', 'Names one',
            'Names two',
        ]),
        ('Layers added after the first run take effect', [
            'Pipe p api', 'Run p hi', 'Tag a one', 'Use p a', 'Run p hi',
            'Tag b two', 'Use p b', 'Run p hi', 'Names p',
        ]),
        ('An empty request string', [
            'Pipe p api', 'Tag t tag', 'Use p t', 'Run p x', 'Auth g key',
            'Use p g', 'Run p key',
        ]),
    ]


def fuzz(rng, count):
    made = []
    kinds = ['tag', 'auth', 'rewrite', 'cache', 'trace', 'halt']
    words = ['key', 'old', 'new', 'guest', 'hi', 'key-old', 'nope']
    for index in range(count):
        lines = ['Pipe p api']
        names = []
        traces = []
        caches = []
        for slot in range(rng.randint(2, 5)):
            kind = rng.choice(kinds)
            handle = 'h%d' % slot
            if kind == 'tag':
                lines.append('Tag %s t%d' % (handle, slot))
            elif kind == 'auth':
                lines.append('Auth %s key' % handle)
            elif kind == 'rewrite':
                lines.append('Rewrite %s old new' % handle)
            elif kind == 'cache':
                lines.append('Cache %s' % handle)
                caches.append(handle)
            elif kind == 'trace':
                lines.append('Trace %s m%d' % (handle, slot))
                traces.append(handle)
            else:
                lines.append('Halt %s halted' % handle)
            names.append(handle)
        for handle in names:
            lines.append('Use p %s' % handle)
        lines.append('Names p')
        for _step in range(rng.randint(4, 9)):
            lines.append('Run p %s' % rng.choice(words))
        for handle in traces:
            lines.append('Log %s' % handle)
        for handle in caches:
            lines.append('Stats %s' % handle)
        made.append(('Random stack %d' % (index + 1), lines))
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
    for name, lines in fuzz(rng, 20):
        out.append({'name': name, 'level': 1, 'input': '\n'.join(lines)})
    return out
