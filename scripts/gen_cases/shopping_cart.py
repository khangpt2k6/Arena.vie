"""Hidden cases for shopping-cart.

Commands: New | Add sku qty price | TryAdd sku qty price | Rem sku qty |
TryRem sku qty | Qty sku | Count | Sub | Lines | Clear | Bulk n qty price |
Deal sku buy free | Total

Every case here is Part 1 except the deal baskets at the end, which are Part 2.
They are appended last so the Part 1 ids and inputs never move.
"""

SKUS = ['apple', 'bread', 'milk', 'eggs']

VISIBLE = {
    'An empty cart answers everything with nothing',
    'Adding the same sku merges and takes the new price',
    'Adding to a line keeps its place, a new sku goes last',
    'A line removed to zero is gone, not zeroed',
    'Removing more than the cart holds',
    'What add and remove refuse',
    'Subtotal follows the quantities and the prices',
}


def targeted():
    return [
        ('An empty cart answers everything with nothing', [
            'New', 'Count', 'Sub', 'Lines', 'Qty apple', 'Clear', 'Count',
        ]),
        ('One line, read every way', [
            'New', 'Add apple 3 150', 'Qty apple', 'Count', 'Sub', 'Lines',
        ]),
        ('Adding the same sku merges and takes the new price', [
            'New', 'Add apple 2 100', 'Lines', 'Add apple 3 250', 'Qty apple',
            'Lines', 'Sub', 'Count',
        ]),
        ('Adding to a line keeps its place, a new sku goes last', [
            'New', 'Add apple 1 100', 'Add bread 1 200', 'Add milk 1 300',
            'Lines', 'Add apple 5 100', 'Lines', 'Add eggs 1 400', 'Lines',
        ]),
        ('A line removed to zero is gone, not zeroed', [
            'New', 'Add apple 2 100', 'Add bread 1 200', 'Rem apple 2',
            'Lines', 'Qty apple', 'Count', 'Sub',
        ]),
        ('A sku that comes back goes on the end', [
            'New', 'Add apple 1 100', 'Add bread 1 200', 'Add milk 1 300',
            'Rem apple 1', 'Lines', 'Add apple 1 100', 'Lines',
        ]),
        ('Removing more than the cart holds', [
            'New', 'Add apple 3 100', 'Rem apple 99', 'Qty apple', 'Lines',
            'Rem apple 1', 'Count',
        ]),
        ('Removing exactly the whole line', [
            'New', 'Add apple 4 100', 'Rem apple 4', 'Qty apple', 'Lines',
            'Count',
        ]),
        ('Removing a sku the cart never had', [
            'New', 'Add apple 1 100', 'Rem ghost 1', 'Rem ghost 99',
            'Lines', 'Count', 'Sub',
        ]),
        ('Removing one at a time down to nothing', [
            'New', 'Add apple 3 100', 'Rem apple 1', 'Rem apple 1',
            'Rem apple 1', 'Rem apple 1', 'Lines', 'Count',
        ]),
        ('What add and remove refuse', [
            'New', 'TryAdd apple 0 100', 'TryAdd apple -2 100',
            'TryAdd apple 1 -5', 'TryAdd apple 1 0', 'TryRem apple 0',
            'TryRem apple -1', 'Lines', 'Count', 'Sub',
        ]),
        ('A rejected call leaves the cart alone', [
            'New', 'Add apple 2 100', 'TryAdd apple 0 999',
            'TryAdd apple -1 999', 'TryAdd apple 5 -1', 'Qty apple',
            'Lines', 'Sub',
        ]),
        ('A price of zero is allowed', [
            'New', 'Add gift 2 0', 'Sub', 'Count', 'Lines', 'Add gift 1 0',
            'Sub', 'Lines',
        ]),
        ('Subtotal follows the quantities and the prices', [
            'New', 'Add apple 2 150', 'Sub', 'Add bread 1 300', 'Sub',
            'Add apple 1 200', 'Sub', 'Rem bread 1', 'Sub', 'Count',
        ]),
        ('Count and subtotal are different questions', [
            'New', 'Add apple 10 1', 'Add bread 1 1000', 'Count', 'Sub',
            'Lines',
        ]),
        ('Clear reports how many lines it dropped', [
            'New', 'Clear', 'Add apple 1 100', 'Clear', 'Add apple 1 100',
            'Add bread 2 200', 'Add milk 3 300', 'Clear', 'Count', 'Sub',
            'Lines',
        ]),
        ('The cart works again after a clear', [
            'New', 'Add apple 1 100', 'Add bread 1 200', 'Clear',
            'Add milk 5 50', 'Lines', 'Qty apple', 'Qty milk', 'Count',
            'Sub',
        ]),
        ('Repricing to a cheaper price', [
            'New', 'Add apple 4 500', 'Sub', 'Add apple 1 100', 'Sub',
            'Lines',
        ]),
        ('A large quantity on one line', [
            'New', 'Add apple 10000 3', 'Count', 'Sub', 'Lines',
            'Rem apple 9999', 'Count', 'Sub',
        ]),
        ('Many lines in insertion order', [
            'New', 'Bulk 6 2 50', 'Lines', 'Qty s0', 'Qty s5', 'Count',
            'Sub',
        ]),
        ('Removing from the middle of many lines', [
            'New', 'Bulk 5 1 100', 'Rem s2 1', 'Lines', 'Rem s0 1',
            'Lines', 'Count',
        ]),
        ('Reading does not change anything', [
            'New', 'Add apple 2 100', 'Lines', 'Lines', 'Count', 'Count',
            'Sub', 'Sub', 'Qty apple', 'Qty apple', 'Lines',
        ]),
        ('Skus are opaque strings', [
            'New', 'Add SKU-001 1 100', 'Add sku-001 1 200', 'Add 42 1 300',
            'Lines', 'Qty SKU-001', 'Qty sku-001', 'Qty 42', 'Count',
        ]),
        ('One sku hammered up and down', [
            'New', 'Add apple 1 100', 'Add apple 1 100', 'Rem apple 1',
            'Add apple 3 100', 'Rem apple 2', 'Add apple 1 100',
            'Qty apple', 'Lines', 'Count', 'Sub',
        ]),
        ('Every line emptied then refilled', [
            'New', 'Add apple 1 100', 'Add bread 1 200', 'Rem apple 1',
            'Rem bread 1', 'Lines', 'Count', 'Add bread 1 200',
            'Add apple 1 100', 'Lines',
        ]),
        ('Adding a quantity of one repeatedly', [
            'New', 'Add apple 1 10', 'Add apple 1 10', 'Add apple 1 10',
            'Add apple 1 10', 'Qty apple', 'Sub', 'Lines',
        ]),
        ('A cart with one very expensive item', [
            'New', 'Add gold 1 1000000', 'Sub', 'Count', 'Lines',
            'Add gold 1 1000000', 'Sub',
        ]),
        ('Interleaving four skus', [
            'New', 'Add apple 1 100', 'Add bread 2 200', 'Add apple 1 110',
            'Add milk 3 300', 'Add bread 1 220', 'Add eggs 1 400',
            'Lines', 'Count', 'Sub',
        ]),
        ('Clear on an already empty cart', [
            'New', 'Clear', 'Clear', 'Clear', 'Count', 'Lines',
        ]),
        ('Quantity of a sku that was only ever refused', [
            'New', 'TryAdd apple 0 100', 'Qty apple', 'Lines', 'Count',
        ]),
    ]


