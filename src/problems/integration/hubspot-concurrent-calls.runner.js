/**
 * Written by the judge. Serves one dataset and grades one answer, the way the
 * candidateTest endpoints did, with no network in between.
 *
 * get returns the parsed JSON body, a fresh copy every time. post returns
 * [status, message]. Every request is counted, because the tests judge the
 * count as well as the answer. A path that is not one of the two endpoints
 * throws.
 */
class HubSpotClient {
  static DATASET = '/candidateTest/v3/problem/dataset'
  static RESULT = '/candidateTest/v3/problem/result'

  #records
  #wire
  gets = 0
  posts = 0
  posted = null
  status = null
  lines = []

  constructor(records, grade) {
    this.#records = records
    this.#wire = JSON.stringify({ callRecords: records })
    this.grade = grade
  }

  get(path) {
    if (String(path).split('?')[0] !== HubSpotClient.DATASET) throw new Error('no such endpoint: GET ' + path)
    this.gets += 1
    return JSON.parse(this.#wire)
  }

  post(path, body) {
    if (String(path).split('?')[0] !== HubSpotClient.RESULT) throw new Error('no such endpoint: POST ' + path)
    this.posts += 1
    // Through the wire and back, so a Map or a custom object is graded the
    // way a real request would have serialised it.
    const wire = JSON.stringify(body)
    this.posted = wire === undefined ? null : JSON.parse(wire)
    const [correct, lines] = this.grade(this.#records, this.posted)
    this.lines = lines
    this.status = correct ? 200 : 400
    return [this.status, correct ? 'Correct' : 'Incorrect answer']
  }
}

// The grader sits in one block so its names never clash with yours.
{
  const _DAY = 86400000

  const _isoDate = (day) => new Date(day * _DAY).toISOString().slice(0, 10)
  const _isObject = (value) => typeof value === 'object' && value !== null && !Array.isArray(value)
  const _isInt = (value) => typeof value === 'number' && Number.isInteger(value)
  const _repr = (value) => (value === undefined ? 'undefined' : JSON.stringify(value))
  const _key = (customerId, date) => `${customerId}|${date}`

  /** (customerId, date) -> the true peak, by a sweep over clipped pieces. */
  const _truth = (records) => {
    const pieces = new Map()
    for (const call of records) {
      const s = call.startTimestamp
      const e = call.endTimestamp
      for (let d = Math.floor(s / _DAY); d <= Math.floor((e - 1) / _DAY); d += 1) {
        const key = _key(call.customerId, _isoDate(d))
        if (!pieces.has(key)) pieces.set(key, { customerId: call.customerId, date: _isoDate(d), list: [] })
        pieces.get(key).list.push([Math.max(s, d * _DAY), Math.min(e, (d + 1) * _DAY)])
      }
    }
    const best = new Map()
    for (const [key, entry] of pieces) {
      const events = [...entry.list.map(([s]) => [s, 1]), ...entry.list.map(([, e]) => [e, 0])].sort(
        (a, b) => a[0] - b[0] || a[1] - b[1],
      )
      let live = 0
      let top = 0
      for (const [, isStart] of events) {
        live += isStart ? 1 : -1
        top = Math.max(top, live)
      }
      best.set(key, { customerId: entry.customerId, date: entry.date, top })
    }
    return best
  }

  const _shape = (index, entry) => {
    if (!_isObject(entry)) return `results[${index}] is not an object`
    for (const field of ['customerId', 'maxConcurrentCalls', 'timestamp']) {
      if (!_isInt(entry[field])) return `results[${index}].${field} must be an integer, got ${_repr(entry[field])}`
    }
    const date = entry.date
    if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return `results[${index}].date must be a YYYY-MM-DD string, got ${_repr(date)}`
    }
    const parsed = new Date(`${date}T00:00:00Z`)
    if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date) {
      return `results[${index}].date ${_repr(date)} is not a real date`
    }
    const ids = entry.callIds
    if (!Array.isArray(ids) || !ids.every((id) => typeof id === 'string')) {
      return `results[${index}].callIds must be an array of strings`
    }
    return null
  }

  /** Why this entry's timestamp and callIds do not hold up, or null. */
  const _peakProblem = (entry, calls) => {
    const lo = Date.parse(`${entry.date}T00:00:00Z`)
    const t = entry.timestamp
    if (!(lo <= t && t < lo + _DAY)) return `timestamp ${t} is not inside that UTC date`
    const ids = entry.callIds
    if (new Set(ids).size !== ids.length) return 'callIds has duplicates'
    if (ids.length !== entry.maxConcurrentCalls) {
      return `${ids.length} callIds for maxConcurrentCalls ${entry.maxConcurrentCalls}`
    }
    for (const id of ids) {
      if (!calls.has(id)) return `unknown callId ${id}`
      const [customer, s, e] = calls.get(id)
      if (customer !== entry.customerId) return `call ${id} belongs to customer ${customer}`
      if (!(s <= t && t < e)) return `call ${id} is not live at ${t}`
    }
    return null
  }

