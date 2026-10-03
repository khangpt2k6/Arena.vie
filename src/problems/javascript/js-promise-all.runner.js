// The runner sits in one block so its own names never clash with yours.
{
  // Errors the judge created. Their messages are printed; an error your code
  // or the engine created is printed by name only, since engines word them differently.
  const _ours = new WeakSet()
  const _error = (message, Kind = Error) => {
    const error = new Kind(message)
    _ours.add(error)
    return error
  }

  const _fmt = (value) => {
    if (typeof value === 'string') return JSON.stringify(value)
    if (value === undefined) return 'undefined'
    if (typeof value === 'function') return '[Function]'
    if (value instanceof Error) return _ours.has(value) ? `${value.name}: ${value.message}` : value.name
    if (Array.isArray(value)) {
      // Holes print as <empty>, so a result array that was never filled in shows up.
      const items = []
      for (let i = 0; i < value.length; i++) items.push(i in value ? _fmt(value[i]) : '<empty>')
      return `[${items.join(', ')}]`
    }
    if (value && typeof value === 'object') {
      return `{ ${Object.entries(value).map(([key, item]) => `${key}: ${_fmt(item)}`).join(', ')} }`
    }
    return String(value)
  }

  const _value = (token) => {
    if (token === undefined || token === 'undefined') return undefined
    try {
      return JSON.parse(token)
    } catch {
      return token
    }
  }

  // Every promise and thenable the script names, settled only by Resolve and Reject.
  const _tasks = new Map()
  const _deferred = (name) => {
    let resolve
    let reject
    const promise = new Promise((yes, no) => {
      resolve = yes
      reject = no
    })
    // Marked as handled, so a rejection your code never listened to is not
    // reported as an unhandled rejection. Your own handlers still run.
    promise.catch(() => {})
    const task = { name, promise, resolve, reject, settled: false, mapped: false }
    _tasks.set(name, task)
    return task
  }
  const _thenable = (name) => {
    const listeners = []
    const thenable = {
      then(onFulfilled, onRejected) {
        listeners.push([onFulfilled, onRejected])
      },
    }
    const task = {
      name,
      promise: thenable,
      resolve: (value) => listeners.forEach(([yes]) => typeof yes === 'function' && yes(value)),
      reject: (reason) => listeners.forEach(([, no]) => typeof no === 'function' && no(reason)),
      settled: false,
      mapped: false,
    }
    _tasks.set(name, task)
    return task
  }

  // An item token: a number is a plain value, ~name is a thenable, any other name is a promise.
  const _item = (token) => {
    if (/^-?\d/.test(token)) return Number(token)
    if (token.startsWith('~')) return (_tasks.get(token.slice(1)) ?? _thenable(token.slice(1))).promise
    return (_tasks.get(token) ?? _deferred(token)).promise
  }

  // The second token may name the kind of iterable instead of an item.
  const _iterable = (tokens) => {
    const [kind, ...rest] = tokens
    if (kind === 'set') return new Set(rest.map(_item))
    if (kind === 'gen') {
      const values = rest.map(_item)
      return (function* () {
        yield* values
      })()
    }
    if (kind === 'str') return rest.join('')
    if (kind === 'num') return Number(rest[0])
    return tokens.map(_item)
  }

  // Lets every promise chain finish, including ones that bounce through a zero delay timer.
  const _flush = async () => {
    for (let i = 0; i < 3; i++) await new Promise((done) => setTimeout(done, 0))
  }

  // The built-in combinators are off limits while your versions run.
  const _builtins = {
    all: Promise.all,
    allSettled: Promise.allSettled,
    any: Promise.any,
    race: Promise.race,
  }
  let _trapped = false
  const _trap = () => {
    if (_trapped) return
    _trapped = true
    for (const name of Object.keys(_builtins)) {
      Promise[name] = () => {
        throw _error(`Promise.${name} is off limits here, write it yourself`)
      }
    }
  }

  const _stub = (error) => error instanceof Error && /^not implemented\b/i.test(error.message)

  const _watch = (label, what, result) => {
    if (!result || typeof result.then !== 'function') {
      emit(`${label} returned ${_fmt(result)}, not a promise`)
      return
    }
    const state = { settled: false }
    result.then(
      (value) => {
        state.settled = true
        emit(`${label} ${what} resolved ${_fmt(value)}`)
      },
      (reason) => {
        state.settled = true
        if (reason instanceof AggregateError) {
          emit(`${label} ${what} rejected AggregateError errors=${_fmt(reason.errors)}`)
        } else {
          emit(`${label} ${what} rejected ${_fmt(reason)}`)
        }
      },
    )
    return state
  }

  const _combine = async (label, what, fn, tokens) => {
    _trap()
    let result
    try {
      result = fn()(_iterable(tokens))
    } catch (error) {
      if (_stub(error)) throw error
      emit(`${label} ${what} threw ${_fmt(error)} instead of returning a rejected promise`)
      return
    }
    const state = _watch(label, what, result)
    await _flush()
    if (state && !state.settled) emit(`${label} ${what} pending`)
  }

  // Level 3: the async function handed to mapLimit, and what it saw.
  let _inFlight = 0
  let _maxInFlight = 0
  const _job = (item, index) => {
    if (item.startsWith('!')) {
      emit(`start ${item} (index ${index}) throws`)
      throw _error(`${item.slice(1)} failed to start`)
    }
    if (item.startsWith('=')) {
      emit(`start ${item} (index ${index}) returns a plain value`)
      return item.slice(1).toUpperCase()
    }
    _inFlight += 1
    _maxInFlight = Math.max(_maxInFlight, _inFlight)
    emit(`start ${item} (index ${index}, ${_inFlight} in flight)`)
    const task = _deferred(item)
    task.mapped = true
    return task.promise
  }

  const _settle = async (name, how, value) => {
    const task = _tasks.get(name)
    if (!task) {
      // Only a mapLimit task can be missing: one your code has not started yet.
      emit(`${how} ${name} skipped: ${name} has not started`)
      return
    }
    if (task.settled) throw new Error(`${name} is already settled`)
    task.settled = true
    if (task.mapped) _inFlight -= 1
    emit(`${how} ${name} ${how === 'resolve' ? _fmt(value) : value.message}`)
    if (how === 'resolve') task.resolve(value)
    else task.reject(value)
    await _flush()
  }

  try {
    for (const _raw of TEST_INPUT.trim().split(/\r?\n/)) {
      const _parts = _raw.trim().split(/\s+/).filter(Boolean)
      if (_parts.length === 0) continue
      const _cmd = _parts[0]
      if (_cmd === 'All') {
        // All <label> [set|gen|str|num] <items...>
        await _combine(_parts[1], 'all', () => promiseAll, _parts.slice(2))
      } else if (_cmd === 'Settled') {
        await _combine(_parts[1], 'allSettled', () => promiseAllSettled, _parts.slice(2))
      } else if (_cmd === 'Any') {
        await _combine(_parts[1], 'any', () => promiseAny, _parts.slice(2))
      } else if (_cmd === 'Map') {
        // Map <label> <limit> <items...>
        const _label = _parts[1]
        const _limit = Number(_parts[2])
        _maxInFlight = _inFlight
        let _result
        try {
          _result = mapLimit(_parts.slice(3), _limit, _job)
        } catch (error) {
          if (_stub(error)) throw error
          emit(`${_label} mapLimit threw ${_fmt(error)} instead of returning a rejected promise`)
          continue
        }
        const _state = _watch(_label, 'mapLimit', _result)
        if (_state) {
          _result.then(
            () => emit(`${_label} max in flight ${_maxInFlight}`),
            () => emit(`${_label} max in flight ${_maxInFlight}`),
          )
        }
        await _flush()
        if (_state && !_state.settled) emit(`${_label} mapLimit pending`)
      } else if (_cmd === 'Resolve') {
        // Resolve <name> <value>
        await _settle(_parts[1], 'resolve', _value(_parts[2]))
      } else if (_cmd === 'Reject') {
        // Reject <name> <message>: rejects with an Error carrying that message.
        await _settle(_parts[1], 'reject', _error(_parts.slice(2).join(' ') || 'rejected'))
      } else {
        throw new Error('Unknown command: ' + _cmd)
      }
    }
  } finally {
    Object.assign(Promise, _builtins)
  }
}
