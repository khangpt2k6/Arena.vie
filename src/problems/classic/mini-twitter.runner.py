_twitter = None

for _raw in TEST_INPUT.strip().splitlines():
    _parts = _raw.split()
    if not _parts:
        continue
    _cmd = _parts[0]
    if _cmd == 'New':
        _twitter = Twitter()
    elif _cmd == 'Post':
        _twitter.post(int(_parts[1]), int(_parts[2]))
    elif _cmd == 'Follow':
        _twitter.follow(int(_parts[1]), int(_parts[2]))
    elif _cmd == 'Unfollow':
        _twitter.unfollow(int(_parts[1]), int(_parts[2]))
    elif _cmd == 'Feed':
        _ids = _twitter.feed(int(_parts[1]))
        emit('feed %s %s' % (_parts[1], ','.join(str(_id) for _id in _ids) or '-'))
    elif _cmd == 'Before':
        # Before <user> <tweet_id>: the next page, older than that tweet.
        _ids = _twitter.feed_before(int(_parts[1]), int(_parts[2]))
        emit('before %s %s %s' % (
            _parts[1], _parts[2], ','.join(str(_id) for _id in _ids) or '-'))
    else:
        raise ValueError('Unknown command: ' + _cmd)
