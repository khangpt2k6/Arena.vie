"""Hidden cases for money-value-object.

Commands: New h cents code | TryNew h cents code | Amount h | Currency h |
Fmt h | Plus r a b | Minus r a b | Times r a n | Neg r a | Split h n |
Zero h | Cmp a b | TryOp plus|minus|cmp a b | Eq a b | Ne a b |
EqOther h | Keys a,b,c | Frozen h | Same h

split is Part 2, so any case that sends a Split line is level 2.
"""

CODES = ['USD', 'EUR', 'GBP', 'JPY']

# Shown to the solver: nothing else demonstrates the frozen check or the
# not-a-Money comparison, and both are easy to get wrong silently.
VISIBLE = {
    'Amount and currency read back',
    'Arithmetic returns new values',
    'A value survives being used',
    'Zero is only true at zero',
    'Compare orders by amount',
    'Currency mismatch on every guarded operation',
    'The constructor refuses a bad currency',
    'Equality is by amount and currency',
    'Equal to something that is not Money',
    'Equal values are the same dictionary key',
    'Writing to an instance is refused',
}


def targeted():
    return [
        ('Amount and currency read back', [
            'New a 1234 USD', 'Amount a', 'Currency a', 'Fmt a',
        ]),
        ('The currency code is stored uppercase', [
            'New a 500 usd', 'New b 500 USD', 'New c 500 UsD',
            'Currency a', 'Currency b', 'Currency c', 'Eq a b', 'Eq a c',
        ]),
        ('Formatting pads the cents', [
            'New a 5 USD', 'New b 50 USD', 'New c 100 USD', 'New d 105 USD',
            'New e 1000 USD', 'Fmt a', 'Fmt b', 'Fmt c', 'Fmt d', 'Fmt e',
        ]),
        ('Formatting zero', [
            'New a 0 USD', 'Fmt a', 'Amount a', 'Zero a',
        ]),
        ('Formatting a negative amount', [
            'New a -5 USD', 'New b -105 USD', 'New c -1234 EUR',
            'Fmt a', 'Fmt b', 'Fmt c',
        ]),
        ('Formatting a large amount', [
            'New a 123456789 USD', 'Fmt a', 'Amount a',
        ]),
        ('Arithmetic returns new values', [
            'New a 1000 USD', 'New b 250 USD', 'Plus c a b', 'Minus d a b',
            'Same a', 'Same b', 'Fmt c', 'Fmt d',
        ]),
        ('Adding to zero changes nothing', [
            'New a 1234 USD', 'New z 0 USD', 'Plus b a z', 'Eq a b',
            'Minus c a z', 'Eq a c',
        ]),
        ('Subtracting past zero goes negative', [
            'New a 100 USD', 'New b 250 USD', 'Minus c a b', 'Fmt c',
            'Zero c', 'Neg d c', 'Fmt d',
        ]),
        ('Subtracting a value from itself is zero', [
            'New a 777 USD', 'Minus b a a', 'Zero b', 'Fmt b', 'Same a',
        ]),
        ('Times by a whole number', [
            'New a 250 USD', 'Times b a 4', 'Times c a 1', 'Times d a 0',
            'Fmt b', 'Fmt c', 'Fmt d', 'Same a',
        ]),
        ('Times by a negative factor', [
            'New a 250 USD', 'Times b a -3', 'Fmt b', 'Times c b -1',
            'Fmt c', 'Eq c a', 'Eq c a',
        ]),
        ('Times chains without drifting', [
            'New a 3 USD', 'Times b a 7', 'Times c b 11', 'Times d c 13',
            'Fmt b', 'Fmt c', 'Fmt d', 'Amount d',
        ]),
        ('Negate twice comes back', [
            'New a 1234 GBP', 'Neg b a', 'Neg c b', 'Fmt b', 'Fmt c',
            'Eq a c', 'Same a',
        ]),
        ('Negating zero stays zero', [
            'New a 0 USD', 'Neg b a', 'Fmt b', 'Zero b', 'Eq a b',
        ]),
        ('Splitting never loses a cent', [
            'New a 100 USD', 'Split a 3', 'New b 1000 USD', 'Split b 3',
            'New c 1 USD', 'Split c 3',
        ]),
        ('Splitting a clean multiple', [
            'New a 900 USD', 'Split a 3', 'Split a 9', 'Split a 1',
        ]),
        ('Splitting zero', [
            'New a 0 USD', 'Split a 4', 'Split a 1',
        ]),
        ('Splitting a negative amount', [
            'New a -100 USD', 'Split a 3', 'New b -1 EUR', 'Split b 2',
        ]),
        ('Splitting one cent many ways', [
            'New a 1 USD', 'Split a 5', 'New b 2 USD', 'Split b 5',
        ]),
        ('Splitting into more ways than cents', [
            'New a 3 USD', 'Split a 7', 'Split a 3', 'Split a 2',
        ]),
        ('Splitting one way gives the whole amount', [
            'New a 100 USD', 'Split a 1', 'Fmt a',
        ]),
        ('Split leaves the original alone', [
            'New a 100 USD', 'Split a 3', 'Same a', 'Amount a', 'Split a 3',
        ]),
        ('Zero is only true at zero', [
            'New a 0 USD', 'New b 1 USD', 'New c -1 USD', 'Zero a',
            'Zero b', 'Zero c',
        ]),
        ('Compare orders by amount', [
            'New a 100 USD', 'New b 250 USD', 'New c 100 USD',
            'Cmp a b', 'Cmp b a', 'Cmp a c', 'Cmp a a',
        ]),
        ('Compare across zero and negatives', [
            'New a -250 USD', 'New b 0 USD', 'New c 250 USD',
            'Cmp a b', 'Cmp b c', 'Cmp a c', 'Cmp c a', 'Cmp a a',
        ]),
        ('Currency mismatch on every guarded operation', [
            'New u 100 USD', 'New e 100 EUR', 'TryOp plus u e',
            'TryOp minus u e', 'TryOp cmp u e', 'TryOp plus e u',
            'TryOp plus u u',
        ]),
        ('A mismatch is reported in the receiver order', [
            'New u 100 USD', 'New e 100 EUR', 'New g 100 GBP',
            'TryOp plus u e', 'TryOp plus e g', 'TryOp cmp g u',
        ]),
        ('Case does not create a second currency', [
            'New a 100 usd', 'New b 100 USD', 'TryOp plus a b',
            'TryOp cmp a b', 'Eq a b',
        ]),
        ('Times and negate never check the currency', [
            'New a 100 JPY', 'Times b a 3', 'Neg c a', 'Currency b',
            'Currency c', 'Fmt b', 'Fmt c',
        ]),
        ('The constructor refuses a bad currency', [
            'TryNew a 100 usdd', 'TryNew b 100 us', 'TryNew c 100 U5D',
            'TryNew d 100 usd', 'Currency d',
        ]),
        ('Equality is by amount and currency', [
            'New a 100 USD', 'New b 100 USD', 'New c 100 EUR',
            'New d 200 USD', 'Eq a b', 'Eq a c', 'Eq a d', 'Ne a b',
            'Ne a c',
        ]),
        ('Equal to something that is not Money', [
            'New a 100 USD', 'EqOther a', 'New b 0 USD', 'EqOther b',
        ]),
        ('Equal values are the same dictionary key', [
            'New a 100 USD', 'New b 100 USD', 'New c 100 EUR',
            'New d 200 USD', 'Keys a,b', 'Keys a,b,c,d', 'Keys a,a,a',
        ]),
        ('Values built by arithmetic key the same as literals', [
            'New a 250 USD', 'New b 750 USD', 'Plus c a b',
            'New d 1000 USD', 'Eq c d', 'Keys c,d',
        ]),
        ('Writing to an instance is refused', [
            'New a 1234 USD', 'Frozen a', 'Amount a', 'Fmt a',
        ]),
        ('A value survives being used', [
            'New a 500 USD', 'New b 100 USD', 'Plus x a b', 'Minus y a b',
            'Times z a 2', 'Neg w a', 'Split a 3', 'Frozen a', 'Same a',
            'Amount a',
        ]),
        ('Zero in one currency is not zero in another', [
            'New a 0 USD', 'New b 0 EUR', 'Eq a b', 'Keys a,b',
            'TryOp cmp a b',
        ]),
    ]


