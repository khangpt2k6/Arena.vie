machine = None

for _raw in TEST_INPUT.strip().splitlines():
    _parts = _raw.split()
    if not _parts:
        continue
    _cmd = _parts[0]
    if _cmd == 'New':
        machine = VendingMachine()
    elif _cmd == 'Restock':
        print(machine.restock(_parts[1], int(_parts[2]), int(_parts[3])))
    elif _cmd == 'Coin':
        print(machine.insert_coin(int(_parts[1])))
    elif _cmd == 'Select':
        print(machine.select(_parts[1]))
    elif _cmd == 'Dispense':
        print(machine.dispense())
    elif _cmd == 'Refund':
        print(machine.refund())
    elif _cmd == 'State':
        print('state %s' % machine.state_name())
    elif _cmd == 'Stock':
        print('stock %s %d' % (_parts[1], machine.stock(_parts[1])))
    else:
        raise ValueError('Lenh khong hop le: ' + _cmd)
