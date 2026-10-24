// Binary search on the answer. The hours needed only go down as the speed
// goes up, so the smallest speed that fits is the boundary of a sorted yes/no
// array over 1..max(orders), found in O(n log max) without building it.

/**
 * @param {number[]} orders
 * @param {number} hours
 * @return {number}
 */
var minProcessingSpeed = function(orders, hours) {
  // Every order takes at least one whole hour, so fewer hours than orders
  // can never work, however fast you are.
  if (hours < orders.length) return -1

  // An order of x items takes ceil(x / speed) whole hours. The total can
  // pass 2^31, so no bitwise tricks; doubles are exact up to 2^53.
  const fits = (speed) => {
    let total = 0
    for (const x of orders) total += Math.ceil(x / speed)
    return total <= hours
  }

  let lo = 1
  // max(orders) always fits: one hour each. A loop rather than
  // Math.max(...orders), which can overflow the call stack at 10^5 items.
  let hi = 1
  for (const x of orders) if (x > hi) hi = x
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2)
    if (fits(mid)) hi = mid
    else lo = mid + 1
  }
  return lo
}