def fuzz(rng, count):
    made = []
    for index in range(count):
        lines = ['New']
        held = {}
        for _step in range(rng.randint(14, 26)):
            roll = rng.random()
            sku = rng.choice(SKUS)
            if roll < 0.42:
                qty = rng.choice([1, 1, 2, 3, 7])
                price = rng.choice([0, 1, 50, 150, 999])
                lines.append('Add %s %d %d' % (sku, qty, price))
                held[sku] = held.get(sku, 0) + qty
            elif roll < 0.62:
                qty = rng.choice([1, 2, 5, 99])
                lines.append('Rem %s %d' % (sku, qty))
                if sku in held:
                    held[sku] -= qty
                    if held[sku] <= 0:
                        del held[sku]
            elif roll < 0.72:
                lines.append('Qty %s' % rng.choice(SKUS + ['ghost']))
            elif roll < 0.80:
                lines.append('Count')
            elif roll < 0.88:
                lines.append('Sub')
            elif roll < 0.96:
                lines.append('Lines')
            else:
                lines.append('TryAdd %s %d %d' % (
                    sku, rng.choice([0, -1, -9]), rng.choice([-1, 100])))
        lines.extend(['Lines', 'Count', 'Sub'])
        made.append(('Random basket %d' % (index + 1), lines))
    return made


def fuzz_deals(rng, count):
    """Baskets with deals added, replaced and outliving their lines."""
    made = []
    for index in range(count):
        lines = ['New']
        for _step in range(rng.randint(16, 26)):
            roll = rng.random()
            sku = rng.choice(SKUS)
            if roll < 0.18:
                lines.append('Deal %s %d %d' % (sku, rng.choice([1, 2, 3]), rng.choice([1, 1, 2])))
            elif roll < 0.55:
                lines.append('Add %s %d %d' % (
                    sku, rng.choice([1, 2, 3, 4, 7]), rng.choice([0, 50, 150, 999])))
            elif roll < 0.68:
                lines.append('Rem %s %d' % (sku, rng.choice([1, 2, 5, 99])))
            elif roll < 0.90:
                lines.append('Total')
            elif roll < 0.96:
                lines.append('Sub')
            else:
                lines.append('Clear')
        lines.extend(['Lines', 'Sub', 'Total'])
        made.append(('Random basket with deals %d' % (index + 1), lines))
    return made


def cases(rng):
    out = []
    for name, lines in targeted():
        out.append({
            'name': name,
            'level': 1,
            'sample': name in VISIBLE,
            'input': '\n'.join(lines),
        })
    for name, lines in fuzz(rng, 20):
        out.append({'name': name, 'level': 1, 'input': '\n'.join(lines)})

    out.append({
        'name': 'Scale: ten thousand lines',
        'level': 1,
        'perf': True,
        'timeoutMs': 8000,
        'input': '\n'.join([
            'New',
            'Bulk 10000 3 175',
            'Qty s0',
            'Qty s9999',
            'Count',
            'Sub',
            'Clear',
            'Count',
        ]),
    })
    # Part 2. Drawn after everything above, so the Part 1 cases keep their ids.
    for name, lines in fuzz_deals(rng, 4):
        out.append({'name': name, 'level': 2, 'input': '\n'.join(lines)})
    return out
