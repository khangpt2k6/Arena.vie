class WebhookNotification:
    """A channel written by the judge. It inherits from nothing you wrote."""

    def __init__(self, url):
        self.url = url

    def send(self, recipient, message):
        return "webhook %s -> %s: %s" % (self.url, recipient, message)


def _parse_config(token):
    if token == '-':
        return {}
    config = {}
    for pair in token.split(';'):
        if not pair:
            continue
        key, _, value = pair.partition('=')
        config[key] = value
    return config


factory = None

for _raw in TEST_INPUT.strip().splitlines():
    _parts = _raw.split()
    if not _parts:
        continue
    _cmd = _parts[0]
    if _cmd == 'New':
        factory = default_factory()
    elif _cmd == 'Kinds':
        print('Kinds ' + ','.join(factory.kinds()))
    elif _cmd == 'Unreg':
        factory.unregister(_parts[1])
    elif _cmd == 'RegWebhook':
        _url = _parts[2]
        factory.register(_parts[1], lambda cfg, u=_url: WebhookNotification(cfg.get('url', u)))
    elif _cmd == 'Send':
        _kind, _recipient, _config = _parts[1], _parts[2], _parts[3]
        _message = ' '.join(_parts[4:])
        try:
            print(factory.send(_kind, _recipient, _message, _parse_config(_config)))
        except KeyError:
            print('unknown %s' % _kind)
    elif _cmd == 'Distinct':
        _first = factory.create(_parts[1], {})
        _second = factory.create(_parts[1], {})
        print('Distinct %s %s' % (_parts[1], _first is not _second))
    else:
        raise ValueError('Unknown command: ' + _cmd)