  /** [correct, lines]. One line per (customer, date) the answer or the truth names. */
  const _grade = (records, posted) => {
    if (!_isObject(posted) || !Array.isArray(posted.results)) {
      return [false, ['bad body: expected an object with a "results" array']]
    }
    const calls = new Map(records.map((c) => [c.callId, [c.customerId, c.startTimestamp, c.endTimestamp]]))
    const truth = _truth(records)
    const lines = []
    const seen = new Map()
    const dupes = []
    posted.results.forEach((entry, index) => {
      const bad = _shape(index, entry)
      if (bad) {
        lines.push('bad ' + bad)
        return
      }
      const key = _key(entry.customerId, entry.date)
      if (seen.has(key)) dupes.push(entry)
      else seen.set(key, entry)
    })
    let correct = lines.length === 0 && dupes.length === 0
    const keys = new Map()
    for (const [key, entry] of truth) keys.set(key, [entry.customerId, entry.date])
    for (const [key, entry] of seen) keys.set(key, [entry.customerId, entry.date])
    const ordered = [...keys].sort(([, a], [, b]) => a[0] - b[0] || (a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : 0))
    for (const [key, [customerId, date]] of ordered) {
      const where = `customer ${customerId} ${date}`
      if (!seen.has(key)) {
        lines.push(where + ' missing')
        correct = false
        continue
      }
      if (!truth.has(key)) {
        lines.push(where + ' extra, no calls that day')
        correct = false
        continue
      }
      const entry = seen.get(key)
      const why = _peakProblem(entry, calls)
      lines.push(`${where} max ${entry.maxConcurrentCalls} peak ${why ? 'bad: ' + why : 'ok'}`)
      if (why || entry.maxConcurrentCalls !== truth.get(key).top) correct = false
    }
    for (const entry of dupes) lines.push(`customer ${entry.customerId} ${entry.date} duplicate`)
    return [correct, lines]
  }

  /**
   * A large dataset from a fixed seed, built with the same 64 bit LCG as the
   * Python judge, in BigInt so the bytes match exactly.
   */
  const _perfRecords = (seed, count, customers, days) => {
    let state = BigInt(seed)
    const next = (bound) => {
      state = (state * 6364136223846793005n + 1442695040888963407n) % (1n << 64n)
      return Number((state >> 33n) % BigInt(bound))
    }
    const base = 19800 * _DAY
    const lastEnd = new Map()
    const out = []
    for (let n = 0; n < count; n += 1) {
      const customer = 100 + next(customers)
      const roll = next(100)
      let start
      if (roll < 20 && lastEnd.has(customer)) start = lastEnd.get(customer)
      else if (roll < 26) start = base + next(days) * _DAY
      else start = base + next(days * _DAY)
      const kind = next(100)
      let length
      if (kind < 2) length = _DAY + next(_DAY)
      else if (kind < 15) length = 1000 * (1 + next(5))
      else length = 60000 * (1 + next(90)) + next(60000)
      lastEnd.set(customer, start + length)
      out.push({ customerId: customer, callId: `p${n}`, startTimestamp: start, endTimestamp: start + length })
    }
    return out
  }

  const _records = []

  for (const _raw of TEST_INPUT.trim().split(/\r?\n/)) {
    const _parts = _raw.trim().split(/\s+/).filter(Boolean)
    if (_parts.length === 0) continue
    const _cmd = _parts[0]
    if (_cmd === 'Call') {
      _records.push({
        customerId: Number(_parts[1]),
        callId: _parts[2],
        startTimestamp: Number(_parts[3]),
        endTimestamp: Number(_parts[4]),
      })
    } else if (_cmd === 'Perf') {
      const [seed, count, customers, days] = _parts.slice(1, 5).map(Number)
      for (const _record of _perfRecords(seed, count, customers, days)) _records.push(_record)
    } else if (_cmd === 'Run') {
      const _client = new HubSpotClient(_records, _grade)
      new ConcurrencyReport(_client).submit()
      emit(`gets ${_client.gets}`)
      emit(`posts ${_client.posts}`)
      if (_client.posted === null) {
        emit('no result posted')
        continue
      }
      emit(`status ${_client.status}`)
      const _results = _isObject(_client.posted) ? _client.posted.results : undefined
      emit(`entries ${Array.isArray(_results) ? _results.length : 0}`)
      for (const _line of _client.lines) emit(_line)
    } else {
      throw new Error('Unknown command: ' + _cmd)
    }
  }
}
