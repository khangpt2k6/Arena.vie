"""Hidden cases for date-range.

Commands: New h a b | TryNew h a b | Fmt h | Bounds h | Days h | Has h day |
Over a b | Touch a b | Cut r a b | Join r a b | MergeAll a,b,c | Eq a b |
Ne a b | EqOther h | Keys a,b | Frozen h | Same h

Part 2 adds merge_all, so a case that sends a MergeAll line is level 2 and
every other case is level 1. A case's position is its id, so new cases go at
the end, never in the middle.
"""

VISIBLE = {
    'Bounds and length read back',
    'Contains is half open at both ends',
    'The constructor refuses an empty range',
    'Touching is not overlapping',
    'Union across a gap reports nothing',
    'A range inside another',
    'Merging folds overlapping and touching spans',
    'Merging nested ranges',
    'A range survives being used',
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
        ('A range inside another', [
            'New big 1 20', 'New small 5 10', 'Over big small',
            'Over small big', 'Cut r big small', 'Eq r small',
            'Join j big small', 'Eq j big',
        ]),
        ('Sharing an edge day is an overlap', [
            'New a 1 10', 'New b 1 10', 'New c 1 5', 'New d 5 10',
            'Over a b', 'Over a c', 'Over a d', 'Over c d', 'Touch c d',
            'Cut r a c', 'Cut s a d', 'Cut t c d',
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
        ('Union is the same either way', [
            'New a 1 6', 'New b 4 9', 'Join x a b', 'Join y b a', 'Eq x y',
            'Days x', 'Fmt x',
        ]),
        ('Touching works in both directions', [
            'New a 5 10', 'New low 1 5', 'New high 10 15', 'Touch a low',
            'Touch low a', 'Touch a high', 'Touch high a', 'Touch low high',
            'Join r low a', 'Join s a high', 'Same a',
        ]),
        ('Intersect when one range hangs off an end', [
            'New a 5 10', 'New low 1 7', 'New high 8 20', 'Cut r a low',
            'Cut s a high', 'Days r', 'Days s', 'Has r 7', 'Has s 8',
        ]),
        ('Two one day ranges', [
            'New a 5 6', 'New same 5 6', 'New next 6 7', 'Over a same',
            'Cut r a same', 'Eq r a', 'Over a next', 'Touch a next',
            'Join j a next', 'Days j',
        ]),
        ('Results are new ranges with their own bounds', [
            'New a 3 8', 'New b 6 12', 'Cut c a b', 'Bounds c', 'Days c',
            'Join d a b', 'Bounds d', 'Days d', 'Same a', 'Same b',
        ]),
        ('Joining neighbours one by one', [
            'New a 0 3', 'New b 3 6', 'New c 6 9', 'Join ab a b',
            'Join abc ab c', 'Days abc', 'Touch a c', 'Join x a c',
        ]),
        ('Negative ranges overlap and join', [
            'New a -10 -4', 'New b -6 0', 'New c 0 3', 'Over a b',
            'Cut r a b', 'Join s a b', 'Touch b c', 'Join t b c',
            'Over a c', 'Join u a c',
        ]),
        ('Neighbours touch and join', [
            'New a 1 5', 'New b 5 9', 'Touch a b', 'Touch b a', 'Over a b',
            'Join r a b', 'Days r', 'Cut x a b',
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
            'Over a b', 'Touch a b', 'Frozen a', 'Same a', 'Bounds a',
        ]),
        ('A long span and a short one', [
            'New long -1000 1000', 'New short 0 1', 'Days long',
            'Over long short', 'Has long 999', 'Cut r long short',
            'Join j long short', 'Eq j long',
        ]),
    ]


def more_merges():
    """Added with Part 2. They come after the fuzz runs so no id moves."""
    return [
        ('Merging the same range many times', [
            'New a 2 5', 'New b 2 5', 'New c 5 6', 'MergeAll a,b,a,b',
            'MergeAll c,a,b', 'Keys a,b,c',
        ]),
        ('One wide range swallows the small ones', [
            'New a 3 4', 'New b 6 7', 'New c 9 10', 'New all 0 20',
            'MergeAll a,b,c,all', 'MergeAll all,c,b,a',
        ]),
    ]


def fuzz(rng, count, merge):
    """Random runs. Part 1 runs never merge, Part 2 runs end with a merge."""
    made = []
    bounds = [-12, -5, -1, 0, 1, 2, 3, 5, 7, 8, 11, 14, 20]
    for index in range(count):
        names = []
        lines = []
        for slot in range(rng.randint(4, 7) if merge else rng.randint(3, 5)):
            start = rng.choice(bounds)
            end = start + rng.choice([1, 1, 2, 3, 5, 9])
            name = 'r%d' % slot
            names.append(name)
            lines.append('New %s %d %d' % (name, start, end))
        built = 0
        for _step in range(rng.randint(12, 22)):
            roll = rng.random()
            a, b = rng.choice(names), rng.choice(names)
            if roll < 0.18:
                lines.append('Over %s %s' % (a, b))
            elif roll < 0.32:
                lines.append('Touch %s %s' % (a, b))
            elif roll < 0.50:
                lines.append('Cut c%d %s %s' % (built, a, b))
                built += 1
            elif roll < 0.68:
                lines.append('Join u%d %s %s' % (built, a, b))
                built += 1
            elif roll < 0.80:
                lines.append('Has %s %d' % (a, rng.choice(bounds)))
            elif roll < 0.90:
                lines.append('Eq %s %s' % (a, b))
            else:
                lines.append('Days %s' % a)
        if merge:
            shuffled = names[:]
            rng.shuffle(shuffled)
            lines.append('MergeAll ' + ','.join(names))
            lines.append('MergeAll ' + ','.join(shuffled))
        lines.append('Keys ' + ','.join(names))
        title = 'Random merge %d' if merge else 'Random interval algebra %d'
        made.append((title % (index + 1), lines))
    return made


def level_of(lines):
    return 2 if any(line.startswith('MergeAll ') for line in lines) else 1


def cases(rng):
    out = []
    runs = targeted() + fuzz(rng, 7, False) + fuzz(rng, 7, True) + more_merges()
    for name, lines in runs:
        out.append({
            'name': name,
            'level': level_of(lines),
            'sample': name in VISIBLE,
            'input': '\n'.join(lines),
        })
    return out
