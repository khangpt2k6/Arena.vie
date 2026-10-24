// One pass to sum each student's grades and count them, then the largest
// average. Averages are compared as fractions (a * d against c * b), so no
// float rounding can make two different averages look equal.

/**
 * @param {string[]} records
 * @return {string}
 */
var bestStudent = function(records) {
  const total = new Map()
  const count = new Map()
  for (const record of records) {
    const cut = record.lastIndexOf(': ')
    const name = record.slice(0, cut)
    const grade = Number(record.slice(cut + 2))
    total.set(name, (total.get(name) || 0) + grade)
    count.set(name, (count.get(name) || 0) + 1)
  }
  let best = null
  for (const name of total.keys()) {
    if (best === null || total.get(name) * count.get(best) > total.get(best) * count.get(name)) {
      best = name
    }
  }
  return best
}
