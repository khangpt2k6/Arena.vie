"""Hidden cases for transaction-feed.

Commands: New | Load <json> | Balance account | Available account |
Spending YYYY-MM

Everything after "Load " is the JSON payload, on one line. Payloads are built
as Python dicts and dumped, except where a case needs a JSON number written a
particular way (12.500, or more digits than a float holds). num() marks those,
and the marker is swapped for the raw text after dumping.
"""

import json
import re

MARK = re.compile(r'"#num:([^"]*)"')


def num(text):
    """A JSON number written exactly as `text`."""
    return '#num:' + text


def load(accounts=None, transactions=None, **extra):
    document = {}
    if accounts is not None:
        document['accounts'] = accounts
    if transactions is not None:
        document['transactions'] = transactions
    document.update(extra)
    return 'Load ' + MARK.sub(r'\1', json.dumps(document))


def acct(account_id, opening, **extra):
    record = {'account_id': account_id, 'balances': {'opening': opening}}
    record.update(extra)
    return record


def txn(transaction_id, account_id, amount, date='2026-09-10', pending=False,
        category=None, replaces=None, **extra):
    record = {
        'transaction_id': transaction_id,
        'account_id': account_id,
        'amount': amount,
        'date': date,
        'pending': pending,
    }
    if category is not None:
        record['category'] = category
    if replaces is not None:
        record['pending_transaction_id'] = replaces
    record.update(extra)
    return record


def without(record, key):
    trimmed = dict(record)
    del trimmed[key]
    return trimmed


def with_field(record, key, value):
    changed = dict(record)
    changed[key] = value
    return changed


CHK = [acct('chk', '1000.00')]


def amounts():
    return [
        ('Opening balances in every amount form', [
            'New',
            load([acct('a', '1500'), acct('b', 1500), acct('c', '1500.5'),
                  acct('d', num('1500.25')), acct('e', '-20.00'), acct('f', '0.07')]),
            'Balance a', 'Balance b', 'Balance c', 'Balance d', 'Balance e',
            'Balance f',
        ]),
        ('Float traps sum to exact cents', [
            'New',
            load([acct('a', 0)], [
                txn('t1', 'a', num('0.1')), txn('t2', 'a', num('0.2')),
                txn('t3', 'a', num('0.29')), txn('t4', 'a', num('0.57')),
                txn('t5', 'a', num('1.13')), txn('t6', 'a', num('8.2')),
                txn('t7', 'a', '19.99'), txn('t8', 'a', '4.35'),
                txn('t9', 'a', '1.15'), txn('t10', 'a', '0.29'),
            ]),
            'Balance a', 'Spending 2026-09',
        ]),
        ('Huge amounts stay exact', [
            'New',
            load([acct('a', '99999999999999.99'), acct('b', num('123456789012345.67'))], [
                txn('t1', 'a', '90071992547409.93'),
                txn('t2', 'b', num('99999999999999.99')),
            ]),
            'Balance a', 'Balance b', 'Spending 2026-09',
        ]),
        ('Extra zeros after the cents are fine', [
            'New',
            load([acct('a', '100')], [
                txn('t1', 'a', '12.500'), txn('t2', 'a', num('12.500')),
                txn('t3', 'a', '3.10000'), txn('t4', 'a', num('7.0')),
            ]),
            'Balance a',
        ]),
        ('A fraction of a cent is malformed', [
            'New',
            load([acct('a', '100'), acct('b', '1.005')], [
                txn('t1', 'a', '12.345'), txn('t2', 'a', num('12.345')),
                txn('t3', 'a', '0.005'), txn('t4', 'a', num('0.999')),
                txn('t5', 'a', '12.001'), txn('t6', 'a', '1.25'),
            ]),
            'Balance a', 'Balance b',
        ]),
        ('Amount strings must be plain decimals', [
            'New',
            load(CHK, [
                txn('t1', 'chk', '$12.00'), txn('t2', 'chk', '1,200.00'),
                txn('t3', 'chk', ' 12.00'), txn('t4', 'chk', '12.00 '),
                txn('t5', 'chk', '+12.00'), txn('t6', 'chk', '12.'),
                txn('t7', 'chk', '.50'), txn('t8', 'chk', ''),
                txn('t9', 'chk', '-'), txn('t10', 'chk', '--1'),
                txn('t11', 'chk', '1e2'), txn('t12', 'chk', '12a'),
                txn('t13', 'chk', 'NaN'), txn('t14', 'chk', 'Infinity'),
                txn('t15', 'chk', '1_000'), txn('t16', 'chk', '-0.00'),
            ]),
            'Balance chk', 'Spending 2026-09',
        ]),
        ('Amounts of the wrong type are malformed', [
            'New',
            load(CHK, [
                txn('t1', 'chk', True), txn('t2', 'chk', False),
                txn('t3', 'chk', None), txn('t4', 'chk', [12]),
                txn('t5', 'chk', {'value': 12}), txn('t6', 'chk', 0),
            ]),
            'Balance chk', 'Spending 2026-09',
        ]),
        ('Negative amounts are money coming in', [
            'New',
            load([acct('a', '-250.75')], [
                txn('t1', 'a', '-1000.00', category=['payroll']),
                txn('t2', 'a', num('-0.5'), category=['interest']),
            ]),
            'Balance a', 'Available a', 'Spending 2026-09',
        ]),
        ('Zero amounts are recorded', [
            'New',
            load(CHK, [txn('t1', 'chk', '0', category=['fees']),
                       txn('t2', 'chk', 0, category=['fees']),
                       txn('t3', 'chk', '0.00', pending=True)]),
            'Balance chk', 'Available chk', 'Spending 2026-09',
        ]),
    ]


