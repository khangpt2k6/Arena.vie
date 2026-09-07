"""Hidden cases for date-range.

Commands: New h a b | TryNew h a b | Fmt h | Bounds h | Days h | Has h day |
Covers a b | Over a b | Touch a b | Cut r a b | Join r a b | Minus a b |
Shift r a n | TryShift h n | MergeAll a,b,c | Eq a b | Ne a b | EqOther h |
Keys a,b | Frozen h | Same h
"""

VISIBLE = {
    'Bounds and length read back',
    'Contains is half open at both ends',
    'The constructor refuses an empty range',
    'Touching is not overlapping',
    'Covers is one sided',
    'Union across a gap reports nothing',
    'Difference gives zero, one or two pieces',
    'Merging folds overlapping and touching spans',
    'A range survives being used',
    'Shift refuses a non whole number',
    'Equality is by both bounds',
    'Equal to something that is not a range',
    'Equal ranges are the same dictionary key',
}


def targeted():
    return [
        ('Bounds and length read back', [
            'New a 3 7', 'Bounds a', 'Days a', 'Fmt a',
        ]),
        ('A one day range', [
            'New a 5 6', 'Days a', 'Has a 4', 'Has a 5', 'Has a 6', 'Fmt a',
        ]),
        ('Contains is half open at both ends', [
            'New a 3 7', 'Has a 2', 'Has a 3', 'Has a 6', 'Has a 7',
            'Has a 8',
        ]),
        ('Negative days are ordinary', [
            'New a -10 -3', 'Bounds a', 'Days a', 'Has a -10', 'Has a -4',
            'Has a -3', 'Fmt a',
        ]),
        ('A range spanning zero', [
            'New a -3 4', 'Days a', 'Has a -3', 'Has a 0', 'Has a 3',
            'Has a 4', 'Fmt a',
        ]),
        ('The constructor refuses an empty range', [
            'TryNew a 5 5', 'TryNew b 5 4', 'TryNew c 0 -1',
            'TryNew d 5 6', 'Fmt d',
        ]),
        ('Touching is not overlapping', [
            'New a 1 4', 'New b 4 9', 'Over a b', 'Over b a', 'Touch a b',
            'Touch b a', 'Cut x a b', 'Join y a b',
        ]),
        ('Overlap by a single day', [
            'New a 1 5', 'New b 4 9', 'Over a b', 'Touch a b', 'Cut x a b',
            'Days x',
        ]),
        ('A gap between two ranges', [
            'New a 1 3', 'New b 8 9', 'Over a b', 'Touch a b', 'Cut x a b',
            'Join y a b',
        ]),
        ('Union across a gap reports nothing', [
            'New a 1 3', 'New b 5 7', 'Join r a b', 'Join r b a',
            'New c 3 5', 'Join r a c', 'Join r c b',
        ]),
        ('Covers is one sided', [
            'New big 1 20', 'New small 5 10', 'Covers big small',
            'Covers small big', 'Covers big big', 'Over big small',
        ]),
        ('Covers at the exact edges', [
            'New a 1 10', 'New b 1 10', 'New c 1 5', 'New d 5 10',
            'Covers a b', 'Covers a c', 'Covers a d', 'Covers c a',
        ]),
        ('Intersect and union across every arrangement', [
            'New a 5 10',
            'New before 1 3', 'New touchlow 1 5', 'New low 1 7',
            'New inside 6 8', 'New high 8 15', 'New touchhigh 10 15',
            'New after 12 20', 'New over 1 20',
            'Cut r a before', 'Cut r a touchlow', 'Cut r a low',
            'Cut r a inside', 'Cut r a high', 'Cut r a touchhigh',
            'Cut r a after', 'Cut r a over',
            'Join r a touchlow', 'Join r a low', 'Join r a inside',
            'Join r a touchhigh', 'Join r a over',
        ]),
        ('Intersect with itself', [
            'New a 3 8', 'Cut r a a', 'Eq r a', 'Join s a a', 'Eq s a',
            'Same a',
        ]),
        ('Intersect is symmetric', [
            'New a 2 9', 'New b 5 14', 'Cut x a b', 'Cut y b a', 'Eq x y',
            'Fmt x',
        ]),
        ('Difference gives zero, one or two pieces', [
            'New a 1 10', 'New middle 4 6', 'New head 1 4', 'New tail 6 10',
            'New whole 1 10', 'New wider 0 20', 'New away 20 30',
            'Minus a middle', 'Minus a head', 'Minus a tail',
            'Minus a whole', 'Minus a wider', 'Minus a away',
        ]),
        ('Difference against a touching range', [
            'New a 5 10', 'New low 1 5', 'New high 10 15', 'Minus a low',
            'Minus a high', 'Same a',
        ]),
        ('Difference when the cut hangs off one end', [
            'New a 5 10', 'New low 1 7', 'New high 8 20', 'Minus a low',
            'Minus a high',
        ]),
        ('Difference of a one day range', [
            'New a 5 6', 'New same 5 6', 'New other 6 7', 'Minus a same',
            'Minus a other',
        ]),
        ('Shift keeps the length', [
            'New a 3 8', 'Days a', 'Shift b a 10', 'Bounds b', 'Days b',
            'Shift c a -10', 'Bounds c', 'Days c', 'Same a',
        ]),
        ('Shift by zero is an equal range', [
            'New a 3 8', 'Shift b a 0', 'Eq a b', 'Fmt b', 'Same a',
        ]),
        ('Shift refuses a non whole number', [
            'New a 3 8', 'TryShift a 5', 'TryShift a -5', 'Fmt a',
        ]),
        ('Shifted ranges touch the original', [
            'New a 1 5', 'Shift b a 4', 'Touch a b', 'Over a b',
            'Join r a b', 'Days r',
        ]),
        ('Merging folds overlapping and touching spans', [
            'New a 1 4', 'New b 4 9', 'New c 20 25', 'New d 22 30',
            'New e 40 41', 'MergeAll a,b,c,d,e',
        ]),
        ('Merging an unsorted list', [
            'New a 20 25', 'New b 1 4', 'New c 22 30', 'New d 4 9',
            'MergeAll a,b,c,d', 'MergeAll d,c,b,a',
        ]),
        ('Merging one range', [
            'New a 3 9', 'MergeAll a', 'MergeAll a,a',
        ]),
        ('Merging ranges that all overlap', [
            'New a 1 10', 'New b 2 5', 'New c 3 20', 'New d 15 30',
            'MergeAll a,b,c,d',
        ]),
        ('Merging ranges that never meet', [
            'New a 1 2', 'New b 5 6', 'New c 9 10', 'MergeAll a,b,c',
            'MergeAll c,b,a',
        ]),
        ('Merging nested ranges', [
            'New outer 1 30', 'New inner 5 10', 'New tiny 7 8',
            'MergeAll outer,inner,tiny', 'MergeAll tiny,inner,outer',
        ]),
        ('Merging leaves the inputs alone', [
            'New a 1 4', 'New b 4 9', 'MergeAll a,b', 'Same a', 'Same b',
            'MergeAll a,b',
        ]),
        ('Merging negative and positive spans', [
            'New a -10 -5', 'New b -5 0', 'New c 3 6',
            'MergeAll a,b,c', 'MergeAll c,a,b',
        ]),
        ('Equality is by both bounds', [
            'New a 3 8', 'New b 3 8', 'New c 3 9', 'New d 4 8',
            'Eq a b', 'Eq a c', 'Eq a d', 'Ne a b', 'Ne a c',
        ]),
        ('Equal to something that is not a range', [
            'New a 3 8', 'EqOther a', 'New b -5 -1', 'EqOther b',
        ]),
        ('Equal ranges are the same dictionary key', [
            'New a 3 8', 'New b 3 8', 'New c 3 9', 'Keys a,b',
            'Keys a,b,c', 'Keys a,a,a',
        ]),
        ('Ranges built by operations key the same as literals', [
            'New a 1 10', 'New b 5 20', 'Join j a b', 'New whole 1 20',
            'Eq j whole', 'Keys j,whole', 'Cut c a b', 'New mid 5 10',
            'Eq c mid', 'Keys c,mid',
        ]),
        ('Writing to an instance is refused', [
            'New a 3 8', 'Frozen a', 'Bounds a', 'Fmt a',
        ]),
        ('A range survives being used', [
            'New a 1 10', 'New b 5 20', 'Cut x a b', 'Join y a b',
            'Minus a b', 'Shift z a 3', 'MergeAll a,b', 'Frozen a',
            'Same a', 'Bounds a',
        ]),
        ('A long span and a short one', [
            'New long -1000 1000', 'New short 0 1', 'Days long',
            'Covers long short', 'Cut r long short', 'Minus long short',
            'Join j long short', 'Eq j long',
        ]),
    ]


