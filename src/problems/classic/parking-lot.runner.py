lot = None

for _raw in TEST_INPUT.strip().splitlines():
    _parts = _raw.split()
    if not _parts:
        continue
    _cmd = _parts[0]
    if _cmd == 'New':
        lot = ParkingLot(int(_parts[1]), int(_parts[2]), int(_parts[3]))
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
    else:
        raise ValueError('Unknown command: ' + _cmd)
