// Dasher pay. Paying 30 cents a minute for every ongoing order is the same as
// paying each order 30 cents for every minute it was ongoing, so the total is
// a sum over orders. Peak minutes pay that order-minute twice. Level 3 is
// about the data, not the maths: clean it first, then reuse level 2.

const RATE = 30 // cents per minute per ongoing order

const minute = (clock) => Number(clock.slice(0, 2)) * 60 + Number(clock.slice(3))

// before[t] = how many peak minutes fall before minute t, for 0..1440.
const peakBefore = (peaks) => {
  const peak = new Array(1440).fill(0)
  for (const [start, end] of peaks) {
    for (let m = minute(start); m < minute(end); m++) peak[m] = 1
  }
  const before = new Array(1441).fill(0)
  for (let m = 0; m < 1440; m++) before[m + 1] = before[m] + peak[m]
  return before
}

// spans: [accepted minute, fulfilled minute] for each paid order.
const pay = (spans, peaks) => {
  const before = peakBefore(peaks)
  let total = 0
  for (const [start, end] of spans) total += RATE * (end - start + before[end] - before[start])
  return total
}

const spansOf = (events) => {
  const accepted = new Map()
  const spans = []
  for (const [clock, order, status] of events) {
    if (status === 'ACCEPTED') accepted.set(order, minute(clock))
    else spans.push([accepted.get(order), minute(clock)])
  }
  return spans
}

// ---- level 1 ----------------------------------------------------------
/**
 * @param {string[][]} events
 * @return {number}
 */
var dasherPay = function(events) {
  return pay(spansOf(events), [])
}

// ---- level 2 ----------------------------------------------------------
/**
 * @param {string[][]} events
 * @param {string[][]} peaks
 * @return {number}
 */
var dasherPayWithPeaks = function(events, peaks) {
  return pay(spansOf(events), peaks)
}

// ---- level 3 ----------------------------------------------------------
/**
 * @param {string[][]} events
 * @param {string[][]} peaks
 * @return {number}
 */
var dasherPayout = function(events, peaks) {
  // Keep the earliest time per (order, status): a resent event repeats one
  // already seen. Then pay only orders with both ends, in the right order,
  // and never cancelled. Other statuses carry no pay data.
  const first = new Map() // order -> Map(status -> earliest minute)
  for (const [clock, order, status] of events) {
    if (!first.has(order)) first.set(order, new Map())
    const seen = first.get(order)
    const m = minute(clock)
    if (!seen.has(status) || m < seen.get(status)) seen.set(status, m)
  }
  const spans = []
  for (const seen of first.values()) {
    if (!seen.has('ACCEPTED') || !seen.has('FULFILLED') || seen.has('CANCELED')) continue
    const start = seen.get('ACCEPTED')
    const end = seen.get('FULFILLED')
    if (end >= start) spans.push([start, end])
  }
  return pay(spans, peaks)
}
