// The runner sits in one block so its own names never clash with yours.
{
  /**
   * Splits the rest of a line into values. "quoted" is a JSON string, and
   * undefined, null, NaN, true, false and plain numbers are what they say.
   * Each value comes back with the text it was written as, for the output.
   */
  const _values = (text) =>
    (text.match(/"(?:[^"\\]|\\.)*"|\S+/g) ?? []).map((token) => {
      if (token.startsWith('"')) return [JSON.parse(token), token]
      if (token === 'undefined') return [undefined, token]
      if (token === 'null') return [null, token]
      if (token === 'true' || token === 'false') return [token === 'true', token]
      if (token === 'NaN') return [NaN, token]
      return [Number(token), token]
    })

  /** Strings quoted so an empty one shows, everything else as String() shows it. */
  const _show = (value) => (typeof value === 'string' ? JSON.stringify(value) : String(value))

  // Level 3 forbids the locale formatters. They are swapped for ones that
  // throw while formatThousands runs, and put back right after.
  const _forbid = (fn) => {
    const _toLocale = Number.prototype.toLocaleString
    const _numberFormat = Intl.NumberFormat
    const _refuse = () => {
      throw new Error('toLocaleString and Intl.NumberFormat are not allowed here')
    }
    Number.prototype.toLocaleString = _refuse
    Intl.NumberFormat = _refuse
    try {
      return fn()
    } finally {
      Number.prototype.toLocaleString = _toLocale
      Intl.NumberFormat = _numberFormat
    }
  }

  try {
    for (const _raw of TEST_INPUT.split(/\r?\n/)) {
      const _line = _raw.trim()
      if (!_line) continue
      const _space = _line.indexOf(' ')
      const _cmd = _space < 0 ? _line : _line.slice(0, _space)
      const _rest = _space < 0 ? '' : _line.slice(_space + 1)
      if (_cmd === 'Commas') {
        // Commas "text": text.addCommas() with no argument.
        const [[_text, _written]] = _values(_rest)
        const _out = _text.addCommas()
        emit(`commas ${_written} -> ${_show(_out)} ${typeof _out}`)
      } else if (_cmd === 'Sep') {
        // Sep "text" <separator>: text.addCommas(separator).
        const [[_text, _written], ..._args] = _values(_rest)
        const _out = _text.addCommas(..._args.map(([value]) => value))
        const _shown = [_written, ..._args.map(([, token]) => token)].join(' ')
        emit(`sep ${_shown} -> ${_show(_out)} ${typeof _out}`)
      } else if (_cmd === 'Enum') {
        // Enum "text": every key for..in finds on a String object.
        const [[_text, _written]] = _values(_rest)
        const _keys = []
        for (const _key in new String(_text)) _keys.push(_key)
        emit(`enum ${_written} -> ${_keys.length ? _keys.join(',') : '(none)'}`)
      } else if (_cmd === 'Desc') {
        // Desc: how addCommas is defined on String.prototype.
        const _desc = Object.getOwnPropertyDescriptor(String.prototype, 'addCommas')
        if (!_desc) emit('desc missing')
        else {
          emit(
            `desc function=${typeof _desc.value === 'function'} enumerable=${_desc.enumerable} ` +
              `writable=${Boolean(_desc.writable)} configurable=${_desc.configurable}`,
          )
        }
      } else if (_cmd === 'Fmt') {
        // Fmt <number>: formatThousands(number).
        const [[_n, _written]] = _values(_rest)
        const _out = _forbid(() => formatThousands(_n))
        emit(`fmt ${_written} -> ${_show(_out)}`)
      } else {
        throw new Error('Unknown command: ' + _cmd)
      }
    }
  } finally {
    // Nothing added to String.prototype outlives this run.
    const _desc = Object.getOwnPropertyDescriptor(String.prototype, 'addCommas')
    if (_desc && _desc.configurable) delete String.prototype.addCommas
  }
}
