// ---- level 1 ----------------------------------------------------------
/**
 * Every value inside arr and its nested arrays, in order, in one flat array.
 * @param {Array} arr
 * @returns {Array}
 */
function flattenDeep(arr) {
  const out = []
  // Recursion follows the nesting. Only arrays are opened: objects, strings
  // and everything else are values.
  const walk = (items) => {
    for (const item of items) {
      if (Array.isArray(item)) walk(item)
      else out.push(item)
    }
  }
  walk(arr)
  return out
}

// ---- level 2 ----------------------------------------------------------
/**
 * Flatten, then count each value under the type typeof gives it.
 * @param {Array} arr
 * @returns {Object<string, Object<string, number>>}
 */
function countByType(arr) {
  const counts = {}
  for (const value of flattenDeep(arr)) {
    const type = typeof value
    if (!(type in counts)) counts[type] = {}
    // An object key is always a string, so the value is turned into one.
    const key = String(value)
    counts[type][key] = (counts[type][key] ?? 0) + 1
  }
  return counts
}

// ---- level 3 ----------------------------------------------------------
/**
 * The follow-ups: null is its own type, and every value is kept as itself.
 * @param {Array} arr
 * @returns {Map<string, Map<*, number>>}
 */
function countByTypeExact(arr) {
  const counts = new Map()
  for (const value of flattenDeep(arr)) {
    const type = value === null ? 'null' : typeof value
    if (!counts.has(type)) counts.set(type, new Map())
    // A Map keeps the value itself as the key: a symbol stays a symbol, two
    // objects stay two objects, and NaN matches NaN.
    const inner = counts.get(type)
    inner.set(value, (inner.get(value) ?? 0) + 1)
  }
  return counts
}
