class AuditTap:
    """A handler written by the judge.

    It inherits from nothing you wrote, it never decides anything, and it has
    to sit anywhere in your chain. If a handler assumes its successor is one of
    your classes, these cases fail.
    """

    def __init__(self, name):
        self.name = name
        self._next = None

    def set_next(self, handler):
        self._next = handler
        return handler

    def handle(self, request):
        request.trail.append(self.name + '*')
        if self._next is None:
            return 'DENIED'
        return self._next.handle(request)


_handlers = {}
_requests = {}

for _raw in TEST_INPUT.strip().splitlines():
    _parts = _raw.split()
    if not _parts:
        continue
    _cmd = _parts[0]
    if _cmd == 'Req':
        _requests[_parts[1]] = ExpenseRequest(
            _parts[1], _parts[2], int(_parts[3]), _parts[4]
        )
    elif _cmd == 'Amount':
        _handlers[_parts[1]] = AmountApprover(_parts[2], int(_parts[3]))
    elif _cmd == 'Compliance':
        _handlers[_parts[1]] = ComplianceCheck(_parts[2], _parts[3].split(','))
    elif _cmd == 'Budget':
        _handlers[_parts[1]] = BudgetPool(_parts[2], int(_parts[3]))
    elif _cmd == 'Tap':
        _handlers[_parts[1]] = AuditTap(_parts[2])
    elif _cmd == 'Link':
        _handlers[_parts[1]].set_next(_handlers[_parts[2]])
    elif _cmd == 'Chain':
        # One expression, so set_next has to return the handler it was given.
        _node = _handlers[_parts[1]]
        for _key in _parts[2:]:
            _node = _node.set_next(_handlers[_key])
    elif _cmd == 'Handle':
        _request = _requests[_parts[2]]
        emit('handle %s %s' % (_parts[2], _handlers[_parts[1]].handle(_request)))
        emit('  trail ' + (' '.join(_request.trail) or '-'))
    elif _cmd == 'Remaining':
        emit('remaining %s %d' % (_parts[1], _handlers[_parts[1]].remaining))
    else:
        raise ValueError('Unknown command: ' + _cmd)
