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
        raise NotImplementedError

    def charge(self, amount_cents: int, currency: str) -> str:
        raise NotImplementedError

    def refund(self, txn_id: str) -> str:
        raise NotImplementedError


class PayPalAdapter(PaymentProcessor):
    name = 'paypal'

    def __init__(self, service: PayPalService) -> None:
        raise NotImplementedError

    def charge(self, amount_cents: int, currency: str) -> str:
        raise NotImplementedError

    def refund(self, txn_id: str) -> str:
        raise NotImplementedError


class BankAdapter(PaymentProcessor):
    name = 'bank'

    def __init__(self, gateway: LegacyBankGateway) -> None:
        raise NotImplementedError

    def charge(self, amount_cents: int, currency: str) -> str:
        raise NotImplementedError

    def refund(self, txn_id: str) -> str:
        raise NotImplementedError


class PaymentRouter:
    def __init__(self) -> None:
        raise NotImplementedError

    def add(self, processor) -> None:
        raise NotImplementedError

    def names(self) -> str:
        raise NotImplementedError

    def pay(self, amount_cents: int, currency: str) -> str:
        raise NotImplementedError

    def refund(self, txn_id: str) -> str:
        raise NotImplementedError
