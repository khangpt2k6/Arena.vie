// Level 1 is a breadth first walk from the CEO: the last level it reaches is
// the height. Level 2 works bottom up over the same order. Each employee
// learns how many levels its kept subtree spans; when that reaches h - 1 it
// is promoted, since a direct report of the CEO starts at level 2 and can
// hold exactly h - 1 levels. Promoting the highest such employee covers the
// most below it, which is why the greedy is optimal.

/** Every employee in breadth first order from the CEO, with its manager. */
function walk(n, managers, reportees) {
  const reports = Array.from({ length: n + 1 }, () => [])
  managers.forEach((manager, index) => reports[manager].push(reportees[index]))
  const order = [1]
  const boss = new Array(n + 1).fill(0)
  for (let at = 0; at < order.length; at += 1) {
    for (const report of reports[order[at]]) {
      boss[report] = order[at]
      order.push(report)
    }
  }
  return { order, boss }
}

// ---- level 1 ----------------------------------------------------------
/**
 * @param {number} n
 * @param {number[]} managers
 * @param {number[]} reportees
 * @return {number}
 */
var orgHeight = function(n, managers, reportees) {
  const { order, boss } = walk(n, managers, reportees)
  const level = new Array(n + 1).fill(0)
  level[1] = 1
  let deepest = 1
  for (const employee of order.slice(1)) {
    level[employee] = level[boss[employee]] + 1
    deepest = Math.max(deepest, level[employee])
  }
  return deepest
}

// ---- level 2 ----------------------------------------------------------
/**
 * @param {number} n
 * @param {number[]} managers
 * @param {number[]} reportees
 * @param {number} h
 * @return {number}
 */
var minPromotions = function(n, managers, reportees, h) {
  if (h === 1) return n === 1 ? 0 : -1 // nobody fits below the CEO
  const { order, boss } = walk(n, managers, reportees)
  const span = new Array(n + 1).fill(0) // levels the employee's kept subtree spans
  let promotions = 0
  for (let at = order.length - 1; at >= 1; at -= 1) {
    const employee = order[at]
    span[employee] += 1 // the employee itself, below its deepest kept report
    if (span[employee] === h - 1 && boss[employee] !== 1) {
      promotions += 1 // promote it: its subtree leaves its manager's span
    } else {
      span[boss[employee]] = Math.max(span[boss[employee]], span[employee])
    }
  }
  return promotions
}
