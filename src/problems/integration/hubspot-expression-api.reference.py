DATASET_PATH = '/candidateTest/v3/problem/dataset'


class Number:
    """An integer literal."""

    def __init__(self, value):
        self._value = value

    def evaluate(self, scope):
        return self._value

    def depth(self):
        return 1


class Variable:
    """The value of a name in the dataset's variables, or None if it is missing."""

    def __init__(self, name):
        self._name = name

    def evaluate(self, scope):
        return scope.variable(self._name)

    def depth(self):
        return 1


class Ref:
    """The value of another expression, by id.

    A leaf for depth: following it would count another tree's nodes, and on a
    cycle it would never stop.
    """

    def __init__(self, target):
        self._target = target

    def evaluate(self, scope):
        return scope.value_of(self._target)

    def depth(self):
        return 1


def _divide(a, b):
    """Integer division that truncates toward zero. Python's // floors."""
    if b == 0:
        return None
    quotient = abs(a) // abs(b)
    return quotient if (a < 0) == (b < 0) else -quotient


class Operation:
    """An operator applied to its arguments. Any None argument makes it None."""

    APPLY = {
        '+': lambda xs: xs[0] + xs[1],
        '-': lambda xs: xs[0] - xs[1],
        '*': lambda xs: xs[0] * xs[1],
        '/': lambda xs: _divide(xs[0], xs[1]),
        'max': max,
        'min': min,
        'sum': sum,
    }
    BINARY = {'+', '-', '*', '/'}

    def __init__(self, op, args):
        if op not in self.APPLY:
            raise ValueError('unknown op %r' % op)
        if (op in self.BINARY and len(args) != 2) or not args:
            raise ValueError('bad argument count for %r: %d' % (op, len(args)))
        self._op = op
        self._args = args

    def evaluate(self, scope):
        # Every argument is evaluated, with no short circuit, so a ref inside
        # max(null, @c4) is still resolved and memoised.
        values = [arg.evaluate(scope) for arg in self._args]
        if any(value is None for value in values):
            return None
        return self.APPLY[self._op](values)

    def depth(self):
        return 1 + max(arg.depth() for arg in self._args)


class NodeParser:
    """Turns the JSON shape of a node into one of the node classes above."""

    def parse(self, raw):
        kind = raw['type']
        if kind == 'number':
            return Number(int(raw['value']))
        if kind == 'variable':
            return Variable(raw['name'])
        if kind == 'ref':
            return Ref(raw['id'])
        if kind == 'op':
            return Operation(raw['op'], [self.parse(arg) for arg in raw['args']])
        raise ValueError('unknown node type %r' % kind)


class Scope:
    """Every expression's value, computed at most once, with cycle detection.

    Two states per id, not a visited set. An id still on the stack ("visiting")
    that is reached again is on a cycle. An id that finished ("done") is just a
    memo hit, which is what a diamond of refs to one expression looks like.
    """

    def __init__(self, roots, variables):
        self._roots = roots
        self._variables = variables
        self._done = {}
        self._visiting = set()

    def variable(self, name):
        return self._variables.get(name)

    def value_of(self, eid):
        if eid in self._done:
            return self._done[eid]
        if eid in self._visiting or eid not in self._roots:
            return None
        self._visiting.add(eid)
        value = self._roots[eid].evaluate(self)
        self._visiting.discard(eid)
        self._done[eid] = value
        return value


class ExpressionApi:
    """Fetches the dataset once, parses it once, and answers all four parts."""

    def __init__(self, client):
        self._client = client
        self._roots = None
        self._scope = None

    def part1(self) -> dict:
        return self._group('a')

    def part2(self) -> dict:
        return self._group('b')

    def part3(self) -> dict:
        return self._group('c')

    def part4(self) -> list:
        roots = self._load()
        return sorted(roots, key=lambda eid: (-roots[eid].depth(), eid))[:3]

    def _group(self, prefix):
        roots = self._load()
        return {eid: self._scope.value_of(eid) for eid in roots if eid.startswith(prefix)}

    def _load(self):
        if self._roots is None:
            dataset = self._client.get(DATASET_PATH)
            parser = NodeParser()
            self._roots = {raw['id']: parser.parse(raw['root']) for raw in dataset['expressions']}
            self._scope = Scope(self._roots, dataset.get('variables', {}))
        return self._roots
