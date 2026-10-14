// Median of Two Sorted Arrays wearing a payroll export. Two things change:
// every number is inside a string, and the lists run from the highest salary
// down. Read a salary only when the search asks for it, through an index that
// counts from the low end, and LeetCode 4's binary search works unchanged.
//
// Level 2 has a team per list, where one cut no longer fixes the others, so
// it binary searches the salary value and counts how many are at most it.

const MAX_SALARY = 10000000

// '  $185000 , Priya Shah , Account Executive' -> 185000.
function salaryOf(entry) {
  let field = entry.split(',', 1)[0].trim()
  if (field.startsWith('$')) field = field.slice(1)
  return Number(field)
}

// The i-th lowest salary on a team listed highest first.
function ascending(team, i) {
  return salaryOf(team[team.length - 1 - i])
}

// How many salaries on a team are at most x, by binary search.
function countAtMost(team, x) {
  let lo = 0
  let hi = team.length // ends at the first entry whose salary is at most x
  while (lo < hi) {
    const mid = (lo + hi) >> 1
    if (salaryOf(team[mid]) <= x) hi = mid
    else lo = mid + 1
  }
  return team.length - lo
}

// ---- level 1 ----------------------------------------------------------
/**
 * @param {string[]} sales
 * @param {string[]} marketing
 * @return {number}
 */
var medianSalary = function(sales, marketing) {
  const [a, b] = sales.length <= marketing.length ? [sales, marketing] : [marketing, sales]
  const m = a.length
  const n = b.length
  const half = Math.floor((m + n + 1) / 2) // the low side gets the extra one when odd
  let lo = 0
  let hi = m
  while (lo <= hi) {
    const i = Math.floor((lo + hi) / 2) // how many of the shorter team's lowest go low
    const j = half - i
    // An empty side is an infinity, so it never decides a comparison.
    const lowA = i > 0 ? ascending(a, i - 1) : -Infinity
    const highA = i < m ? ascending(a, i) : Infinity
    const lowB = j > 0 ? ascending(b, j - 1) : -Infinity
    const highB = j < n ? ascending(b, j) : Infinity
    if (lowA > highB) {
      hi = i - 1
    } else if (lowB > highA) {
      lo = i + 1
    } else {
      if ((m + n) % 2 === 1) return Math.max(lowA, lowB)
      return (Math.max(lowA, lowB) + Math.min(highA, highB)) / 2
    }
  }
  throw new Error('a team is not sorted highest first')
}

// ---- level 2 ----------------------------------------------------------
/**
 * @param {string[][]} teams
 * @return {number}
 */
var medianSalaryAcrossTeams = function(teams) {
  const total = teams.reduce((sum, team) => sum + team.length, 0)
  // The least salary with at least k salaries at or below it.
  const kthLowest = (k) => {
    let lo = 0
    let hi = MAX_SALARY
    while (lo < hi) {
      const mid = Math.floor((lo + hi) / 2)
      const count = teams.reduce((sum, team) => sum + countAtMost(team, mid), 0)
      if (count >= k) hi = mid
      else lo = mid + 1
    }
    return lo
  }
  if (total % 2 === 1) return kthLowest((total + 1) / 2)
  return (kthLowest(total / 2) + kthLowest(total / 2 + 1)) / 2
}