GOOD = txn('ok', 'chk', '1.00')


def records():
    return [
        ('A missing field skips the record', [
            'New',
            load(CHK, [
                without(txn('t1', 'chk', '1.00'), 'transaction_id'),
                without(txn('t2', 'chk', '1.00'), 'account_id'),
                without(txn('t3', 'chk', '1.00'), 'amount'),
                without(txn('t4', 'chk', '1.00'), 'date'),
                without(txn('t5', 'chk', '1.00'), 'pending'),
                txn('t6', 'chk', '1.00'),
            ]),
            'Balance chk',
        ]),
        ('Fields of the wrong type skip the record', [
            'New',
            load(CHK, [
                with_field(GOOD, 'transaction_id', 123),
                with_field(GOOD, 'transaction_id', ''),
                with_field(txn('t1', 'chk', '1.00'), 'account_id', ['chk']),
                with_field(txn('t2', 'chk', '1.00'), 'account_id', 7),
                txn('t3', 'chk', '1.00', date=num('20260903')),
                txn('t4', 'chk', '1.00', date='2026-09-03T10:00:00Z'),
                txn('t5', 'chk', '1.00', date='2026/09/03'),
                txn('t6', 'chk', '1.00', date='2026-9-3'),
                txn('t7', 'chk', '1.00', date='26-09-03'),
                txn('t8', 'chk', '1.00', pending='true'),
                txn('t9', 'chk', '1.00', pending=1),
                txn('t10', 'chk', '1.00', pending=None),
                txn('t11', 'chk', '2.00'),
            ]),
            'Balance chk', 'Available chk',
        ]),
        ('Records that are not objects are skipped', [
            'New',
            load([5, 'x', None, acct('chk', '10.00')],
                 [1, 't1', None, [], txn('t2', 'chk', '1.00')]),
            'Balance chk',
        ]),
        ('Missing or broken lists count as empty', [
            'New',
            load(CHK),
            'Load {}',
            load(transactions=[txn('t1', 'chk', '1.00')]),
            load(accounts={'account_id': 'b'}, transactions='nope'),
            load(accounts=[acct('c', '5.00')], transactions={'t2': txn('t2', 'chk', '1.00')}),
            'Balance chk', 'Balance c',
        ]),
        ('A payload that is not a JSON object changes nothing', [
            'New',
            load(CHK),
            'Load [{"transaction_id": "t1", "account_id": "chk", "amount": "1.00", '
            '"date": "2026-09-10", "pending": false}]',
            'Load "text"', 'Load 42', 'Load null', 'Load',
            'Load {"transactions": [}',
            "Load {'accounts': []}",
            'Balance chk',
        ]),
        ('A broken payload records nothing, even its good parts', [
            'New',
            load([acct('a', '10.00')], [txn('t1', 'a', '1.00')])[:-1],
            'Balance a',
            load([acct('a', '10.00')], [txn('t1', 'a', '1.00')]),
            'Balance a',
        ]),
        ('Unknown fields are ignored', [
            'New',
            load([acct('chk', '10.00', name='Checking', mask='0000', type='depository')], [
                txn('t1', 'chk', '1.00', merchant_name='Cafe', iso_currency_code='USD',
                    location={'city': 'SF', 'lat': num('37.77')}, authorized_date=None),
            ]),
            'Balance chk',
        ]),
    ]


