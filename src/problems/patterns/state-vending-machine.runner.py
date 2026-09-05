machine = None

for _raw in TEST_INPUT.strip().splitlines():
    _parts = _raw.split()
    if not _parts:
        continue
    _cmd = _parts[0]
    if _cmd == 'New':
        machine = VendingMachine()
    elif _cmd == 'Restock':
        emit(machine.restock(_parts[1], int(_parts[2]), int(_parts[3])))
    elif _cmd == 'Coin':
        emit(machine.insert_coin(int(_parts[1])))
    elif _cmd == 'Select':
        emit(machine.select(_parts[1]))
    elif _cmd == 'Dispense':
        emit(machine.dispense())
    elif _cmd == 'Refund':
        emit(machine.refund())
    elif _cmd == 'State':
        emit('state %s' % machine.state_name())
    elif _cmd == 'Stock':
        emit('stock %s %d' % (_parts[1], machine.stock(_parts[1])))
    else:
        raise ValueError('Unknown command: ' + _cmd)
