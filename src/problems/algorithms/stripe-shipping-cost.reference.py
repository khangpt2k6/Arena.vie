class Solution:
    def calculateShipping(self, rates: List[str], destination: str, quantity: int) -> int:
        unit, base, tiers = None, None, []
        found = False
        for row in rates:
            fields = row.split(',')
            if fields[0] != destination:
                continue
            found = True
            if fields[1] == 'unit':
                unit = int(fields[2])
            elif fields[1] == 'base':
                base = (int(fields[2]), int(fields[3]))
            else:
                up_to = None if fields[2] == '*' else int(fields[2])
                tiers.append((up_to, int(fields[3])))

        if not found:
            return -1
        if quantity <= 0:
            return 0
        if unit is not None:
            return unit * quantity

        # Items 1..priced are already paid for. A base row pays for its items at once.
        total, priced = 0, 0
        if base is not None:
            priced, total = base
            if quantity <= priced:
                return total

        lower = 0  # the previous tier's upTo: this tier starts at item lower + 1
        for up_to, price in tiers:
            upper = quantity if up_to is None else min(up_to, quantity)
            first = max(lower, priced)
            if upper > first:
                total += (upper - first) * price
            if up_to is None or up_to >= quantity:
                break
            lower = up_to
        return total
