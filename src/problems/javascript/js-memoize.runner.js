// The runner sits in one block so its own names never clash with yours.
{
  let _memo = null // what memoize returned for the current Memo line
  let _name = '' // which function from the catalog it wraps
  let _count = 0 // how many times that function really ran
  const _objects = new Map()
  // Every object a test makes inherits from this, and Memo puts the memoized
  // function on it as `m`, so `object.m(x)` is a method call with that object
  // as `this`.
  const _shared = {}

  /** The functions a test can memoize. Every one of them is pure. */
  const _catalog = {
    add: (a, b) => a + b,
    pair: (a, b) => a * 1000 + b,
    sum: (...xs) => xs.reduce((total, x) => total + x, 0),
    half: (x) => (x % 2 === 0 ? x / 2 : undefined),
    isZero: (x) => x === 0,
    zero: () => 0,
    // Recursion goes through the memoized function, the usual way to memoize fib.
    fib: (n) => (n < 2 ? n : (_memo(n - 1) + _memo(n - 2)) % 1000000007),
    kinds: (...args) =>
      args.length === 0 ? 'none' : args.map((arg) => (arg === null ? 'null' : typeof arg)).join(','),
    getId: (object) => object.id,
    plusBase: function (x) {
      return this.base + x
    },
    fail: (x) => {
      if (x < 0) throw new Error('negative')
      return x * 10
    },
  }

  /**
   * Splits the rest of a line into values, each with the text it was written
   * as. "quoted" is a JSON string, @name is an object made by an Obj line, and
   * undefined, null, NaN, true, false and plain numbers are what they say.
   */
  const _values = (text) =>
    (text.match(/"(?:[^"\\]|\\.)*"|\S+/g) ?? []).map((token) => {
      if (token.startsWith('"')) return [JSON.parse(token), token]
      if (token.startsWith('@')) {
        if (!_objects.has(token.slice(1))) throw new Error(`No object named ${token} in this test`)
        return [_objects.get(token.slice(1)), token]
      }
      if (token === 'undefined') return [undefined, token]
      if (token === 'null') return [null, token]
      if (token === 'true' || token === 'false') return [token === 'true', token]
      if (token === 'NaN') return [NaN, token]
      return [Number(token), token]
    })

  const _show = (value) =>
    typeof value === 'string' || (typeof value === 'object' && value !== null)
      ? JSON.stringify(value)
      : String(value)

  /** Runs one call, printing its result, or the catalog's own error, and the count. */
  const _run = (label, call) => {
    let _out
    try {
      _out = `-> ${_show(call())}`
    } catch (error) {
      // Only the error `fail` throws on purpose is an answer. Anything else
      // is a bug in the solution and should surface as one.
      if (!(error instanceof Error) || error.message !== 'negative') throw error
      _out = `throws Error: ${error.message}`
    }
    emit(`${label} ${_out} calls=${_count}`)
  }

  for (const _raw of TEST_INPUT.split(/\r?\n/)) {
    const _line = _raw.trim()
    if (!_line) continue
    const _space = _line.indexOf(' ')
    const _cmd = _space < 0 ? _line : _line.slice(0, _space)
    const _rest = _space < 0 ? '' : _line.slice(_space + 1).trim()

    if (_cmd === 'Memo') {
      // Memo <function> [maxSize]: a fresh memoized wrapper, and a fresh count.
      const [_fn, _max] = _rest.split(/\s+/)
      if (!(_fn in _catalog)) throw new Error('Unknown function: ' + _fn)
      _name = _fn
      _count = 0
      const _counted = function (...args) {
        _count += 1
        return _catalog[_fn].apply(this, args)
      }
      _memo = _max === undefined ? memoize(_counted) : memoize(_counted, { maxSize: Number(_max) })
      _shared.m = _memo
      emit(`memo ${_fn}${_max === undefined ? '' : ` max=${_max}`}`)
    } else if (_cmd === 'Call') {
      // Call <args...>: the memoized function, called on its own.
      const _args = _values(_rest)
      const _label = `call ${_name}(${_args.map(([, token]) => token).join(', ')})`
      _run(_label, () => _memo(..._args.map(([value]) => value)))
    } else if (_cmd === 'Obj' || _cmd === 'Mutate') {
      // Obj <name> <json>: a new object with those fields, inheriting `m`.
      // Mutate <name> <json>: change fields on an object that already exists.
      const _target = _rest.split(/\s+/)[0]
      const _fields = JSON.parse(_rest.slice(_target.length))
      if (_cmd === 'Obj') _objects.set(_target, Object.assign(Object.create(_shared), _fields))
      else Object.assign(_objects.get(_target), _fields)
      emit(`${_cmd.toLowerCase()} ${_rest}`)
    } else if (_cmd === 'Method') {
      // Method <name> <args...>: object.m(args), so `this` is the object.
      const _target = _rest.split(/\s+/)[0]
      const _args = _values(_rest.slice(_target.length))
      const _label = `method ${_target}.${_name}(${_args.map(([, token]) => token).join(', ')})`
      _run(_label, () => _objects.get(_target).m(..._args.map(([value]) => value)))
    } else if (_cmd === 'Clear') {
      _memo.clear()
      emit(`clear calls=${_count}`)
    } else if (_cmd === 'Perf') {
      // Perf <maxSize> <calls> <distinct> <seed>: many calls with a small hot
      // set and a long tail, through a cache of maxSize entries.
      const [_max, _calls, _distinct, _seed] = _rest.split(/\s+/).map(Number)
      let _computed = 0
      const _perf = memoize(
        (a, b) => {
          _computed += 1
          return (a * 31 + b) % 1000003
        },
        { maxSize: _max },
      )
      let _state = _seed
      let _checksum = 0
      const _hot = Math.max(1, Math.floor(_max / 2))
      const _next = () => {
        _state = (Math.imul(_state, 1103515245) + 12345) & 0x7fffffff
        return _state >> 8
      }
      for (let _i = 0; _i < _calls; _i += 1) {
        // Seven calls in ten go to the hot set, the rest anywhere.
        const _x = _next() % 10 < 7 ? _next() % _hot : _next() % _distinct
        _checksum = (_checksum + _perf(_x % 1000, Math.floor(_x / 1000))) % 1000000007
      }
      emit(`perf calls=${_calls} computed=${_computed} checksum=${_checksum}`)
    } else {
      throw new Error('Unknown command: ' + _cmd)
    }
  }
}
