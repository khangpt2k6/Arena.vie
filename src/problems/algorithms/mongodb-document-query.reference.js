// A tiny document query engine. findKey is a depth-first search in document
// order, getPath walks a dotted path one segment at a time, and find tests
// each document against a filter: every field condition must hold, each
// operator is one small predicate, and $and / $or / $nor recurse.

const MISSING = Symbol('missing') // "no such field", which is not the same as any value

const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value)

/** The first value stored under key, depth first, fields in order. */
function search(value, key) {
  if (isObject(value)) {
    for (const [name, inner] of Object.entries(value)) {
      if (name === key) return inner
      const found = search(inner, key)
      if (found !== MISSING) return found
    }
  } else if (Array.isArray(value)) {
    for (const inner of value) {
      const found = search(inner, key)
      if (found !== MISSING) return found
    }
  }
  return MISSING
}

function walk(document, path) {
  let current = document
  for (const part of path.split('.')) {
    if (isObject(current) && Object.hasOwn(current, part)) {
      current = current[part]
    } else if (Array.isArray(current) && /^\d+$/.test(part) && Number(part) < current.length) {
      current = current[Number(part)]
    } else {
      return MISSING
    }
  }
  return current
}

/** JSON equality: same type, same value. Objects ignore key order. */
function same(a, b) {
  if (Array.isArray(a) || Array.isArray(b)) {
    return Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((x, i) => same(x, b[i]))
  }
  if (isObject(a) || isObject(b)) {
    if (!isObject(a) || !isObject(b)) return false
    const keys = Object.keys(a)
    return keys.length === Object.keys(b).length && keys.every((k) => Object.hasOwn(b, k) && same(a[k], b[k]))
  }
  return a === b
}

/** Only two numbers or two strings can be compared with $gt and friends. */
const ordered = (a, b) =>
  (typeof a === 'number' && typeof b === 'number') || (typeof a === 'string' && typeof b === 'string')

const TESTS = {
  $eq: same,
  $gt: (v, arg) => ordered(v, arg) && v > arg,
  $gte: (v, arg) => ordered(v, arg) && v >= arg,
  $lt: (v, arg) => ordered(v, arg) && v < arg,
  $lte: (v, arg) => ordered(v, arg) && v <= arg,
  $in: (v, arg) => arg.some((item) => same(v, item)),
}

const isOperators = (condition) =>
  isObject(condition) && Object.keys(condition).length > 0 && Object.keys(condition).every((k) => k.startsWith('$'))

function apply(value, op, arg) {
  if (op === '$exists') return (value !== MISSING) === arg
  if (op === '$ne') return !apply(value, '$eq', arg)
  if (op === '$nin') return !apply(value, '$in', arg)
  if (op === '$not') return !holds(value, arg)
  if (value === MISSING) return false
  const test = TESTS[op]
  if (test(value, arg)) return true
  // Level 4: an array matches when any one of its elements does.
  return Array.isArray(value) && value.some((item) => test(item, arg))
}

function holds(value, condition) {
  if (isOperators(condition)) {
    return Object.entries(condition).every(([op, arg]) => apply(value, op, arg))
  }
  return apply(value, '$eq', condition) // a plain value means equality
}

function matches(document, query) {
  return Object.entries(query).every(([key, condition]) => {
    if (key === '$and') return condition.every((part) => matches(document, part))
    if (key === '$or') return condition.some((part) => matches(document, part))
    if (key === '$nor') return !condition.some((part) => matches(document, part))
    return holds(walk(document, key), condition)
  })
}

// ---- level 1 ----------------------------------------------------------
/**
 * @param {Object} document
 * @param {string} key
 * @return {*}
 */
var findKey = function(document, key) {
  const found = search(document, key)
  return found === MISSING ? null : found
}

// ---- level 2 ----------------------------------------------------------
/**
 * @param {Object} document
 * @param {string} path
 * @return {*}
 */
var getPath = function(document, path) {
  const found = walk(document, path)
  return found === MISSING ? null : found
}

// ---- level 3 ----------------------------------------------------------
/**
 * @param {Object[]} documents
 * @param {Object} query
 * @return {number[]}
 */
var find = function(documents, query) {
  const out = []
  documents.forEach((document, i) => {
    if (matches(document, query)) out.push(i)
  })
  return out
}

// ---- level 4 ----------------------------------------------------------
// find() above already handles $and, $or, $nor, $not and arrays.
