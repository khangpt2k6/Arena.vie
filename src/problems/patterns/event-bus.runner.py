class SpyHandler:
    """A handler written by the judge.

    It inherits from nothing you wrote and has exactly a name, an entries list
    and a two argument handle. A bus that expects one of your handler classes
    fails every case using this.
    """

    def __init__(self, name):
        self.name = name
        self.entries = []

    def handle(self, topic, payload):
        self.entries.append('spy:%s:%s' % (topic, payload))


_bus = None
_handlers = {}
_tokens = {}

for _raw in TEST_INPUT.strip().splitlines():
    _parts = _raw.split()
    if not _parts:
        continue
    _cmd = _parts[0]

    if _cmd == 'New':
        _bus = EventBus()
    elif _cmd == 'Rec':
        _handlers[_parts[1]] = Recorder(_parts[1])
    elif _cmd == 'Fail':
        _handlers[_parts[1]] = Failing(_parts[1])
    elif _cmd == 'Spy':
        _handlers[_parts[1]] = SpyHandler(_parts[1])
    elif _cmd == 'Unsub':
        # Unsub <name> <target>: fires bus.unsubscribe mid dispatch. The
        # target is a label from an earlier Sub, or a literal token for the
        # case where a handler cancels its own registration, which cannot
        # exist yet at the moment the handler is built.
        _handlers[_parts[1]] = Unsubscriber(
            _parts[1], _bus, _tokens.get(_parts[2], _parts[2]))
    elif _cmd == 'Resub':
        # Resub <name> <topic> <handler>: subscribes mid dispatch.
        _handlers[_parts[1]] = Resubscriber(
            _parts[1], _bus, _parts[2], _handlers[_parts[3]])
    elif _cmd == 'Sub':
        # Sub <label> <topic> <handler> [priority]
        _priority = int(_parts[4]) if len(_parts) > 4 else 0
        _tokens[_parts[1]] = _bus.subscribe(_parts[2], _handlers[_parts[3]], _priority)
        emit('sub %s %s' % (_parts[1], _tokens[_parts[1]]))
    elif _cmd == 'Drop':
        _result = _bus.unsubscribe(_tokens[_parts[1]])
        emit('drop %s %s' % (_parts[1], 'true' if _result is True else
                             ('false' if _result is False else 'NOT-A-BOOL')))
    elif _cmd == 'DropRaw':
        _result = _bus.unsubscribe(_parts[1])
        emit('dropraw %s %s' % (_parts[1], 'true' if _result is True else
                                ('false' if _result is False else 'NOT-A-BOOL')))
    elif _cmd == 'Pub':
        emit('pub %s %s ran=%d' % (
            _parts[1], _parts[2], _bus.publish(_parts[1], _parts[2])))
    elif _cmd == 'Count':
        emit('count %s %d' % (_parts[1], _bus.count(_parts[1])))
    elif _cmd == 'Topics':
        emit('topics %s' % (','.join(_bus.topics()) or '-'))
    elif _cmd == 'Failures':
        emit('failures %d' % _bus.failures())
    elif _cmd == 'Log':
        _entries = _handlers[_parts[1]].entries
        emit('log %s %d' % (_parts[1], len(_entries)))
        for _entry in _entries:
            emit('  ' + _entry)
    else:
        raise ValueError('Unknown command: ' + _cmd)
