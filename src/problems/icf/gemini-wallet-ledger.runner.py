import zlib as _zlib

ledger = Ledger()

_rng_state = [0]


def _rand(n):
    """Deterministic draw in [0, n). Same numbers on every Python, every run."""
    _rng_state[0] = (_rng_state[0] * 1103515245 + 12345) % 2147483648
    return (_rng_state[0] >> 8) % n


def _amount(whole):
    """A positive amount string with up to 8 decimals, sometimes padded with zeros."""
    digits = (0, 0, 1, 2, 2, 3, 5, 8)[_rand(8)]
    value = 1 + _rand(whole * 10 ** digits)
    text = str(value // 10 ** digits)
    if digits:
        text += '.' + str(value % 10 ** digits).zfill(digits)
    if _rand(100) < 15:
        text = _pad(text)
    return text


def _pad(text):
    """The same amount spelled with extra trailing zeros."""
    if '.' not in text:
        return text + '.' + '0' * (1 + _rand(8))
    places = len(text.split('.')[1])
    return text + '0' * (1 + _rand(8 - places)) if places < 8 else text


def _perf(mode, ops, count):
    """Perf <plain|holds> <ops> <addresses>: a seeded workload, one summary line.

    plain uses only mint, transfer and balance, with every txid unique.
    holds adds retries, reused txids, holds, settles, releases and available.
    The digest is a CRC of every string the ledger returned, in order.
    """
    _rng_state[0] = 5150
    prefix = 'w' if mode == 'holds' else 'acct'
    names = ['%s%d' % (prefix, i) for i in range(count)]
    seed = '5000' if mode == 'holds' else '2000'
    tally = {}
    digest = 0
    keyed = []
    holds = []
    for i, name in enumerate(names):
        ledger.mint('seed%d' % i, name, seed)
    for k in range(1, ops + 1):
        roll = _rand(100)
        txid = 'b%d' % k
        if mode == 'holds' and keyed and roll < 10:
            method, args = keyed[_rand(len(keyed))]
            if _rand(10) < 4:
                args = args[:-1] + (_pad(args[-1]),)
            out = getattr(ledger, method)(*args)
        elif mode == 'holds' and keyed and roll < 13:
            method, args = keyed[_rand(len(keyed))]
            out = getattr(ledger, method)(*(args[:-1] + (_amount(1000),)))
        elif roll < (30 if mode == 'holds' else 25):
            args = (txid, names[_rand(count)], _amount((10, 100)[_rand(2)]))
            keyed.append(('mint', args))
            out = ledger.mint(*args)
        elif roll < (55 if mode == 'holds' else 75):
            frm, to = names[_rand(count)], names[_rand(count)]
            if frm == to and _rand(10) < 8:
                to = names[_rand(count)]
            args = (txid, frm, to, _amount((5, 50, 500)[_rand(3)]))
            keyed.append(('transfer', args))
            out = ledger.transfer(*args)
        elif mode == 'holds' and roll < 72:
            args = (txid, names[_rand(count)], _amount((5, 50, 200)[_rand(3)]))
            keyed.append(('hold', args))
            holds.append(txid)
            out = ledger.hold(*args)
        elif mode == 'holds' and roll < 75:
            if holds and _rand(10) < 9:
                target = holds[_rand(len(holds))]
            else:
                target = 'b%d' % (1 + _rand(k + 3))
            out = ledger.settle(target) if _rand(2) else ledger.release(target)
        elif mode == 'holds' and _rand(2):
            out = ledger.available(names[_rand(count)])
        else:
            out = ledger.balance(names[_rand(count)])
        out = str(out)
        digest = _zlib.crc32(out.encode(), digest)
        if out == 'OK' or out.startswith('ERROR'):
            tally[out] = tally.get(out, 0) + 1
    summary = ' '.join(
        '%s=%d' % (label, tally.get(line, 0))
        for label, line in (
            ('ok', 'OK'),
            ('insufficient', 'ERROR insufficient funds'),
            ('same', 'ERROR same address'),
            ('conflict', 'ERROR txid conflict'),
            ('unknown', 'ERROR unknown hold'),
        )
        if mode == 'holds' or label not in ('conflict', 'unknown')
    )
    emit('perf %s digest=%d' % (summary, digest))


for _raw in TEST_INPUT.strip().splitlines():
    _parts = _raw.split()
    if not _parts:
        continue
    _cmd = _parts[0]
    if _cmd == 'MINT':
        emit('mint %s %s' % (_parts[1], ledger.mint(_parts[1], _parts[2], _parts[3])))
    elif _cmd == 'TRANSFER':
        emit('transfer %s %s' % (
            _parts[1], ledger.transfer(_parts[1], _parts[2], _parts[3], _parts[4])
        ))
    elif _cmd == 'BALANCE':
        emit('balance %s %s' % (_parts[1], ledger.balance(_parts[1])))
    elif _cmd == 'HISTORY':
        _entries = list(ledger.history(_parts[1]))
        for _entry in _entries or ['(none)']:
            emit('history %s %s' % (_parts[1], _entry))
    elif _cmd == 'HOLD':
        emit('hold %s %s' % (_parts[1], ledger.hold(_parts[1], _parts[2], _parts[3])))
    elif _cmd == 'SETTLE':
        emit('settle %s %s' % (_parts[1], ledger.settle(_parts[1])))
    elif _cmd == 'RELEASE':
        emit('release %s %s' % (_parts[1], ledger.release(_parts[1])))
    elif _cmd == 'AVAILABLE':
        emit('available %s %s' % (_parts[1], ledger.available(_parts[1])))
    elif _cmd == 'Perf':
        _perf(_parts[1], int(_parts[2]), int(_parts[3]))
    else:
        raise ValueError('Unknown command: ' + _cmd)
