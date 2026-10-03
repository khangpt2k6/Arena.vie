// The runner sits in one block so its own names never clash with yours.
{
  const _CONSOLE = ['log', 'info', 'warn', 'error']
  const _loggers = new Map() // name -> whatever the factory returned
  const _bound = new Map() // name -> what logger.bound() returned
  const _listeners = new Set() // a tiny event emitter for On, Off and Fire

  /**
   * Splits the rest of a line into values. "quoted" is a JSON string, {...}
   * and [...] are JSON, undefined, null, true, false and numbers are what they
   * say, and any other word is a string.
   */
  const _values = (text) =>
    (text.match(/"(?:[^"\\]|\\.)*"|\S+/g) ?? []).map((token) => {
      if (token.startsWith('"') || token.startsWith('{') || token.startsWith('[')) return JSON.parse(token)
      if (token === 'undefined') return undefined
      if (token === 'null') return null
      if (token === 'true' || token === 'false') return token === 'true'
      if (/^-?\d+(\.\d+)?$/.test(token)) return Number(token)
      return token
    })

  /**
   * Runs `call` with console.log, info, warn and error captured, then prints
   * each captured call the way the console would print it. console.debug is
   * left alone for your own debugging.
   */
  const _capture = (call) => {
    const _saved = _CONSOLE.map((method) => console[method])
    const _seen = []
    for (const method of _CONSOLE) console[method] = (...args) => _seen.push([method, args])
    try {
      call()
    } finally {
      _CONSOLE.forEach((method, index) => {
        console[method] = _saved[index]
      })
    }
    for (const [method, args] of _seen) emit(`console.${method}:`, ...args)
    if (_seen.length === 0) emit('silent')
  }

  /** Like _capture, but a TypeError thrown by the call is the expected answer. */
  const _captureOrTypeError = (call) => {
    try {
      _capture(call)
    } catch (error) {
      if (!(error instanceof TypeError)) throw error
      emit('throws TypeError')
    }
  }

  const _get = (name) => {
    if (!_loggers.has(name)) throw new Error(`No logger named ${name} in this test`)
    return _loggers.get(name)
  }
  const _isLogger = (value) => typeof Logger === 'function' && value instanceof Logger
  const _has = (object, key) => Object.prototype.hasOwnProperty.call(object, key)

  for (const _raw of TEST_INPUT.split(/\r?\n/)) {
    const _parts = _raw.trim().split(/\s+/)
    const _cmd = _parts[0]
    if (!_cmd) continue
    const _rest = (count) => _values(_parts.slice(count).join(' '))

    if (_cmd === 'Create') {
      // Create <name> [env]
      const _made = createLogger(_parts[2])
      _loggers.set(_parts[1], _made)
      emit(`create ${_parts[1]} ${typeof _made}`)
    } else if (_cmd === 'Log') {
      // Log <name> <args...>: the level 1 function, called with the args.
      const _log = _get(_parts[1])
      const _args = _rest(2)
      _capture(() => _log(..._args))
    } else if (_cmd === 'Tagged') {
      // Tagged <name> <tag> [env]
      const _made = createTaggedLogger(_parts[2], _parts[3])
      _loggers.set(_parts[1], _made)
      const _methods = _CONSOLE.filter((method) => typeof _made?.[method] === 'function')
      emit(`tagged ${_parts[1]} ${_methods.join(',') || '(no methods)'}`)
    } else if (_cmd === 'Call') {
      // Call <name> <method> <args...>: logger.method(args), with logger as this.
      const _logger = _get(_parts[1])
      const _args = _rest(3)
      _capture(() => _logger[_parts[2]](..._args))
    } else if (_cmd === 'Detach') {
      // Detach <name> <method> <args...>: the method pulled off and called bare.
      const _fn = _get(_parts[1])[_parts[2]]
      const _args = _rest(3)
      _captureOrTypeError(() => _fn(..._args))
    } else if (_cmd === 'New' || _cmd === 'Plain') {
      // New <name> <tag> [env] calls new Logger(...). Plain calls Logger(...)
      // without new, which has to give a Logger all the same.
      let _made
      try {
        _made = _cmd === 'New' ? new Logger(_parts[2], _parts[3]) : Logger(_parts[2], _parts[3])
      } catch (error) {
        if (!(error instanceof TypeError)) throw error
        emit(`${_cmd.toLowerCase()} ${_parts[1]} threw ${error.name}`)
        continue
      }
      _loggers.set(_parts[1], _made)
      emit(`${_cmd.toLowerCase()} ${_parts[1]} instanceof=${_isLogger(_made)}`)
    } else if (_cmd === 'Child') {
      // Child <name> <parent> <subTag>
      const _made = _get(_parts[2]).child(_parts[3])
      _loggers.set(_parts[1], _made)
      emit(`child ${_parts[1]} instanceof=${_isLogger(_made)}`)
    } else if (_cmd === 'Proto') {
      // Proto <method...>: is each one a single function on Logger.prototype,
      // with no copy on any Logger this test has made?
      const _instances = [..._loggers.values()].filter(_isLogger)
      for (const _method of _parts.slice(1)) {
        const _onPrototype = _has(Logger.prototype, _method) && typeof Logger.prototype[_method] === 'function'
        const _copied = _instances.some((instance) => _has(instance, _method))
        if (_onPrototype && !_copied) emit(`proto ${_method} shared`)
        else emit(`proto ${_method} on-prototype=${_onPrototype} copied-onto-instances=${_copied}`)
      }
    } else if (_cmd === 'Ctor') {
      // Ctor: does Logger.prototype.constructor still point back at Logger?
      emit(`constructor ${Logger.prototype.constructor === Logger ? 'intact' : 'lost'}`)
    } else if (_cmd === 'Borrow') {
      // Borrow <method> <name> <args...>: Logger.prototype.method.call(logger, args)
      const _logger = _get(_parts[2])
      const _args = _rest(3)
      _capture(() => Logger.prototype[_parts[1]].call(_logger, ..._args))
    } else if (_cmd === 'Bound') {
      // Bound <name>: logger.bound(), asked for twice. Stable means both
      // answers hold the very same four functions.
      const _logger = _get(_parts[1])
      const _first = _logger.bound()
      const _again = _logger.bound()
      const _stable = _CONSOLE.every(
        (method) => typeof _first?.[method] === 'function' && _first[method] === _again?.[method],
      )
      _bound.set(_parts[1], _first)
      emit(`bound ${_parts[1]} stable=${_stable}`)
    } else if (_cmd === 'CallBound') {
      // CallBound <name> <method> <args...>: a bound function, called bare.
      const _fn = _bound.get(_parts[1])[_parts[2]]
      const _args = _rest(3)
      _capture(() => _fn(..._args))
    } else if (_cmd === 'Rebind') {
      // Rebind <name> <other> <method> <args...>: a bound function bound again
      // to another logger. bind cannot change `this` a second time.
      const _fn = _bound.get(_parts[1])[_parts[3]].bind(_get(_parts[2]))
      const _args = _rest(4)
      _capture(() => _fn(..._args))
    } else if (_cmd === 'Partial') {
      // Partial <name> <method> <k> <args...>: bind the first k args up front
      // with Function.prototype.bind, then call with the rest.
      const _logger = _get(_parts[1])
      const _count = Number(_parts[3])
      const _args = _rest(4)
      const _fn = _logger[_parts[2]].bind(_logger, ..._args.slice(0, _count))
      _capture(() => _fn(..._args.slice(_count)))
    } else if (_cmd === 'On' || _cmd === 'Off') {
      // On/Off <name> <method>: add or remove logger.bound().method as a
      // listener. Removing only works if bound() hands back the same function.
      const _fn = _get(_parts[1]).bound()[_parts[2]]
      if (_cmd === 'On') _listeners.add(_fn)
      else _listeners.delete(_fn)
      emit(`listeners ${_listeners.size}`)
    } else if (_cmd === 'Fire') {
      // Fire <args...>: call every listener, bare, with the args.
      const _args = _rest(1)
      _capture(() => {
        for (const _fn of _listeners) _fn(..._args)
      })
    } else {
      throw new Error('Unknown command: ' + _cmd)
    }
  }
}