def accounts():
    return [
        ('An account with no transactions', [
            'New', load(CHK), 'Balance chk', 'Available chk', 'Spending 2026-09',
        ]),
        ('Unknown accounts have no balance', [
            'New', 'Balance x', 'Available x', load([acct('a', '1.00')]),
            'Balance b', 'Available b', 'Balance a',
        ]),
        ('Malformed accounts are skipped', [
            'New',
            load([
                {'balances': {'opening': '1.00'}},
                acct('', '1.00'),
                {'account_id': 5, 'balances': {'opening': '1.00'}},
                {'account_id': 'nobal'},
                {'account_id': 'strbal', 'balances': '100'},
                {'account_id': 'noopen', 'balances': {}},
                acct('badopen', 'abc'),
                acct('fracopen', '1.234'),
                acct('ok', '7.00'),
            ], [
                txn('t1', 'nobal', '1.00'), txn('t2', 'badopen', '1.00'),
                txn('t3', 'ok', '1.00'),
            ]),
            'Balance nobal', 'Balance strbal', 'Balance noopen',
            'Balance badopen', 'Balance fracopen', 'Balance ok',
        ]),
        ('An account seen again keeps its first opening balance', [
            'New',
            load([acct('a', '100.00'), acct('a', '999.00')]),
            load([acct('a', '5.00')]),
            'Balance a',
            load([acct('b', 'oops'), acct('b', '20.00')]),
            'Balance b',
        ]),
        ('Account ids are case sensitive', [
            'New',
            load([acct('Chk', '10.00')], [txn('t1', 'chk', '1.00'), txn('t2', 'Chk', '2.00')]),
            'Balance Chk', 'Balance chk',
        ]),
        ('A transaction before its account arrives is skipped', [
            'New',
            load(transactions=[txn('t1', 'sav', '5.00')]),
            load([acct('sav', '50.00')]),
            'Balance sav',
            load(transactions=[txn('t1', 'sav', '5.00')]),
            'Balance sav',
        ]),
        ('Accounts are read first, wherever they sit in the payload', [
            'New',
            'Load {"transactions": [{"transaction_id": "t1", "account_id": "a", '
            '"amount": "2.00", "date": "2026-09-10", "pending": false}], '
            '"accounts": [{"account_id": "a", "balances": {"opening": "10.00"}}]}',
            'Balance a',
        ]),
        ('Balances are kept per account', [
            'New',
            load([acct('a', '100.00'), acct('b', '100.00')], [
                txn('t1', 'a', '10.00'), txn('t2', 'b', '3.00'),
                txn('t3', 'b', '4.00', pending=True),
            ]),
            'Balance a', 'Available a', 'Balance b', 'Available b',
        ]),
    ]


