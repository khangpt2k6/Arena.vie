lot = None

for _raw in TEST_INPUT.strip().splitlines():
    _parts = _raw.split()
    if not _parts:
        continue
    _cmd = _parts[0]
    if _cmd == 'New':
        lot = ParkingLot(int(_parts[1]), int(_parts[2]), int(_parts[3]))
    elif _cmd == 'Floor':
        emit('floor %s' % lot.add_floor(int(_parts[1]), int(_parts[2]), int(_parts[3])))
    elif _cmd == 'Park':
        emit('park %s %s' % (_parts[1], lot.park(_parts[1], _parts[2])))
    elif _cmd == 'Leave':
        emit('leave %s %s' % (_parts[1], lot.leave(_parts[1], int(_parts[2]))))
    elif _cmd == 'Find':
        emit('find %s %s' % (_parts[1], lot.find(_parts[1])))
    elif _cmd == 'Avail':
        emit('avail %s %d' % (_parts[1], lot.available(_parts[1])))
    elif _cmd == 'Occ':
        emit('occ ' + lot.occupancy())
    elif _cmd == 'Perf':
        # Perf <rounds> <size>: park and release the same slot over and over.
        # One summary line instead of one per operation, so a case can run tens
        # of thousands of calls without a test file full of expected output.
        _rounds = int(_parts[1])
        _size = _parts[2]
        _fees = 0
        _refused = 0
        for _i in range(_rounds):
            _plate = 'p%d' % _i
            _label = lot.park(_plate, _size)
            if _label in ('full', 'already parked'):
                _refused += 1
                continue
            _fees += int(lot.leave(_plate, 1).split()[1])
        emit('perf %s fees=%d refused=%d avail=%d' % (
            _size, _fees, _refused, lot.available(_size)))
    elif _cmd == 'Fill':
        # Fill <count> <size>: park many vehicles and keep them parked.
        _count = int(_parts[1])
        _size = _parts[2]
        _taken = 0
        for _i in range(_count):
            if lot.park('f%s%d' % (_size[0], _i), _size) not in ('full', 'already parked'):
                _taken += 1
        emit('fill %s taken=%d' % (_size, _taken))
    else:
        raise ValueError('Unknown command: ' + _cmd)