def fuzz(rng, count):
    made = []
    for index in range(count):
        code = rng.choice(CODES)
        names = []
        lines = []
        for slot in range(rng.randint(2, 4)):
            name = 'v%d' % slot
            names.append(name)
            lines.append('New %s %d %s' % (
                name, rng.choice([0, 1, -1, 5, 99, 100, 101, -250, 1234, -9999]), code))
        made_count = 0
        for _step in range(rng.randint(10, 20)):
            roll = rng.random()
            a, b = rng.choice(names), rng.choice(names)
            if roll < 0.20:
                target = 'r%d' % made_count
                made_count += 1
                lines.append('Plus %s %s %s' % (target, a, b))
                names.append(target)
            elif roll < 0.38:
                target = 'r%d' % made_count
                made_count += 1
                lines.append('Minus %s %s %s' % (target, a, b))
                names.append(target)
            elif roll < 0.50:
                target = 'r%d' % made_count
                made_count += 1
                lines.append('Times %s %s %d' % (target, a, rng.choice([-3, -1, 0, 2, 7])))
                names.append(target)
            elif roll < 0.58:
                target = 'r%d' % made_count
                made_count += 1
                lines.append('Neg %s %s' % (target, a))
                names.append(target)
            elif roll < 0.70:
                lines.append('Split %s %d' % (a, rng.randint(1, 6)))
            elif roll < 0.80:
                lines.append('Cmp %s %s' % (a, b))
            elif roll < 0.88:
                lines.append('Eq %s %s' % (a, b))
            elif roll < 0.94:
                lines.append('Fmt %s' % a)
            else:
                lines.append('Zero %s' % a)
        lines.append('Keys ' + ','.join(names[:6]))
        for name in names[:3]:
            lines.append('Fmt %s' % name)
        made.append(('Random arithmetic %d' % (index + 1), lines))

    # Mixed currencies, so the guard fires often.
    for index in range(4):
        lines = []
        names = []
        for slot in range(4):
            name = 'm%d' % slot
            names.append(name)
            lines.append('New %s %d %s' % (name, rng.choice([0, 100, -100, 4321]),
                                           rng.choice(CODES)))
        for _step in range(rng.randint(8, 14)):
            a, b = rng.choice(names), rng.choice(names)
            lines.append('TryOp %s %s %s' % (rng.choice(['plus', 'minus', 'cmp']), a, b))
        for name in names:
            lines.append('Currency %s' % name)
        made.append(('Random currency guard %d' % (index + 1), lines))
    return made


def level_of(lines):
    return 2 if any(line.startswith('Split ') for line in lines) else 1


def cases(rng):
    out = []
    for name, lines in targeted():
        out.append({
            'name': name,
            'level': level_of(lines),
            'sample': name in VISIBLE,
            'input': '\n'.join(lines),
        })
    for name, lines in fuzz(rng, 14):
        out.append({'name': name, 'level': level_of(lines), 'input': '\n'.join(lines)})
    return out
