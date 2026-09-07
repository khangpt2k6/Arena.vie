"""Hidden cases for event-bus.

Commands: New | Rec h | Fail h | Spy h | Unsub h targetLabel |
Resub h topic handler | Sub label topic handler [priority] | Drop label |
DropRaw token | Pub topic payload | Count topic | Topics | Failures | Log h
"""

VISIBLE = {
    'One topic, one handler',
    'Priority decides the order, subscription order breaks ties',
    'The wildcard topic receives every event',
    'A handler unsubscribed during dispatch does not run',
    'A handler subscribing during dispatch misses the current event',
    'A failing handler does not stop the others',
    'Unsubscribe reports whether it removed anything',
    'A handler the judge wrote',
}


def targeted():
    return [
        ('An empty bus delivers nothing', [
            'New', 'Pub news hello', 'Topics', 'Count news', 'Failures',
        ]),
        ('One topic, one handler', [
            'New', 'Rec a', 'Sub s1 news a', 'Pub news hello',
            'Pub news again', 'Log a', 'Topics', 'Count news',
        ]),
        ('Handlers on other topics are not reached', [
            'New', 'Rec a', 'Rec b', 'Sub s1 news a', 'Sub s2 sport b',
            'Pub news hello', 'Log a', 'Log b', 'Topics',
        ]),
        ('Tokens are numbered from one and never reused', [
            'New', 'Rec a', 'Rec b', 'Rec c', 'Sub s1 news a',
            'Sub s2 news b', 'Drop s1', 'Sub s3 news c', 'Count news',
            'Pub news x', 'Log a', 'Log b', 'Log c',
        ]),
        ('Unsubscribe reports whether it removed anything', [
            'New', 'Rec a', 'Sub s1 news a', 'Drop s1', 'Drop s1',
            'DropRaw s99', 'DropRaw nonsense', 'Count news', 'Pub news x',
            'Log a',
        ]),
        ('Priority decides the order, subscription order breaks ties', [
            'New', 'Rec low', 'Rec high', 'Rec mid', 'Rec tie',
            'Sub s1 news low 1', 'Sub s2 news high 10', 'Sub s3 news mid 5',
            'Sub s4 news tie 10', 'Pub news x', 'Log high', 'Log tie',
            'Log mid', 'Log low',
        ]),
        ('Negative priorities sort below zero', [
            'New', 'Rec below', 'Rec zero', 'Rec above',
            'Sub s1 news below -5', 'Sub s2 news zero', 'Sub s3 news above 5',
            'Pub news x', 'Log above', 'Log zero', 'Log below',
        ]),
        ('Equal priority keeps subscription order', [
            'New', 'Rec first', 'Rec second', 'Rec third',
            'Sub s1 news first', 'Sub s2 news second', 'Sub s3 news third',
            'Pub news x', 'Log first', 'Log second', 'Log third',
        ]),
        ('The wildcard topic receives every event', [
            'New', 'Rec all', 'Rec news', 'Sub s1 * all', 'Sub s2 news news',
            'Pub news one', 'Pub sport two', 'Pub weather three',
            'Log all', 'Log news', 'Topics', 'Count *',
        ]),
        ('A wildcard handler sorts by priority with the rest', [
            'New', 'Rec wild', 'Rec exact',
            'Sub s1 * wild 1', 'Sub s2 news exact 5', 'Pub news x',
            'Log exact', 'Log wild',
        ]),
        ('A low priority wildcard runs last', [
            'New', 'Rec wild', 'Rec exact',
            'Sub s1 * wild -1', 'Sub s2 news exact 0', 'Pub news x',
            'Log exact', 'Log wild',
        ]),
        ('A high priority wildcard runs first', [
            'New', 'Rec wild', 'Rec exact',
            'Sub s1 news exact 0', 'Sub s2 * wild 9', 'Pub news x',
            'Log wild', 'Log exact',
        ]),
        ('One handler registered twice receives it twice', [
            'New', 'Rec a', 'Sub s1 news a', 'Sub s2 news a', 'Pub news x',
            'Count news', 'Log a',
        ]),
        ('One handler on both the topic and the wildcard', [
            'New', 'Rec a', 'Sub s1 news a', 'Sub s2 * a', 'Pub news x',
            'Pub sport y', 'Log a', 'Topics',
        ]),
        ('A handler unsubscribed during dispatch does not run', [
            'New', 'Rec victim', 'Sub s1 news victim 1',
            'Unsub killer s1', 'Sub s2 news killer 5', 'Pub news x',
            'Log killer', 'Log victim', 'Count news', 'Pub news y',
            'Log victim',
        ]),
        ('Unsubscribing a handler that already ran changes nothing', [
            'New', 'Rec early', 'Sub s1 news early 9', 'Unsub killer s1',
            'Sub s2 news killer 1', 'Pub news x', 'Log early',
            'Log killer', 'Count news',
        ]),
        ('A handler can unsubscribe itself', [
            # Its own registration is the first one, so its token is s1.
            'New', 'Unsub self s1', 'Sub own news self 5',
            'Rec other', 'Sub b news other 1',
            'Pub news x', 'Log self', 'Log other', 'Count news',
            'Pub news y', 'Log self', 'Log other',
        ]),
        ('A handler subscribing during dispatch misses the current event', [
            'New', 'Rec late', 'Resub adder news late', 'Sub s1 news adder',
            'Pub news first', 'Log adder', 'Log late', 'Count news',
            'Pub news second', 'Log late',
        ]),
        ('Subscribing during dispatch grows the count each publish', [
            'New', 'Rec late', 'Resub adder news late', 'Sub s1 news adder',
            'Count news', 'Pub news one', 'Count news', 'Pub news two',
            'Count news', 'Log late',
        ]),
        ('A failing handler does not stop the others', [
            'New', 'Rec before', 'Fail bad', 'Rec after',
            'Sub s1 news before 9', 'Sub s2 news bad 5',
            'Sub s3 news after 1', 'Pub news x', 'Log before', 'Log bad',
            'Log after', 'Failures',
        ]),
        ('Failures accumulate and never reset', [
            'New', 'Fail bad', 'Sub s1 news bad', 'Failures', 'Pub news x',
            'Failures', 'Pub news y', 'Failures', 'Pub other z',
            'Failures', 'Log bad',
        ]),
        ('Two failing handlers in one dispatch', [
            'New', 'Fail one', 'Fail two', 'Rec good',
            'Sub s1 news one 5', 'Sub s2 news two 3', 'Sub s3 news good 1',
            'Pub news x', 'Failures', 'Log good',
        ]),
        ('A failing handler still counts as having run', [
            'New', 'Fail bad', 'Rec good', 'Sub s1 news bad',
            'Sub s2 news good', 'Pub news x', 'Failures', 'Log bad',
        ]),
        ('A failing wildcard handler', [
            'New', 'Fail bad', 'Rec good', 'Sub s1 * bad 9',
            'Sub s2 news good 1', 'Pub news x', 'Pub sport y', 'Failures',
            'Log good',
        ]),
        ('Topics lists only what still has a handler', [
            'New', 'Rec a', 'Rec b', 'Rec c', 'Topics', 'Sub s1 zebra a',
            'Sub s2 apple b', 'Sub s3 * c', 'Topics', 'Drop s2', 'Topics',
            'Drop s1', 'Drop s3', 'Topics',
        ]),
        ('Count is per exact topic', [
            'New', 'Rec a', 'Rec b', 'Rec c', 'Sub s1 news a',
            'Sub s2 news b', 'Sub s3 * c', 'Count news', 'Count *',
            'Count sport', 'Pub news x', 'Pub sport y',
        ]),
        ('Publishing the wildcard topic itself', [
            'New', 'Rec wild', 'Rec exact', 'Sub s1 * wild',
            'Sub s2 news exact', 'Pub * payload', 'Log wild', 'Log exact',
        ]),
        ('A handler the judge wrote', [
            'New', 'Spy spy', 'Rec mine', 'Sub s1 news spy 5',
            'Sub s2 news mine 1', 'Pub news x', 'Log spy', 'Log mine',
            'Count news',
        ]),
        ('Judge handlers at several priorities', [
            'New', 'Spy high', 'Spy low', 'Rec mid',
            'Sub s1 news high 9', 'Sub s2 news mid 5', 'Sub s3 news low 1',
            'Pub news x', 'Log high', 'Log mid', 'Log low',
        ]),
        ('A judge handler on the wildcard', [
            'New', 'Spy spy', 'Sub s1 * spy', 'Pub news a', 'Pub sport b',
            'Log spy', 'Topics',
        ]),
        ('Unsubscribing a judge handler mid dispatch', [
            'New', 'Spy victim', 'Sub s1 news victim 1', 'Unsub killer s1',
            'Sub s2 news killer 9', 'Pub news x', 'Log victim',
            'Count news',
        ]),
        ('Everything at once', [
            'New', 'Rec plain', 'Fail bad', 'Spy spy', 'Rec wild',
            'Rec late',
            'Sub s1 news plain 5', 'Sub s2 news bad 4', 'Sub s3 news spy 3',
            'Sub s4 * wild 2',
            'Resub adder news late', 'Sub s5 news adder 1',
            'Unsub killer s3', 'Sub s6 news killer 9',
            'Pub news go', 'Log plain', 'Log bad', 'Log spy', 'Log wild',
            'Log adder', 'Log late', 'Failures', 'Count news', 'Topics',
        ]),
        ('Dropping every handler then publishing', [
            'New', 'Rec a', 'Rec b', 'Sub s1 news a', 'Sub s2 * b',
            'Pub news x', 'Drop s1', 'Drop s2', 'Pub news y', 'Topics',
            'Log a', 'Log b',
        ]),
    ]


