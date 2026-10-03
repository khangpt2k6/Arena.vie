/**
 * Written by the judge: the client your code talks to.
 *
 * It answers one question, whether user a ever messaged user b, and counts
 * every time it is asked. Asking about a user that does not exist, or about a
 * user and themselves, is a call the problem told you not to make, so it
 * throws instead of answering.
 *
 * The answers come from the test input. Explicit Msg and Cut lines win over
 * the Spam rule, which wins over the background (Noise or Ladder).
 */
class MessageLog {
  #users
  #edges
  #spammer
  #noise
  #calls = 0

  constructor(users, edges, spammer, noise) {
    this.#users = users
    this.#edges = edges
    this.#spammer = spammer
    this.#noise = noise
  }

  hasMessaged(a, b) {
    if (!Number.isInteger(a) || !Number.isInteger(b)) throw new TypeError('users are integers')
    if (!(a >= 0 && a < this.#users && b >= 0 && b < this.#users)) {
      throw new RangeError(`no such user: (${a}, ${b})`)
    }
    if (a === b) throw new RangeError(`a user cannot message themselves: ${a}`)
    this.#calls += 1
    const key = `${a},${b}`
    if (this.#edges.has(key)) return this.#edges.get(key)
    if (this.#spammer !== null && (a === this.#spammer || b === this.#spammer)) return a === this.#spammer
    return this.#background(a, b)
  }

  #background(a, b) {
    if (this.#noise === null) return false
    if (this.#noise === 'ladder') return a > b
    const [seed, percent] = this.#noise
    // The same hash as the Python judge, in BigInt so no bit is lost.
    let mixed = (BigInt(a) * 73856093n) ^ (BigInt(b) * 19349663n) ^ (BigInt(seed) * 83492791n)
    mixed = (mixed * 2654435761n) % 4294967296n
    return Number((mixed >> 8n) % 100n) < percent
  }

  get calls() {
    return this.#calls
  }
}

// The commands sit in one block so their names never clash with yours.
{
  let _users = 0
  let _edges = new Map()
  let _spammer = null
  let _noise = null

  for (const _raw of TEST_INPUT.trim().split(/\r?\n/)) {
    const _parts = _raw.trim().split(/\s+/).filter(Boolean)
    if (_parts.length === 0) continue
    const _cmd = _parts[0]
    if (_cmd === 'Users') {
      // Users <n>: start a fresh log with n users, numbered 0 to n - 1.
      _users = Number(_parts[1])
      _edges = new Map()
      _spammer = null
      _noise = null
    } else if (_cmd === 'Msg') {
      // Msg <a> <b>: a messaged b.
      _edges.set(`${Number(_parts[1])},${Number(_parts[2])}`, true)
    } else if (_cmd === 'Cut') {
      // Cut <a> <b>: a never messaged b, whatever the other rules say.
      _edges.set(`${Number(_parts[1])},${Number(_parts[2])}`, false)
    } else if (_cmd === 'Spam') {
      // Spam <s>: s messaged everyone else and nobody messaged s.
      _spammer = Number(_parts[1])
    } else if (_cmd === 'Noise') {
      // Noise <seed> <percent>: every other ordered pair messaged with
      // roughly that chance, decided by a fixed hash, so no case is random.
      _noise = [Number(_parts[1]), Number(_parts[2])]
    } else if (_cmd === 'Ladder') {
      // Ladder: every user messaged every user with a smaller number.
      _noise = 'ladder'
    } else if (_cmd === 'Find') {
      const _log = new MessageLog(_users, new Map(_edges), _spammer, _noise)
      const _found = findSpammer(_log, _users)
      const _limit = 3 * Math.max(_users - 1, 0)
      emit(`spammer ${_found}`)
      if (_log.calls <= _limit) emit(`calls within ${_limit}`)
      else emit(`calls over: ${_log.calls} made, limit ${_limit}`)
    } else {
      throw new Error('Unknown command: ' + _cmd)
    }
  }
}
