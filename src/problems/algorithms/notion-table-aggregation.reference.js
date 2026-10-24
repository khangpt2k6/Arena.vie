// Group by key in one pass with a Map, then sort the keys once. For several
// aggregations, keep one small running state per key (count, sum, min, max)
// and derive every answer from it at the end: AVG is sum / count, never an
// average of averages. The same state is what lets rows arrive in batches,
// since each batch only folds its own rows into it.

const FINISH = {
  SUM: (count, total) => total,
  COUNT: (count) => count,
  MIN: (count, total, low) => low,
  MAX: (count, total, low, high) => high,
  AVG: (count, total) => total / count,
}

function fold(state, rows) {
  for (const [key, value] of rows) {
    const entry = state.get(key)
    if (entry === undefined) {
      state.set(key, [1, value, value, value])
    } else {
      entry[0] += 1
      entry[1] += value
      if (value < entry[2]) entry[2] = value
      if (value > entry[3]) entry[3] = value
    }
  }
}

function table(state, ops) {
  const finishers = ops.map((op) => FINISH[op])
  // Keys are strings, so the default sort compares them character by character.
  return [...state.keys()].sort().map((key) => {
    const [count, total, low, high] = state.get(key)
    return [key, ...finishers.map((finish) => finish(count, total, low, high))]
  })
}

// ---- level 1 ----------------------------------------------------------
/**
 * @param {Array<[string, number]>} rows
 * @return {Array<[string, number]>}
 */
var aggregateTable = function(rows) {
  const totals = new Map()
  for (const [key, value] of rows) totals.set(key, (totals.get(key) ?? 0) + value)
  return [...totals.keys()].sort().map((key) => [key, totals.get(key)])
}

// ---- level 2 ----------------------------------------------------------
/**
 * @param {Array<[string, number]>} rows
 * @param {string[]} ops
 * @return {Array<Array<string|number>>}
 */
var aggregateMany = function(rows, ops) {
  const state = new Map()
  fold(state, rows)
  return table(state, ops)
}

// ---- level 3 ----------------------------------------------------------
/**
 * @param {Array<Array<[string, number]>>} batches
 * @param {string[]} ops
 * @return {Array<Array<Array<string|number>>>}
 */
var aggregateBatches = function(batches, ops) {
  const state = new Map()
  const tables = []
  for (const batch of batches) {
    fold(state, batch)
    tables.push(table(state, ops))
  }
  return tables
}