def fuzz(rng, count):
    made = []
    bounds = [-12, -5, -1, 0, 1, 2, 3, 5, 7, 8, 11, 14, 20]
    for index in range(count):
        names = []
        lines = []
        for slot in range(rng.randint(3, 5)):
            start = rng.choice(bounds)
            end = start + rng.choice([1, 1, 2, 3, 5, 9])
            name = 'r%d' % slot
            names.append(name)
            lines.append('New %s %d %d' % (name, start, end))
        built = 0
        for _step in range(rng.randint(12, 22)):
            roll = rng.random()
            a, b = rng.choice(names), rng.choice(names)
            if roll < 0.14:
                lines.append('Over %s %s' % (a, b))
            elif roll < 0.24:
                lines.append('Touch %s %s' % (a, b))
            elif roll < 0.34:
                lines.append('Covers %s %s' % (a, b))
            elif roll < 0.46:
                target = 'c%d' % built
                built += 1
                lines.append('Cut %s %s %s' % (target, a, b))
            elif roll < 0.58:
                target = 'u%d' % built
                built += 1
                lines.append('Join %s %s %s' % (target, a, b))
            elif roll < 0.72:
                lines.append('Minus %s %s' % (a, b))
            elif roll < 0.80:
                target = 's%d' % built
                built += 1
                lines.append('Shift %s %s %d' % (target, a, rng.choice([-7, -2, 0, 4, 9])))
                names.append(target)
            elif roll < 0.88:
                lines.append('Has %s %d' % (a, rng.choice(bounds)))
            elif roll < 0.94:
                lines.append('Eq %s %s' % (a, b))
            else:
                lines.append('Days %s' % a)
        lines.append('MergeAll ' + ','.join(names))
        lines.append('Keys ' + ','.join(names))
        made.append(('Random interval algebra %d' % (index + 1), lines))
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
    for name, lines in fuzz(rng, 14):
        out.append({'name': name, 'level': 1, 'input': '\n'.join(lines)})
    return out