def pending():
    return [
        ('Pending counts toward available, not balance', [
            'New',
            load(CHK, [txn('p1', 'chk', '25.00', pending=True, category=['food']),
                       txn('p2', 'chk', '-5.00', pending=True),
                       txn('t1', 'chk', '10.00', category=['food'])]),
            'Balance chk', 'Available chk', 'Spending 2026-09',
        ]),
        ('A posted transaction can cost less than its pending one', [
            'New',
            load(CHK, [txn('p1', 'chk', '80.00', pending=True)]),
            'Available chk',
            load(transactions=[txn('t1', 'chk', '64.20', replaces='p1')]),
            'Balance chk', 'Available chk',
        ]),
        ('Replacement inside one payload', [
            'New',
            load(CHK, [txn('p1', 'chk', '20.00', pending=True),
                       txn('t1', 'chk', '22.00', replaces='p1')]),
            'Balance chk', 'Available chk',
        ]),
        ('The posted one first, then its pending one', [
            'New',
            load(CHK, [txn('t1', 'chk', '22.00', replaces='p1'),
                       txn('p1', 'chk', '20.00', pending=True)]),
            'Balance chk', 'Available chk',
        ]),
        ('A pending id that never arrived', [
            'New',
            load(CHK, [txn('t1', 'chk', '9.00', replaces='ghost')]),
            'Balance chk',
            load(transactions=[txn('ghost', 'chk', '9.00', pending=True)]),
            'Available chk',
        ]),
        ('pending_transaction_id on a pending transaction is ignored', [
            'New',
            load(CHK, [txn('p1', 'chk', '5.00', pending=True),
                       txn('p2', 'chk', '7.00', pending=True, replaces='p1')]),
            'Balance chk', 'Available chk',
            load(transactions=[txn('t1', 'chk', '5.00', replaces='p1')]),
            'Available chk',
        ]),
        ('Naming a posted transaction removes nothing', [
            'New',
            load(CHK, [txn('t1', 'chk', '5.00'), txn('t2', 'chk', '6.00', replaces='t1')]),
            'Balance chk', 'Available chk',
        ]),
        ('An empty or non-string pending_transaction_id is ignored', [
            'New',
            load(CHK, [txn('p1', 'chk', '5.00', pending=True),
                       txn('t1', 'chk', '1.00', replaces=''),
                       with_field(txn('t2', 'chk', '1.00'), 'pending_transaction_id', None),
                       with_field(txn('t3', 'chk', '1.00'), 'pending_transaction_id', 5),
                       with_field(txn('t4', 'chk', '1.00'), 'pending_transaction_id', ['p1'])]),
            'Balance chk', 'Available chk',
        ]),
        ('A duplicate posted transaction replaces nothing', [
            'New',
            load(CHK, [txn('p1', 'chk', '5.00', pending=True),
                       txn('p2', 'chk', '7.00', pending=True),
                       txn('t1', 'chk', '5.00', replaces='p1')]),
            'Available chk',
            load(transactions=[txn('t1', 'chk', '7.00', replaces='p2')]),
            'Balance chk', 'Available chk',
        ]),
        ('A replaced pending id cannot come back', [
            'New',
            load(CHK, [txn('p1', 'chk', '5.00', pending=True)]),
            load(transactions=[txn('t1', 'chk', '5.00', replaces='p1')]),
            load(transactions=[txn('p1', 'chk', '5.00', pending=True)]),
            load(transactions=[txn('p1', 'chk', '5.00')]),
            'Balance chk', 'Available chk',
        ]),
        ('A malformed posted transaction leaves its pending one alone', [
            'New',
            load(CHK, [txn('p1', 'chk', '5.00', pending=True)]),
            load(transactions=[txn('t1', 'chk', '5.001', replaces='p1')]),
            'Available chk',
            load(transactions=[txn('t1', 'chk', '5.01', replaces='p1')]),
            'Available chk',
        ]),
        ('A replaced pending one moves its spending to the posted date', [
            'New',
            load(CHK, [txn('p1', 'chk', '30.00', date='2026-09-30', pending=True,
                           category=['travel'])]),
            'Spending 2026-09',
            load(transactions=[txn('t1', 'chk', '31.00', date='2026-10-01',
                                   category=['travel'], replaces='p1')]),
            'Spending 2026-09', 'Spending 2026-10',
        ]),
    ]


