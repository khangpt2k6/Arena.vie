// The runner sits in one block so its own names never clash with yours.
{
  /** One value the way a reader expects to see it, nested arrays included. */
  const _show = (value) => {
    if (typeof value === 'string') return JSON.stringify(value)
    if (typeof value === 'number') return Object.is(value, -0) ? '-0' : String(value)
    if (typeof value === 'bigint') return `${value}n`
    if (typeof value === 'symbol') return value.toString()
    if (typeof value === 'function') return `function ${value.name || 'anonymous'}`
    if (value === null || value === undefined) return String(value)
    if (Array.isArray(value)) return `[${value.map(_show).join(',')}]`
    if (value instanceof Map) return `Map(${[...value].map(([k, v]) => `${_show(k)}=>${_show(v)}`).join(',')})`
    return JSON.stringify(value)
  }

  /** The test's input: a JavaScript expression, evaluated fresh every time. */
  const _input = (text) => Function(`"use strict"; return (${text})`)()

  // Array.prototype.flat and flatMap would make level 1 a one-liner, so they
  // throw while your functions run, and are put back right after.
  const _noFlat = (fn) => {
    const _flat = Array.prototype.flat
    const _flatMap = Array.prototype.flatMap
    const _refuse = () => {
      throw new Error('Array.prototype.flat and flatMap are not allowed here')
    }
    Array.prototype.flat = _refuse
    Array.prototype.flatMap = _refuse
    try {
      return fn()
    } finally {
      Array.prototype.flat = _flat
      Array.prototype.flatMap = _flatMap
    }
  }

  /** A plain object of plain objects, with both levels of keys sorted. */
  const _showCounts = (counts) => {
    if (typeof counts !== 'object' || counts === null || counts instanceof Map || Array.isArray(counts)) {
      return `not a plain object: ${_show(counts)}`
    }
    const _types = Object.keys(counts).sort()
    if (_types.length === 0) return '{}'
    return _types
      .map((type) => {
        const inner = counts[type]
        const keys = Object.keys(inner).sort()
        return `${type}{${keys.map((key) => `${JSON.stringify(key)}:${inner[key]}`).join(',')}}`
      })
      .join(' ')
  }

  /** A Map of Maps, in the order the solution added the entries. */
  const _showExact = (counts) => {
    if (!(counts instanceof Map)) return `not a Map: ${_show(counts)}`
    if (counts.size === 0) return 'Map{}'
    return [...counts]
      .map(([type, inner]) => {
        if (!(inner instanceof Map)) return `${type}: not a Map`
        return `${type}{${[...inner].map(([value, n]) => `${_show(value)} x${n}`).join(', ')}}`
      })
      .join(' ')
  }

  for (const _raw of TEST_INPUT.split(/\r?\n/)) {
    const _line = _raw.trim()
    if (!_line) continue
    const _space = _line.indexOf(' ')
    const _cmd = _line.slice(0, _space)
    const _arr = _input(_line.slice(_space + 1))
    const _before = _show(_arr)
    let _out
    if (_cmd === 'Flatten') {
      _out = `flatten -> ${_show(_noFlat(() => flattenDeep(_arr)))}`
    } else if (_cmd === 'FlattenStats') {
      // A big input: print its size, ends and sum instead of every value.
      const _flat = _noFlat(() => flattenDeep(_arr))
      if (!Array.isArray(_flat)) _out = `stats -> not an array: ${_show(_flat)}`
      else {
        const _sum = _flat.reduce((total, value) => total + (typeof value === 'number' ? value : 0), 0)
        _out = `stats -> length=${_flat.length} first=${_show(_flat.slice(0, 3))} last=${_show(_flat.slice(-3))} sum=${_sum}`
      }
    } else if (_cmd === 'Count') {
      _out = `count -> ${_showCounts(_noFlat(() => countByType(_arr)))}`
    } else if (_cmd === 'Exact') {
      _out = `exact -> ${_showExact(_noFlat(() => countByTypeExact(_arr)))}`
    } else {
      throw new Error('Unknown command: ' + _cmd)
    }
    // The input belongs to the caller. A solution that empties or rewrites
    // it gets the right answer and still fails here.
    emit(_show(_arr) === _before ? _out : `${_out} (the input was changed)`)
  }
}
