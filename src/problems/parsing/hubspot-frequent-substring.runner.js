// The runner sits in one block so its own names never clash with yours.
{
  // The text the functions are asked about, and the stream once an Add has
  // started one. Before the first Add a query goes to the level 1 and 2
  // functions; after it, to the stream, which then holds the whole text.
  let _text = ''
  let _stream = null

  /** A fixed pseudo random stream of chunks, the same on every run. */
  function* _chunks(count, length, seed, alphabet) {
    let state = seed
    for (let i = 0; i < count; i += 1) {
      const letters = []
      for (let j = 0; j < length; j += 1) {
        // (state * 1103515245 + 12345) mod 2^31, kept exact in 32 bit integers.
        state = (Math.imul(state, 1103515245) + 12345) & 0x7fffffff
        letters.push(alphabet[(state >> 16) % alphabet.length])
      }
      yield letters.join('')
    }
  }

  const _most = (k) => (_stream !== null ? _stream.leader(k) : mostFrequent(_text, k))
  const _top = (k, n) => (_stream !== null ? _stream.ranking(k, n) : topFrequent(_text, k, n))
  const _open = () => {
    if (_stream === null) _stream = new SubstringStream(_text)
  }

  for (const _raw of TEST_INPUT.trim().split(/\r?\n/)) {
    const _parts = _raw.trim().split(/\s+/).filter(Boolean)
    if (_parts.length === 0) continue
    const _cmd = _parts[0]
    if (_cmd === 'New') {
      // New <text>. A bare New starts from the empty string.
      _text = _parts.length > 1 ? _parts[1] : ''
      _stream = null
    } else if (_cmd === 'Most') {
      emit(`most ${_parts[1]} ${_most(Number(_parts[1])) || '-'}`)
    } else if (_cmd === 'Top') {
      const _found = _top(Number(_parts[1]), Number(_parts[2]))
      emit(`top ${_parts[1]} ${_parts[2]} ${_found.join(',') || '-'}`)
    } else if (_cmd === 'Add') {
      _open()
      emit(`add ${_stream.add(_parts[1])}`)
    } else if (_cmd === 'Perf') {
      // Perf <chunks> <chunk length> <seed> <alphabet> <k,k,...>: add every
      // chunk, and after each one ask the stream's leader for every k. Prints
      // the final answers and how many times each leader changed on the way.
      _open()
      const _ks = _parts[5].split(',').map(Number)
      const _last = new Map(_ks.map((k) => [k, undefined]))
      const _changes = new Map(_ks.map((k) => [k, 0]))
      let _total = 0
      for (const _chunk of _chunks(Number(_parts[1]), Number(_parts[2]), Number(_parts[3]), _parts[4])) {
        _total = _stream.add(_chunk)
        for (const _k of _ks) {
          const _now = _stream.leader(_k)
          if (_now !== _last.get(_k)) {
            _changes.set(_k, _changes.get(_k) + 1)
            _last.set(_k, _now)
          }
        }
      }
      emit(`perf length ${_total}`)
      for (const _k of _ks) {
        emit(`perf most ${_k} ${_last.get(_k) || '-'} changes ${_changes.get(_k)}`)
      }
    } else {
      throw new Error('Unknown command: ' + _cmd)
    }
  }
}
