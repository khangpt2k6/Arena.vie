import json as _json


class ModelDown(Exception):
    """Raised by the judge's model client when a scripted reply is an outage."""


class ModelClient:
    """Written by the judge. Replies come from the test script, in order.

    Every call writes what the model was shown to the judged output: how many
    messages, and the last one. That is how the transcript format is checked
    without judging any prompt wording. Asking for a reply the script does not
    have raises.
    """

    def __init__(self):
        self._replies = []

    def add(self, reply):
        self._replies.append(reply)

    def complete(self, messages):
        if not self._replies:
            raise RuntimeError('no scripted reply left')
        last = messages[-1]
        emit('model sees %d messages, last %s: %s' % (len(messages), last['role'], last['content']))
        reply = self._replies.pop(0)
        if reply is ModelDown:
            raise ModelDown('model unavailable')
        return reply


def _log_tool(name, args):
    emit('tool %s %s' % (name, _json.dumps(args, sort_keys=True)))


class AddTool:
    """Written by the judge. Returns an int, not a str."""

    name = 'add'

    def run(self, args):
        _log_tool(self.name, args)
        if 'a' not in args or 'b' not in args:
            raise ValueError('add needs a and b')
        return args['a'] + args['b']


class WeatherTool:
    """Written by the judge. Raises for a city it has no data for."""

    name = 'weather'
    _REPORTS = {'Paris': '18C, sunny', 'Hanoi': '31C, humid'}

    def run(self, args):
        _log_tool(self.name, args)
        city = args.get('city')
        if city not in self._REPORTS:
            raise LookupError('no weather for %s' % city)
        return self._REPORTS[city]


class ClockTool:
    """Written by the judge. Takes no arguments."""

    name = 'clock'

    def run(self, args):
        _log_tool(self.name, args)
        return '09:30'


_TOOLS = {'add': AddTool, 'weather': WeatherTool, 'clock': ClockTool}

_model = ModelClient()
_agent = None

for _raw in TEST_INPUT.strip().splitlines():
    _parts = _raw.split(None, 1)
    if not _parts:
        continue
    _cmd = _parts[0]
    _rest = _parts[1] if len(_parts) > 1 else ''
    if _cmd == 'New':
        _steps, _names = _rest.split()
        _agent = Agent(_model, [_TOOLS[_name]() for _name in _names.split(',')], int(_steps))
    elif _cmd == 'Reply':
        _model.add(ModelDown if _rest == '!down' else _rest)
    elif _cmd == 'Ask':
        emit('answer ' + _agent.run(_rest))
    else:
        raise ValueError('Unknown command: ' + _cmd)
