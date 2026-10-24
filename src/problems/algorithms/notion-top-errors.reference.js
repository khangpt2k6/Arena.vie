// Parse, filter, count, sort. A record counts when its timestamp is in
// [startTime, endTime), its status is 400 or more, and it carries an error
// string. Ranking is by count, highest first, then by error name. For many
// windows over the same logs, keep each error's timestamps sorted and count a
// window with two binary searches instead of rescanning the records.

function errorOf(record) {
  if (!Number.isInteger(record.timestamp) || !Number.isInteger(record.status)) return null
  if (record.status < 400) return null
  const error = record.error
  return typeof error === 'string' && error !== '' ? error : null
}

function rank(counts, k) {
  const ranked = [...counts.entries()].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0))
  return ranked.slice(0, k).map(([error, count]) => [error, count])
}

function countWindow(records, startTime, endTime) {
  const counts = new Map()
  for (const record of records) {
    const error = errorOf(record)
    if (error !== null && startTime <= record.timestamp && record.timestamp < endTime) {
      counts.set(error, (counts.get(error) ?? 0) + 1)
    }
  }
  return counts
}

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

// First index whose value is >= target.
function lowerBound(sorted, target) {
  let lo = 0
  let hi = sorted.length
  while (lo < hi) {
    const mid = (lo + hi) >> 1
    if (sorted[mid] < target) lo = mid + 1
    else hi = mid
  }
  return lo
}

// ---- level 1 ----------------------------------------------------------
/**
 * @param {string} logs
 * @param {number} startTime
 * @param {number} endTime
 * @param {number} k
 * @return {Array<[string, number]>}
 */
var topErrors = function(logs, startTime, endTime, k) {
  return rank(countWindow(JSON.parse(logs), startTime, endTime), k)
}

// ---- level 2 ----------------------------------------------------------
/**
 * @param {string[]} lines
 * @param {number} startTime
 * @param {number} endTime
 * @param {number} k
 * @return {Array<[string, number]>}
 */
var topErrorsFromLines = function(lines, startTime, endTime, k) {
  const records = []
  for (const line of lines) {
    let record
    try {
      record = JSON.parse(line)
    } catch {
      continue
    }
    if (isRecord(record)) records.push(record)
  }
  return rank(countWindow(records, startTime, endTime), k)
}

// ---- level 3 ----------------------------------------------------------
/**
 * @param {string} logs
 * @param {number[][]} queries
 * @return {Array<Array<[string, number]>>}
 */
var topErrorsMany = function(logs, queries) {
  const times = new Map()
  for (const record of JSON.parse(logs)) {
    const error = errorOf(record)
    if (error === null) continue
    if (!times.has(error)) times.set(error, [])
    times.get(error).push(record.timestamp)
  }
  for (const stamps of times.values()) stamps.sort((a, b) => a - b)
  return queries.map(([startTime, endTime, k]) => {
    const counts = new Map()
    for (const [error, stamps] of times) {
      const count = lowerBound(stamps, endTime) - lowerBound(stamps, startTime)
      if (count > 0) counts.set(error, count)
    }
    return rank(counts, k)
  })
}
