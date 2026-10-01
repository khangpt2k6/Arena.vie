"""Hidden cases for accept-language.

Commands: New tag tag ... | Parse <header> | Match <header>

Everything after "Parse " or "Match " is the header, spacing and all, so a
case can hold tabs, runs of spaces and an empty header.
"""


def targeted():
    return [
        ('Exact tags ignore case and keep the server spelling', [
            'New en-US FR-ca',
            'Match EN-US', 'Match fr-CA', 'Match Fr-Ca, en-us',
        ]),
        ('Unsupported tags are ignored', [
            'New en-US',
            'Match es, it-IT, en-US, zh', 'Match es, it-IT',
        ]),
        ('A tag the header repeats appears once', [
            'New en-US fr-FR',
            'Match en-US, fr-FR, en-US', 'Match en, en-US', 'Match en-US, en',
        ]),
        ('A bare language matches every region in supported order', [
            'New en-GB fr-FR en-US en-AU',
            'Match en', 'Match en-AU, en', 'Match fr, en',
        ]),
        ('A prefix needs a hyphen after it', [
            'New eng-US en-US english',
            'Match en', 'Match eng', 'Match english', 'Match e',
        ]),
        ('A longer header tag does not match a shorter supported tag', [
            'New en fr',
            'Match en-US', 'Match en-US, fr-CA', 'Match en', 'Match en-US, *',
        ]),
        ('Prefixes work at every depth', [
            'New zh-Hant-TW zh-Hans-CN zh-Hant-HK zh',
            'Match zh-Hant', 'Match zh', 'Match zh-hant-tw', 'Match zh-Hans, zh-Hant',
        ]),
        ('An exact tag and its language in one header', [
            'New en-US en-GB en',
            'Match en-GB, en', 'Match en, en-GB', 'Match en;q=0.5, en-GB',
        ]),
        ('The Stripe example', [
            'New en-US fr-CA fr-FR',
            'Match en-US, fr-CA, fr-FR', 'Match fr-BE', 'Match fr-FR, fr',
            'Match fr-CA, fr-FR;q=0.8, en-US;q=0.9',
        ]),
        ('The wildcard alone returns everything in supported order', [
            'New de-DE en-US fr-FR',
            'Match *', 'Match *;q=0.3', 'Match  * ',
        ]),
        ('The wildcard skips tags another part names, whatever its q', [
            'New en-US fr-FR de-DE',
            'Match *, fr;q=0.1', 'Match *;q=0.5, fr;q=0.1', 'Match fr;q=0.9, *;q=0.5',
        ]),
        ('The wildcard skips a tag named only by a prefix', [
            'New en-US en-GB fr-FR',
            'Match *, en;q=0.2', 'Match *, en-GB;q=0.2',
        ]),
        ('A wildcard with q=0 adds nothing', [
            'New en-US fr-FR',
            'Match en, *;q=0', 'Match *;q=0, fr', 'Match *;q=0.000',
        ]),
        ('Two wildcards', [
            'New en-US fr-FR',
            'Match *, *', 'Match fr, *;q=0.5, *',
        ]),
        ('A wildcard between explicit parts', [
            'New en-US fr-FR de-DE es-ES',
            'Match fr;q=0.9, *;q=0.5, de;q=0.7, es;q=0.1',
            'Match es, *;q=0.5, de;q=0.5',
        ]),
        ('q=0 keeps a tag out of the wildcard', [
            'New en-US fr-FR fr-CA de-DE',
            'Match *, fr;q=0', 'Match fr-CA;q=0, *', 'Match *;q=0.5, de-DE;q=0, en',
        ]),
        ('q=0 does not cancel another part that asks for the tag', [
            'New en-US en-GB',
            'Match en-US, en;q=0', 'Match en;q=0, en-GB;q=0.4', 'Match en;q=0',
            'Match en-US;q=0, en-US',
        ]),
        ('The best q wins when a tag is asked for twice', [
            'New fr-FR en-US',
            'Match fr-FR;q=0.2, en-US;q=0.5, fr-FR;q=0.9',
            'Match en-US;q=0.5, fr-FR;q=0.4, en-US;q=0.3',
        ]),
        ('Higher q comes first whatever the header order', [
            'New en fr de es it',
            'Match it;q=0.1, es;q=0.2, de;q=0.3, fr;q=0.4, en;q=0.5',
            'Match en;q=0.5, fr;q=0.4, de;q=0.3, es;q=0.2, it;q=0.1',
        ]),
        ('Equal q values keep header order', [
            'New en fr de',
            'Match de;q=0.5, en;q=0.5, fr;q=0.5',
            'Match de;q=0.5, en;q=0.50, fr;q=0.500',
            'Match fr, de;q=1, en;q=1.000',
        ]),
        ('No q means q=1', [
            'New en fr',
            'Parse en;q=0.9, fr', 'Match en;q=0.9, fr', 'Match en;q=1, fr',
        ]),
        ('Small q values still count', [
            'New en fr',
            'Parse en;q=0.001, fr;q=0.01', 'Match en;q=0.001, fr;q=0.01',
        ]),
        ('Every valid q spelling', [
            'New',
            'Parse a;q=0, b;q=1, c;q=0.5, d;q=0.25, e;q=0.125, f;q=1.0, '
            'g;q=1.000, h;q=0.000, i;Q=0.3',
        ]),
        ('Invalid q spellings drop the part', [
            'New en',
            'Parse a;q=1.5, b;q=1.001, c;q=0.1234, d;q=.5, e;q=-0.5, f;q=abc, '
            'g;q=, h;q, i;q=2, j;q=0., k;q=1., l;q=00.5, m;q=0.5x, n;q=1e-1, z;q=0.4',
            'Match en;q=1.5', 'Match en;q=abc, *;q=0.2',
        ]),
        ('Only q is allowed after the tag', [
            'New en fr de es it ja',
            'Parse en;level=1, fr;q=0.5;q=0.6, de;, es;q=0.5;, it;charset=utf-8, ja;q=0.2',
            'Match en;level=1, fr;q=0.5;q=0.6, de;, es;q=0.5;, it;charset=utf-8, ja;q=0.2',
        ]),
        ('Malformed tags are skipped', [
            'New',
            'Parse en_US, en-, -en, e n, 123, abcdefghi, en-123456789, *-US, '
            'en--US, en-US!, **, x, i-klingon, en-419, zh-Hant-TW, abcdefgh',
        ]),
        ('Whitespace around commas, semicolons and equals signs', [
            'New en-US fr-FR de-DE',
            'Match  en-US ;q = 0.3 ,\tfr-FR\t; q=0.9 ,  de-DE  ',
            'Parse  en-US ;q = 0.3 ,\tfr-FR\t; q=0.9 ,  de-DE  ',
        ]),
        ('Whitespace inside a tag breaks it', [
            'New en-US fr-FR de-DE',
            'Parse en US, fr - FR, de-DE', 'Match en US, fr - FR, de-DE',
        ]),
        ('Empty parts are skipped', [
            'New en-US fr-FR',
            'Match ,en-US,,fr-FR,', 'Match ,,,', 'Parse , ; ,', 'Match  , \t, fr',
        ]),
        ('An empty header matches nothing', [
            'New en-US fr-FR',
            'Match', 'Parse', 'Match    \t  ', 'Match en-US',
        ]),
        ('No supported tags at all', [
            'New',
            'Match *', 'Match en', 'Parse en, fr;q=0.5',
        ]),
        ('Parse keeps header order, repeats and q=0', [
            'New en-US fr-FR',
            'Parse fr;q=0, EN-us, fr;q=0.5, *',
        ]),
        ('Parse lowercases tags', [
            'New zh-Hant-TW',
            'Parse ZH-Hant-TW, En, *', 'Match ZH-HANT-TW',
        ]),
        ('Each header is matched on its own', [
            'New en-US fr-FR',
            'Match fr', 'Match en', 'Match fr', 'Match *, en;q=0', 'Match en',
        ]),
    ]


