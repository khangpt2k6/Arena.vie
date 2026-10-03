/**
 * Written by the judge. Serves one dataset over a pretend HTTP GET.
 *
 * get returns the parsed JSON body, a fresh copy every time. Every request is
 * counted, because the tests judge the count as well as the answers. A path
 * that is not the dataset endpoint throws.
 */
class HubSpotClient {
  static DATASET = '/candidateTest/v3/problem/dataset'

  #wire
  gets = 0

  constructor(expressions, variables) {
    this.#wire = JSON.stringify({ expressions, variables })
  }

  get(path) {
    if (String(path).split('?')[0] !== HubSpotClient.DATASET) throw new Error('no such endpoint: GET ' + path)
    this.gets += 1
    return JSON.parse(this.#wire)
  }
}

// The commands sit in one block so their names never clash with yours.
{
  /** A value the way Python's json.dumps writes it, so both languages print alike. */
  const _show = (value) => {
    if (value === undefined) return 'undefined'
    if (value === null || typeof value === 'number' || typeof value === 'boolean') return JSON.stringify(value)
    if (typeof value === 'string') return JSON.stringify(value)
    if (Array.isArray(value)) return `[${value.map(_show).join(', ')}]`
    if (value instanceof Map) return _show(Object.fromEntries(value))
    if (typeof value === 'object') {
      return `{${Object.entries(value).map(([k, v]) => `${JSON.stringify(k)}: ${_show(v)}`).join(', ')}}`
    }
    return String(value)
  }

  const _emitValues = (part, values) => {
    const entries =
      values instanceof Map
        ? [...values]
        : typeof values === 'object' && values !== null && !Array.isArray(values)
          ? Object.entries(values)
          : null
    if (entries === null) {
      const kind = values === null ? 'null' : Array.isArray(values) ? 'array' : typeof values
      emit(`${part} expected an object, got ${kind}`)
      return
    }
    entries.sort(([a], [b]) => (String(a) < String(b) ? -1 : String(a) > String(b) ? 1 : 0))
    for (const [id, value] of entries) emit(`${part} ${id} ${_show(value)}`)
  }

  const _expressions = []
  const _variables = {}
  let _client = null
  let _api = null

  for (const _raw of TEST_INPUT.trim().split(/\r?\n/)) {
    // Command, then one word, then the rest of the line as it is (a JSON node).
    const _match = _raw.trim().match(/^(\S+)(?:\s+(\S+))?(?:\s+([\s\S]*))?$/)
    if (!_match) continue
    const [, _cmd, _first, _rest] = _match
    if (_cmd === 'Var') {
      _variables[_first] = Number(_rest)
    } else if (_cmd === 'Expr') {
      _expressions.push({ id: _first, root: JSON.parse(_rest) })
    } else if (_cmd === 'Part1' || _cmd === 'Part2' || _cmd === 'Part3' || _cmd === 'Part4') {
      if (_api === null) {
        _client = new HubSpotClient(_expressions, _variables)
        _api = new ExpressionApi(_client)
      }
      if (_cmd === 'Part1') _emitValues('part1', _api.part1())
      else if (_cmd === 'Part2') _emitValues('part2', _api.part2())
      else if (_cmd === 'Part3') _emitValues('part3', _api.part3())
      else emit('part4 ' + _show(_api.part4()))
      emit(`gets ${_client.gets}`)
    } else {
      throw new Error('Unknown command: ' + _cmd)
    }
  }
}
