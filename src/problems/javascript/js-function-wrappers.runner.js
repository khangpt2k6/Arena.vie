// The runner sits in one block so its own names never clash with yours.
{
  /**
   * A fake clock the judge owns. Time only moves when the script says so:
   * Advance fires every scheduled callback that falls due, in time order,
   * with now() reading the callback's own due time while it runs.
   */
  class _FakeClock {
    #now = 0
    #queue = []
    #nextId = 1

    now() {
      return this.#now
    }

    schedule(callback, ms) {
      if (typeof callback !== 'function') throw new TypeError('clock.schedule needs a function')
      if (!(typeof ms === 'number' && ms >= 0)) throw new RangeError(`clock.schedule needs a delay of 0 or more, got ${ms}`)
      const id = this.#nextId++
      this.#queue.push({ id, due: this.#now + ms, callback })
      return id
    }

    cancel(id) {
      this.#queue = this.#queue.filter((entry) => entry.id !== id)
    }

    advance(ms) {
      const target = this.#now + ms
      for (;;) {
        let next = null
        for (const entry of this.#queue) {
          if (entry.due <= target && (next === null || entry.due < next.due)) next = entry
        }
        if (next === null) break
        this.#queue = this.#queue.filter((entry) => entry !== next)
        this.#now = next.due
        next.callback()
      }
      this.#now = target
    }

    // Used by a slow function to take time. Never fires a callback.
    spend(ms) {
      this.#now += ms
    }
  }

  const _clock = new _FakeClock()
  let _spyRuns = 0
  let _spy = null
  let _target = null
  let _showTime = false
  let _lastThrown = null

  const _value = (token) => {
    if (token === 'undefined') return undefined
    try {
      return JSON.parse(token)
    } catch {
      return token
    }
  }
  // Close to the judge's own printing, with strings quoted so "0" and 0 differ.
  const _fmt = (value) => {
    if (typeof value === 'string') return JSON.stringify(value)
    if (value === undefined) return 'undefined'
    if (value instanceof Error) return `${value.name}: ${value.message}`
    if (Array.isArray(value)) return `[${value.map(_fmt).join(', ')}]`
    if (value && typeof value === 'object') {
      return `{ ${Object.entries(value).map(([key, item]) => `${key}: ${_fmt(item)}`).join(', ')} }`
    }
    return String(value)
  }
  const _at = () => (_showTime ? `t=${_clock.now()} ` : '')
  const _label = (self) => (self && typeof self === 'object' && 'label' in self ? self.label : 'none')

  // Every spy reports each time it really runs, so a cached or skipped call shows as a missing line.
  const _ran = (name, self, args) => {
    _spyRuns += 1
    emit(`${_at()}ran ${name} this=${_label(self)} args=${_fmt(args)}`)
  }

  const _throw = (message) => {
    _lastThrown = new Error(message)
    throw _lastThrown
  }

  const _makeSpy = (kind, extra) => {
    let runs = 0
    if (kind === 'echo') {
      return function echo(a, b) {
        _ran('echo', this, [...arguments])
        return `${_label(this)}(${[...arguments].join(',')})`
      }
    }
    if (kind === 'value') {
      const result = _value(extra)
      return function value() {
        _ran('value', this, [...arguments])
        return result
      }
    }
    if (kind === 'throws-first') {
      return function flaky(a) {
        runs += 1
        _ran('flaky', this, [...arguments])
        if (runs === 1) _throw('boom 1')
        return `ok on run ${runs}`
      }
    }
    if (kind === 'throws') {
      return function failing(a) {
        runs += 1
        _ran('failing', this, [...arguments])
        _throw(`boom ${runs}`)
      }
    }
    if (kind === 'slow') {
      const cost = Number(extra)
      return function slow(a, b, c) {
        _ran('slow', this, [...arguments])
        _clock.spend(cost)
        return `took ${cost}`
      }
    }
    if (kind === 'slow-throw') {
      const cost = Number(extra)
      return function slowFail(a) {
        _ran('slowFail', this, [...arguments])
        _clock.spend(cost)
        _throw(`gave up after ${cost}`)
      }
    }
    if (kind === 'anon') {
      // A function in an array literal gets no name at all.
      return [
        function () {
          _ran('anon', this, [...arguments])
          return 'anon'
        },
      ][0]
    }
    throw new Error('Unknown spy: ' + kind)
  }

  const _hooks = (kind) => {
    const before = function (...args) {
      emit(`before this=${_label(this)} args=${_fmt(args)}`)
    }
    const after = function (result, ...args) {
      emit(`after this=${_label(this)} result=${_fmt(result)} args=${_fmt(args)}`)
      return 'after returns this, which must be ignored'
    }
    const veto = function (...args) {
      emit(`before this=${_label(this)} args=${_fmt(args)} (throws)`)
      _throw('vetoed by before')
    }
    if (kind === 'none') return {}
    if (kind === 'before') return { before }
    if (kind === 'after') return { after }
    if (kind === 'both') return { before, after }
    if (kind === 'veto') return { before: veto, after }
    throw new Error('Unknown hooks: ' + kind)
  }

  const _shape = (fn) => {
    if (typeof fn !== 'function') return `returned ${_fmt(fn)}, not a function`
    return `name=${JSON.stringify(fn.name)} length=${fn.length}`
  }

  const _invoke = (call, args) => {
    try {
      const result = call()
      emit(`${_at()}call ${_fmt(args)} -> ${_fmt(result)}`)
    } catch (error) {
      // A starter stub still in place stops the run, so the judge can name it.
      if (error instanceof Error && /^not implemented\b/i.test(error.message)) throw error
      const same = error === _lastThrown ? '' : ' (not the error fn threw)'
      emit(`${_at()}call ${_fmt(args)} threw ${_fmt(error)}${same}`)
    }
  }

  // Debounce and throttle run on the judge's clock only.
  const _realTimers = { setTimeout: globalThis.setTimeout, setInterval: globalThis.setInterval }
  const _noTimers = () => {
    globalThis.setTimeout = () => {
      throw new Error('use clock.schedule, not setTimeout')
    }
    globalThis.setInterval = () => {
      throw new Error('use clock.schedule, not setInterval')
    }
  }

  try {
    for (const _raw of TEST_INPUT.trim().split(/\r?\n/)) {
      const _parts = _raw.trim().split(/\s+/).filter(Boolean)
      if (_parts.length === 0) continue
      const _cmd = _parts[0]
      if (_cmd === 'Spy') {
        // Spy <kind> [value or ms]: a fresh judge function, and nothing wrapped yet.
        _spy = _makeSpy(_parts[1], _parts[2])
        _target = _spy
        _spyRuns = 0
      } else if (_cmd === 'Fresh') {
        // Fresh: forget the wrappers, so the next one wraps the spy itself.
        _target = _spy
      } else if (_cmd === 'Once') {
        _target = once(_target)
      } else if (_cmd === 'Wrap') {
        // Wrap <none|before|after|both|veto>
        _target = wrap(_target, _hooks(_parts[1]))
        emit(`wrap ${_shape(_target)}`)
      } else if (_cmd === 'Timed') {
        _target = timed(_target, _clock, (entry) => emit(`report ${_fmt(entry)}`))
        emit(`timed ${_shape(_target)}`)
      } else if (_cmd === 'Debounce') {
        _noTimers()
        _showTime = true
        _target = debounce(_target, Number(_parts[1]), _clock)
      } else if (_cmd === 'Throttle') {
        _noTimers()
        _showTime = true
        _target = throttle(_target, Number(_parts[1]), _clock)
      } else if (_cmd === 'Call') {
        // Call <args...>: a plain call, no receiver.
        const _args = _parts.slice(1).map(_value)
        const _fn = _target
        _invoke(() => _fn(..._args), _args)
      } else if (_cmd === 'CallOn') {
        // CallOn <label> <args...>: called as a method of an object with that label.
        const _args = _parts.slice(2).map(_value)
        const _owner = { label: _parts[1], method: _target }
        _invoke(() => _owner.method(..._args), _args)
      } else if (_cmd === 'Advance') {
        // Advance <ms>: move the clock forward, firing whatever falls due on the way.
        emit(`advance ${_parts[1]} ms from t=${_clock.now()}`)
        _clock.advance(Number(_parts[1]))
      } else if (_cmd === 'Cancel') {
        emit(`${_at()}cancel`)
        _target.cancel()
      } else if (_cmd === 'Count') {
        emit(`spy ran ${_spyRuns} time${_spyRuns === 1 ? '' : 's'}`)
      } else {
        throw new Error('Unknown command: ' + _cmd)
      }
    }
  } finally {
    globalThis.setTimeout = _realTimers.setTimeout
    globalThis.setInterval = _realTimers.setInterval
  }
}