SUPPORTED = ['en-US', 'en-GB', 'fr-FR', 'fr-CA', 'de-DE', 'es-ES', 'es-MX', 'ja-JP', 'pt-BR', 'en']
EXTRA = ['it-IT', 'zh', 'es', 'ko-KR', 'pt']
MALFORMED = ['en_US', 'fr-', '-de', '123', 'toolongtag', 'e n', 'en;level=1', 'fr;', '*-US']
Q_GOOD = ['1', '0.9', '0.8', '0.5', '0.50', '0.3', '0.1', '0.001', '0', '1.0']
Q_BAD = ['1.5', '.5', 'x', '0.1234', '']


def random_case(text, rng):
    return ''.join(ch.upper() if rng.random() < 0.3 else ch.lower() for ch in text)


def fuzz_part(rng, supported):
    roll = rng.random()
    if roll < 0.35:
        tag = random_case(rng.choice(supported), rng)
    elif roll < 0.55:
        tag = rng.choice(supported).split('-')[0]
    elif roll < 0.68:
        tag = rng.choice(EXTRA)
    elif roll < 0.8:
        tag = '*'
    else:
        return rng.choice(MALFORMED)
    q_roll = rng.random()
    if q_roll < 0.35:
        return tag
    if q_roll < 0.9:
        return '%s;q=%s' % (tag, rng.choice(Q_GOOD))
    return '%s;q=%s' % (tag, rng.choice(Q_BAD))


def fuzz_header(rng, supported):
    parts = [fuzz_part(rng, supported) for _ in range(rng.randint(1, 6))]
    gaps = [', ', ',', ' , ', ',\t']
    header = parts[0]
    for part in parts[1:]:
        header += rng.choice(gaps) + part
    return header


def fuzz(rng, count):
    made = []
    for index in range(count):
        supported = rng.sample(SUPPORTED, rng.randint(2, 7))
        lines = ['New ' + ' '.join(supported)]
        for _step in range(rng.randint(5, 9)):
            header = fuzz_header(rng, supported)
            command = 'Parse' if rng.random() < 0.25 else 'Match'
            lines.append(command + ' ' + header)
        made.append(('Random headers %d' % (index + 1), lines))
    return made


def cases(rng):
    out = []
    for name, lines in targeted():
        out.append({'name': name, 'level': 1, 'input': '\n'.join(lines)})
    for name, lines in fuzz(rng, 14):
        out.append({'name': name, 'level': 1, 'input': '\n'.join(lines)})
    return out
