// Dates become day numbers once (days since 1970-01-01, in UTC so no time
// zone or daylight saving shift can move them). A fixed cycle is one distinct
// gap in days. A monthly or yearly cycle cannot be a gap, because months and
// years differ in length, so it is checked on the calendar instead:
// consecutive months (or years), and every charge on its anchor day, or on
// the last day of a month too short to have it. The anchor is the largest day
// of month among the charges. A statement is grouped by merchant first, then
// each group is classified with the same function.

const DAY_MS = 86400000
const FIXED = new Map([[7, 'weekly'], [14, 'biweekly']])

const parse = (text) => {
  const [year, month, day] = text.split('-').map(Number)
  return { year, month, day, serial: Date.UTC(year, month - 1, day) / DAY_MS }
}

const monthLength = (year, month) => new Date(Date.UTC(year, month, 0)).getUTCDate()

const onAnchor = (d, anchor) => d.day === Math.min(anchor, monthLength(d.year, d.month))

const pad = (value, width) => String(value).padStart(width, '0')

const format = (year, month, day) => `${pad(year, 4)}-${pad(month, 2)}-${pad(day, 2)}`

/** [cycle, anchor]: the cycle name ("none" when there is none) and the anchor day. */
const classify = (days) => {
  const gaps = new Set()
  for (let i = 1; i < days.length; i += 1) gaps.add(days[i].serial - days[i - 1].serial)
  if (gaps.size === 1) {
    const [gap] = gaps
    if (FIXED.has(gap)) return [FIXED.get(gap), 0]
  }
  const anchor = days.reduce((most, d) => Math.max(most, d.day), 0)
  if (!days.every((d) => onAnchor(d, anchor))) return ['none', 0]
  let monthly = true
  let yearly = true
  for (let i = 1; i < days.length; i += 1) {
    const a = days[i - 1]
    const b = days[i]
    if (b.year * 12 + b.month - (a.year * 12 + a.month) !== 1) monthly = false
    if (b.year - a.year !== 1 || b.month !== a.month) yearly = false
  }
  if (monthly) return ['monthly', anchor]
  if (yearly) return ['yearly', anchor]
  return ['none', 0]
}

const nextDate = (last, cycle, anchor) => {
  if (cycle === 'weekly' || cycle === 'biweekly') {
    const next = new Date((last.serial + (cycle === 'weekly' ? 7 : 14)) * DAY_MS)
    return format(next.getUTCFullYear(), next.getUTCMonth() + 1, next.getUTCDate())
  }
  let year = last.year + 1
  let month = last.month
  if (cycle === 'monthly') {
    year = last.month === 12 ? last.year + 1 : last.year
    month = last.month === 12 ? 1 : last.month + 1
  }
  return format(year, month, Math.min(anchor, monthLength(year, month)))
}

// ---- level 1 ----------------------------------------------------------
/**
 * @param {string[]} dates
 * @return {number}
 */
var cycleDays = function(dates) {
  const days = dates.map(parse)
  const gaps = new Set()
  for (let i = 1; i < days.length; i += 1) gaps.add(days[i].serial - days[i - 1].serial)
  return gaps.size === 1 ? [...gaps][0] : -1
}

// ---- level 2 ----------------------------------------------------------
/**
 * @param {string[]} dates
 * @return {string}
 */
var billingCycle = function(dates) {
  return classify(dates.map(parse))[0]
}

// ---- level 3 ----------------------------------------------------------
/**
 * @param {string[][]} transactions
 * @return {string[][]}
 */
var recurringCharges = function(transactions) {
  const groups = new Map()
  for (const [when, merchant, amount] of transactions) {
    if (!groups.has(merchant)) groups.set(merchant, [])
    groups.get(merchant).push({ ...parse(when), amount })
  }
  const merchants = [...groups.keys()].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0))
  const found = []
  for (const merchant of merchants) {
    const charges = groups.get(merchant).sort((a, b) => a.serial - b.serial)
    if (charges.length < 3 || new Set(charges.map((c) => c.amount)).size !== 1) continue
    if (charges.some((c, i) => i > 0 && c.serial === charges[i - 1].serial)) continue
    const [cycle, anchor] = classify(charges)
    if (cycle !== 'none') found.push([merchant, cycle, nextDate(charges[charges.length - 1], cycle, anchor)])
  }
  return found
}
