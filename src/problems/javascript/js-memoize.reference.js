/**
 * Wraps fn so that a repeated call with the same `this` and the same
 * arguments returns the remembered result instead of calling fn again.
 *
 * Each call is turned into one string key that cannot collide: a string is
 * written as JSON (quoted, so '1' is never 1 and 'a,b' is never 'a', 'b'),
 * other primitives carry their type, and an object or function is replaced
 * by a number it was given the first time it was seen. A flat Map of those
 * keys then gives both the cache and, through its insertion order, the
 * least recently used entry.
 */
function memoize(fn, { maxSize = Infinity } = {}) {
  const cache = new Map()
  const ids = new WeakMap() // object or function -> its number
  const symbols = new Map() // symbols cannot all be WeakMap keys
  let lastId = 0

  const idOf = (value, table) => {
    if (!table.has(value)) table.set(value, ++lastId)
    return table.get(value)
  }

  const part = (value) => {
    if (value === null) return 'null'
    switch (typeof value) {
      case 'string':
        return JSON.stringify(value)
      case 'object':
      case 'function':
        return '#' + idOf(value, ids)
      case 'symbol':
        return '@' + idOf(value, symbols)
      default:
        // number, boolean, undefined, bigint. String(NaN) is 'NaN', so NaN
        // finds NaN, and String(-0) is '0', the same rule Map keys follow.
        return typeof value + ':' + String(value)
    }
  }

  function memoized(...args) {
    // `this` is part of the key: one memoized method shared by two objects
    // must not hand the first object's answer to the second.
    const key = [this, ...args].map(part).join('|')
    // has(), not a truthy get(): 0, '', false and undefined are results too.
    if (cache.has(key)) {
      const value = cache.get(key)
      // Move it to the back, so the front of the Map is the least recently used.
      cache.delete(key)
      cache.set(key, value)
      return value
    }
    // If fn throws, nothing is stored and the next call tries again.
    const value = fn.apply(this, args)
    cache.set(key, value)
    if (cache.size > maxSize) cache.delete(cache.keys().next().value)
    return value
  }

  memoized.clear = () => cache.clear()
  return memoized
}
