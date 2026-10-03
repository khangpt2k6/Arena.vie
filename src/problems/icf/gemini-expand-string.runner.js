// The runner sits in one block so its own names never clash with yours.
{
  const _show = (value) => (value === '' ? '(empty)' : String(value))

  const _sha256 = async (text) => {
    const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
    return [...new Uint8Array(bytes)].map((byte) => byte.toString(16).padStart(2, '0')).join('')
  }

  // A long result is judged by its length, its ends and a digest, so the
  // suite does not have to carry a few hundred thousand characters.
  const _summary = async (value) => {
    if (typeof value !== 'string') return `not a string: ${value === null ? 'null' : typeof value}`
    const digest = (await _sha256(value)).slice(0, 12)
    return `length ${value.length} head ${_show(value.slice(0, 12))} tail ${_show(value.slice(-12))} sha256 ${digest}`
  }

  // Looked up by name when a Perf line runs, so a level 1 solution with no
  // decode yet is never asked for one.
  const _functions = {
    expand: () => expand,
    compress: () => compress,
    decode: () => decode,
  }

  for (const _raw of TEST_INPUT.trim().split(/\r?\n/)) {
    const _parts = _raw.trim().split(/\s+/).filter(Boolean)
    if (_parts.length === 0) continue
    const _cmd = _parts[0]
    // The argument is everything after the command. A bare command is the empty string.
    const _arg = _parts.length > 1 ? _parts[1] : ''
    if (_cmd === 'Expand') {
      emit(`expand ${_show(expand(_arg))}`)
    } else if (_cmd === 'Compress') {
      emit(`compress ${_show(compress(_arg))}`)
    } else if (_cmd === 'Decode') {
      emit(`decode ${_show(decode(_arg))}`)
    } else if (_cmd === 'Perf') {
      // Perf <function> <piece> <times>: call the function once on piece repeated times.
      const _input = _parts[2].repeat(Number(_parts[3]))
      emit(`perf ${_parts[1]} ${await _summary(_functions[_parts[1]]()(_input))}`)
    } else {
      throw new Error('Unknown command: ' + _cmd)
    }
  }
}