def duplicates():
    return [
        ('Duplicates inside one payload', [
            'New',
            load(CHK, [txn('t1', 'chk', '1.00'), txn('t1', 'chk', '50.00'),
                       txn('t1', 'chk', '1.00')]),
            'Balance chk',
        ]),
        ('A duplicate with different fields is still a duplicate', [
            'New',
            load([acct('a', '10.00'), acct('b', '10.00')], [txn('t1', 'a', '1.00')]),
            load(transactions=[txn('t1', 'b', '2.00'), txn('t1', 'a', '3.00', pending=True)]),
            'Balance a', 'Available a', 'Balance b',
        ]),
        ('A skipped record leaves no trace', [
            'New',
            load(CHK, [txn('t1', 'chk', 'oops')]),
            load(transactions=[txn('t1', 'chk', '4.00')]),
            'Balance chk',
        ]),
        ('Load counts only what it recorded', [
            'New',
            load(CHK),
            load(transactions=[txn('t1', 'chk', '1.00'), txn('t1', 'chk', '1.00'),
                               txn('t2', 'chk', 'x'), txn('t3', 'nope', '1.00'),
                               txn('p1', 'chk', '1.00', pending=True),
                               txn('t4', 'chk', '1.00', replaces='p1')]),
            load(transactions=[txn('t1', 'chk', '1.00')]),
            'Balance chk',
        ]),
    ]


def spending():
    return [
        ('Spending only counts its month', [
            'New',
            load(CHK, [
                txn('t1', 'chk', '1.00', date='2026-08-31', category=['food']),
                txn('t2', 'chk', '2.00', date='2026-09-01', category=['food']),
                txn('t3', 'chk', '3.00', date='2026-09-30', category=['food']),
                txn('t4', 'chk', '4.00', date='2026-10-01', category=['food']),
                txn('t5', 'chk', '5.00', date='2025-09-15', category=['food']),
            ]),
            'Spending 2026-08', 'Spending 2026-09', 'Spending 2026-10',
            'Spending 2026-11', 'Spending 2025-09',
        ]),
        ('Refunds reduce a category, even below zero', [
            'New',
            load(CHK, [
                txn('t1', 'chk', '10.00', category=['food']),
                txn('t2', 'chk', '-10.00', category=['food']),
                txn('t3', 'chk', '-5.00', category=['travel']),
                txn('t4', 'chk', '3.00', category=['fees']),
            ]),
            'Spending 2026-09', 'Balance chk',
        ]),
        ('Spending adds up across accounts', [
            'New',
            load([acct('a', '0'), acct('b', '0')], [
                txn('t1', 'a', '1.50', category=['food']),
                txn('t2', 'b', '2.25', category=['food']),
                txn('t3', 'b', '4.00', category=['travel']),
            ]),
            'Spending 2026-09',
        ]),
        ('The category is the first label, compared exactly', [
            'New',
            load(CHK, [
                txn('t1', 'chk', '1.00', category=['food', 'groceries']),
                txn('t2', 'chk', '2.00', category=['food', 'restaurants']),
                txn('t3', 'chk', '4.00', category=['Food']),
                txn('t4', 'chk', '8.00', category=['groceries', 'food']),
            ]),
            'Spending 2026-09',
        ]),
        ('Missing or odd categories are uncategorized', [
            'New',
            load(CHK, [
                txn('t1', 'chk', '1.00'),
                with_field(txn('t2', 'chk', '1.00'), 'category', None),
                txn('t3', 'chk', '1.00', category=[]),
                txn('t4', 'chk', '1.00', category='food'),
                txn('t5', 'chk', '1.00', category=['']),
                txn('t6', 'chk', '1.00', category=[5]),
                txn('t7', 'chk', '1.00', category=[None, 'food']),
                txn('t8', 'chk', '1.00', category=['food']),
            ]),
            'Spending 2026-09',
        ]),
        ('A month with nothing posted', [
            'New',
            'Spending 2026-09',
            load(CHK, [txn('p1', 'chk', '5.00', pending=True)]),
            'Spending 2026-09',
        ]),
    ]


