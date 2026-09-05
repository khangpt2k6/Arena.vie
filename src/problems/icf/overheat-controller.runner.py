controller = None
for _raw in TEST_INPUT.strip().splitlines():
    _parts = _raw.split()
    if not _parts:
        continue
    _cmd = _parts[0]
    if _cmd == 'Init':
        controller = Controller(float(_parts[1]), float(_parts[2]), _parts[3:])
    elif _cmd == 'SetCoreLoad':
        controller.set_core_load(float(_parts[1]), _parts[2], float(_parts[3]))
    elif _cmd == 'Tick':
        print('Tick=' + repr(controller.tick(float(_parts[1]))))
    elif _cmd == 'GetTemp':
        print('Temp=%s=%.3f' % (_parts[1], controller.get_core_temperature(_parts[1])))
    elif _cmd == 'GetStatus':
        print('Status=%s=%s' % (_parts[1], controller.get_core_status(_parts[1])))
    else:
        raise ValueError('Lenh khong hop le: ' + _cmd)
