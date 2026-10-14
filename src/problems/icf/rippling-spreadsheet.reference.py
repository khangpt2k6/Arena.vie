# Each cell keeps the text it was given, parsed once into a constant and the
# cells it reads. A value is computed when someone asks for it, with a memo
# that lives for one getCell call, so a cell read along several paths is
# summed once. Level 3 walks the references before it stores anything.
import re

_REFERENCE = re.compile(r'[A-Z][1-9][0-9]?$')


class _Formula:
    """A raw value, parsed: the sum of its integer terms and the cells it reads."""

    def __init__(self, raw: str):
        self.raw = raw
        self.constant = 0
        self.references = []  # one entry per term, so "=A1+A1" reads A1 twice
        terms = raw[1:].split('+') if raw.startswith('=') else [raw]
        for term in terms:
            if _REFERENCE.match(term):
                self.references.append(term)
            else:
                self.constant += int(term)


class Spreadsheet:

    def __init__(self):
        self._cells = {}  # cell -> _Formula, for cells that are not empty

    # ---- level 1 ----------------------------------------------------------
    def setCell(self, cell: str, value: str) -> bool:
        if value == '':
            self.resetCell(cell)
            return True
        formula = _Formula(value)
        if self._reaches(formula.references, cell):
            return False  # the cell would end up reading itself
        self._cells[cell] = formula
        return True

    def getCell(self, cell: str) -> int:
        return self._value(cell, {})

    def resetCell(self, cell: str) -> None:
        self._cells.pop(cell, None)

    def getRaw(self, cell: str) -> str:
        formula = self._cells.get(cell)
        return formula.raw if formula else ''

    def _value(self, cell, memo):
        """The computed value of cell. An empty cell is 0."""
        if cell not in memo:
            formula = self._cells.get(cell)
            total = 0
            if formula:
                total = formula.constant
                for reference in formula.references:
                    total += self._value(reference, memo)
            memo[cell] = total
        return memo[cell]

    def _reaches(self, starts, target):
        """Whether target can be reached from any of starts through references.

        The seen set matters: without it a cell read along many paths is
        walked once per path, which grows exponentially.
        """
        stack, seen = list(starts), set()
        while stack:
            cell = stack.pop()
            if cell == target:
                return True
            if cell in seen:
                continue
            seen.add(cell)
            formula = self._cells.get(cell)
            if formula:
                stack.extend(formula.references)
        return False