def fuzz(rng, count):
    made = []
    topics = ['news', 'sport', 'weather', '*']
    payloads = ['a', 'b', 'c']
    for index in range(count):
        lines = ['New']
        handlers = []
        for slot in range(rng.randint(2, 5)):
            name = 'h%d' % slot
            kind = rng.choice(['rec', 'rec', 'spy', 'fail'])
            lines.append({'rec': 'Rec %s', 'spy': 'Spy %s', 'fail': 'Fail %s'}[kind] % name)
            handlers.append(name)
        labels = []
        for slot, name in enumerate(handlers):
            label = 't%d' % slot
            labels.append(label)
            lines.append('Sub %s %s %s %d' % (
                label, rng.choice(topics), name, rng.choice([-2, 0, 0, 1, 5, 9])))
        for _step in range(rng.randint(8, 16)):
            roll = rng.random()
            if roll < 0.50:
                lines.append('Pub %s %s' % (
                    rng.choice(topics[:-1]), rng.choice(payloads)))
            elif roll < 0.66 and labels:
                lines.append('Drop %s' % rng.choice(labels))
            elif roll < 0.78:
                lines.append('Count %s' % rng.choice(topics))
            elif roll < 0.88:
                lines.append('Topics')
            else:
                lines.append('Failures')
        for name in handlers:
            lines.append('Log %s' % name)
        lines.extend(['Topics', 'Failures'])
        made.append(('Random traffic %d' % (index + 1), lines))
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
    for name, lines in fuzz(rng, 18):
        out.append({'name': name, 'level': 1, 'input': '\n'.join(lines)})
    return out