def targeted():
    return amounts() + records() + accounts() + pending() + duplicates() + spending()


ACCOUNTS = ['chk', 'sav', 'card']
CATEGORIES = [['food'], ['food', 'coffee'], ['travel'], ['rent'], None, []]
DATES = ['2026-08-31', '2026-09-01', '2026-09-15', '2026-09-30', '2026-10-01']


class FuzzFeed:
    """Builds a random but legal run of payloads, tracking ids as it goes."""

    def __init__(self, rng):
        self.rng = rng
        self.counter = 0
        self.held = []        # (pending id, account) that a posted one may replace
        self.used = []        # every record already sent, for duplicates

    def fresh_id(self, prefix):
        self.counter += 1
        return '%s%d' % (prefix, self.counter)

    def amount(self):
        cents = self.rng.choice([1, 29, 99, 115, 435, 820, 1999, 5000, 12345, -250, -1000])
        text = '%s%d.%02d' % ('-' if cents < 0 else '', abs(cents) // 100, abs(cents) % 100)
        return text if self.rng.random() < 0.6 else num(text)

    def record(self):
        rng = self.rng
        roll = rng.random()
        if roll < 0.12 and self.used:
            return rng.choice(self.used)
        account = rng.choice(ACCOUNTS)
        if roll < 0.3 and self.held:
            pending_id, account = self.held.pop(rng.randrange(len(self.held)))
            made = txn(self.fresh_id('t'), account, self.amount(),
                       date=rng.choice(DATES), replaces=pending_id,
                       category=rng.choice(CATEGORIES))
        elif roll < 0.5:
            made = txn(self.fresh_id('p'), account, self.amount(),
                       date=rng.choice(DATES), pending=True)
            self.held.append((made['transaction_id'], account))
        else:
            made = txn(self.fresh_id('t'), account, self.amount(),
                       date=rng.choice(DATES), category=rng.choice(CATEGORIES))
        if rng.random() < 0.15:
            return self.break_it(made)
        self.used.append(made)
        return made

    def break_it(self, record):
        broken = dict(record)
        roll = self.rng.random()
        if roll < 0.3:
            del broken[self.rng.choice(['amount', 'date', 'pending', 'account_id'])]
        elif roll < 0.6:
            broken['amount'] = self.rng.choice(['12.345', '$3.00', True, None, '1,000'])
        elif roll < 0.8:
            broken['account_id'] = 'nope'
        else:
            broken['date'] = '2026-9-1'
        return broken


def fuzz(rng, count):
    made = []
    for index in range(count):
        feed = FuzzFeed(rng)
        lines = ['New', load([acct('chk', '1000.00'), acct('sav', num('2500.5')),
                              acct('card', '0')])]
        for _round in range(rng.randint(3, 5)):
            batch = [feed.record() for _ in range(rng.randint(2, 6))]
            lines.append(load(transactions=batch))
            for _query in range(rng.randint(1, 3)):
                roll = rng.random()
                who = rng.choice(ACCOUNTS + ['ghost'])
                if roll < 0.4:
                    lines.append('Balance ' + who)
                elif roll < 0.75:
                    lines.append('Available ' + who)
                else:
                    lines.append('Spending ' + rng.choice(['2026-08', '2026-09', '2026-10']))
        lines += ['Balance chk', 'Available card', 'Spending 2026-09']
        made.append(('Random bank feed %d' % (index + 1), lines))
    return made


def cases(rng):
    out = []
    for name, lines in targeted():
        out.append({'name': name, 'level': 1, 'input': '\n'.join(lines)})
    for name, lines in fuzz(rng, 12):
        out.append({'name': name, 'level': 1, 'input': '\n'.join(lines)})
    return out
