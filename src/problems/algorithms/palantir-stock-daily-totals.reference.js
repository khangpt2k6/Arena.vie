// Total of several stocks' prices on every day that appears anywhere, where
// a stock with no price that day keeps its last one (or its first one, on
// days before it has any).

// "10/2" sorts after "9/30" as numbers, not as text.
function calendarOrder(a, b) {
  const [monthA, dateA] = a.split('/').map(Number)
  const [monthB, dateB] = b.split('/').map(Number)
  return monthA - monthB || dateA - dateB
}

// One stock's price on every day in days. Both lists are in calendar order,
// so one pointer walks the records as the days go by.
function filled(records, days) {
  const prices = []
  let current = records[0][1] // stands in on days before the first record
  let upcoming = 0
  for (const day of days) {
    if (upcoming < records.length && records[upcoming][0] === day) {
      current = records[upcoming][1]
      upcoming += 1
    }
    prices.push(current)
  }
  return prices
}

/**
 * @param {Array<Array<[string, number]>>} priceLists
 * @return {Array<[string, number]>}
 */
var dailyTotals = function(priceLists) {
  const seen = new Set()
  for (const records of priceLists) {
    for (const [day] of records) seen.add(day)
  }
  const days = [...seen].sort(calendarOrder)
  const totals = new Array(days.length).fill(0)
  for (const records of priceLists) {
    filled(records, days).forEach((price, index) => {
      totals[index] += price
    })
  }
  return days.map((day, index) => [day, totals[index]])
}
