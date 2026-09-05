def show(value):
    if value is None:
        return 'none'
    if value is True:
        return 'true'
    if value is False:
        return 'false'
    if isinstance(value, list):
        return ' '.join(str(item) for item in value) or '-'
    return str(value)


bank = None

for _raw in TEST_INPUT.strip().splitlines():
    _parts = _raw.split()
    if not _parts:
        continue
    _cmd = _parts[0]
    if _cmd == 'New':
        bank = Bank()
    elif _cmd == 'Create':
        emit('create %s %s' % (
            _parts[2], show(bank.create_account(int(_parts[1]), _parts[2]))
        ))
    elif _cmd == 'Deposit':
        emit('deposit %s %s' % (
            _parts[2], show(bank.deposit(int(_parts[1]), _parts[2], int(_parts[3])))
        ))
    elif _cmd == 'Transfer':
        emit('transfer %s %s' % (
            _parts[2],
            show(bank.transfer(int(_parts[1]), _parts[2], _parts[3], int(_parts[4]))),
        ))
    elif _cmd == 'Top':
        emit('top %s' % show(bank.top_spenders(int(_parts[1]), int(_parts[2]))))
    elif _cmd == 'Pay':
        emit('pay %s %s' % (
            _parts[2], show(bank.pay(int(_parts[1]), _parts[2], int(_parts[3])))
        ))
    elif _cmd == 'Status':
        emit('status %s %s' % (
            _parts[3],
            show(bank.get_payment_status(int(_parts[1]), _parts[2], _parts[3])),
        ))
    elif _cmd == 'Merge':
        emit('merge %s %s %s' % (
            _parts[2], _parts[3],
            show(bank.merge_accounts(int(_parts[1]), _parts[2], _parts[3])),
        ))
    elif _cmd == 'Balance':
        emit('balance %s %s %s' % (
            _parts[2], _parts[3],
            show(bank.get_balance(int(_parts[1]), _parts[2], int(_parts[3]))),
        ))
    else:
        raise ValueError('Unknown command: ' + _cmd)
