class CryptoAdapter:
    """A processor written by the judge.

    It inherits from nothing you wrote and it wraps no vendor at all. The
    router has to take it exactly like the other three.
    """

    name = 'crypto'

    def __init__(self):
        self._n = 0
        self._live = set()

    def charge(self, amount_cents, currency):
        if currency.upper() != 'BTC':
            return 'failed currency'
        self._n += 1
        txn = 'cx-%d' % self._n
        self._live.add(txn)
        return 'ok ' + txn

    def refund(self, txn_id):
        if txn_id not in self._live:
            return 'failed unknown'
        self._live.discard(txn_id)
        return 'ok ' + txn_id + '!'


_procs = {}
_routers = {}

for _raw in TEST_INPUT.strip().splitlines():
    _parts = _raw.split()
    if not _parts:
        continue
    _cmd = _parts[0]
    if _cmd == 'Stripe':
        _procs[_parts[1]] = StripeAdapter(StripeApi())
    elif _cmd == 'PayPal':
        _procs[_parts[1]] = PayPalAdapter(PayPalService())
    elif _cmd == 'Bank':
        _procs[_parts[1]] = BankAdapter(LegacyBankGateway())
    elif _cmd == 'Crypto':
        _procs[_parts[1]] = CryptoAdapter()
    elif _cmd == 'Name':
        emit('name %s %s' % (_parts[1], _procs[_parts[1]].name))
    elif _cmd == 'Charge':
        emit('charge %s %s' % (
            _parts[1], _procs[_parts[1]].charge(int(_parts[2]), _parts[3])
        ))
    elif _cmd == 'Refund':
        emit('refund %s %s' % (_parts[1], _procs[_parts[1]].refund(_parts[2])))
    elif _cmd == 'Router':
        _routers[_parts[1]] = PaymentRouter()
    elif _cmd == 'Add':
        _routers[_parts[1]].add(_procs[_parts[2]])
    elif _cmd == 'TryAdd':
        try:
            _routers[_parts[1]].add(_procs[_parts[2]])
            emit('tryadd ok')
        except ValueError as _exc:
            emit('tryadd error %s' % _exc)
    elif _cmd == 'Names':
        emit('names %s' % _routers[_parts[1]].names())
    elif _cmd == 'Pay':
        emit('pay %s' % _routers[_parts[1]].pay(int(_parts[2]), _parts[3]))
    elif _cmd == 'RefundR':
        emit('refundr %s' % _routers[_parts[1]].refund(_parts[2]))
    else:
        raise ValueError('Unknown command: ' + _cmd)
