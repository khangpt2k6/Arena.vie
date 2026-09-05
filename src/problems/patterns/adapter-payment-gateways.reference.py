# ---------------------------------------------------------------------------
# Vendor code. Three SDKs from three companies. You cannot change any of it.
# ---------------------------------------------------------------------------


class StripeApi:
    """Cents as an int, currency lowercase, results as dicts."""

    def __init__(self):
        self._n = 0
        self._charges = {}

    def create_charge(self, amount_in_cents, currency_code):
        if not isinstance(amount_in_cents, int):
            return {'status': 'error', 'message': 'amount must be an integer'}
        if currency_code != str(currency_code).lower():
            return {'status': 'error', 'message': 'currency must be lowercase'}
        if amount_in_cents > 100000:
            return {'status': 'declined', 'message': 'limit exceeded'}
        self._n += 1
        charge_id = 'ch_%d' % self._n
        self._charges[charge_id] = amount_in_cents
        return {'status': 'succeeded', 'id': charge_id}

    def create_refund(self, charge_id):
        if charge_id not in self._charges:
            return {'status': 'error', 'message': 'no such charge'}
        del self._charges[charge_id]
        return {'status': 'succeeded', 'id': 're_' + charge_id}


class PayPalService:
    """Major units as a decimal string, currency uppercase, results as text."""

    def __init__(self):
        self._n = 0
        self._payments = set()

    def make_payment(self, amount_as_text, iso_currency):
        try:
            value = float(amount_as_text)
        except (TypeError, ValueError):
            return 'ERR|bad amount'
        if str(amount_as_text) != '%.2f' % value:
            return 'ERR|bad amount'
        if iso_currency != str(iso_currency).upper():
            return 'ERR|bad currency'
        if value > 500.0:
            return 'ERR|limit exceeded'
        self._n += 1
        reference = 'pp-%d' % self._n
        self._payments.add(reference)
        return 'OK|' + reference

    def cancel_payment(self, payment_ref):
        if payment_ref not in self._payments:
            return 'ERR|unknown payment'
        self._payments.discard(payment_ref)
        return 'OK|' + payment_ref + '-c'


class LegacyBankGateway:
    """One dict in, a status code and a reference out."""

    SUPPORTED = ('USD', 'EUR')

    def __init__(self):
        self._n = 0
        self._refs = {}

    def submit(self, payload):
        if 'amt' not in payload or 'cur' not in payload:
            return (400, '')
        if payload['cur'] not in self.SUPPORTED:
            return (402, '')
        if payload['amt'] <= 0:
            return (400, '')
        self._n += 1
        reference = 'BNK%04d' % self._n
        self._refs[reference] = payload['amt']
        return (201, reference)

    def reverse(self, reference):
        if reference not in self._refs:
            return (404, '')
        del self._refs[reference]
        return (200, reference + 'R')


# ---------------------------------------------------------------------------
# Your code starts here.
# ---------------------------------------------------------------------------


class PaymentProcessor:
    """The one shape the rest of the application is allowed to see."""

    name = ''

    def charge(self, amount_cents: int, currency: str) -> str:
        raise NotImplementedError

    def refund(self, txn_id: str) -> str:
        raise NotImplementedError


class StripeAdapter(PaymentProcessor):
    name = 'stripe'

    def __init__(self, api: StripeApi) -> None:
        self._api = api

    def charge(self, amount_cents: int, currency: str) -> str:
        result = self._api.create_charge(int(amount_cents), currency.lower())
        if result['status'] == 'succeeded':
            return 'ok ' + result['id']
        if result['status'] == 'declined':
            return 'failed limit'
        return 'failed error'

    def refund(self, txn_id: str) -> str:
        result = self._api.create_refund(txn_id)
        if result['status'] == 'succeeded':
            return 'ok ' + result['id']
        return 'failed unknown'


class PayPalAdapter(PaymentProcessor):
    name = 'paypal'

    def __init__(self, service: PayPalService) -> None:
        self._service = service

    def charge(self, amount_cents: int, currency: str) -> str:
        amount = '%.2f' % (int(amount_cents) / 100.0)
        return self._translate(self._service.make_payment(amount, currency.upper()))

    def refund(self, txn_id: str) -> str:
        return self._translate(self._service.cancel_payment(txn_id))

    def _translate(self, response: str) -> str:
        head, _, tail = response.partition('|')
        if head == 'OK':
            return 'ok ' + tail
        if tail == 'limit exceeded':
            return 'failed limit'
        if tail == 'unknown payment':
            return 'failed unknown'
        if tail == 'bad currency':
            return 'failed currency'
        return 'failed error'


class BankAdapter(PaymentProcessor):
    name = 'bank'

    def __init__(self, gateway: LegacyBankGateway) -> None:
        self._gateway = gateway

    def charge(self, amount_cents: int, currency: str) -> str:
        code, reference = self._gateway.submit(
            {'amt': int(amount_cents), 'cur': currency.upper()}
        )
        if code == 201:
            return 'ok ' + reference
        if code == 402:
            return 'failed currency'
        return 'failed error'

    def refund(self, txn_id: str) -> str:
        code, reference = self._gateway.reverse(txn_id)
        if code == 200:
            return 'ok ' + reference
        if code == 404:
            return 'failed unknown'
        return 'failed error'


class PaymentRouter:
    """Knows the interface. It has never heard of a vendor."""

    def __init__(self) -> None:
        self._processors = []
        self._owner = {}

    def add(self, processor) -> None:
        for existing in self._processors:
            if existing.name == processor.name:
                raise ValueError('duplicate processor: ' + processor.name)
        self._processors.append(processor)

    def names(self) -> str:
        return ' '.join(processor.name for processor in self._processors) or '-'

    def pay(self, amount_cents: int, currency: str) -> str:
        for processor in self._processors:
            result = processor.charge(amount_cents, currency)
            if result.startswith('ok '):
                txn = result[3:]
                self._owner[txn] = processor
                return '%s ok %s' % (processor.name, txn)
        return 'declined'

    def refund(self, txn_id: str) -> str:
        processor = self._owner.get(txn_id)
        if processor is None:
            return 'unknown txn'
        return '%s %s' % (processor.name, processor.refund(txn_id))
