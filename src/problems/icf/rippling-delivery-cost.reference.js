// Money never touches a fractional float here. A delivery costs
// hourlyRateCents * seconds / 3600 cents, so every amount is kept as the
// exact integer numerator rate * seconds (call it rate-seconds), and divided
// by 3600 only when it is shown, rounded half up once. The constraints keep
// every sum under 2^53, so plain numbers stay exact integers.
//
// Level 2 pays by end time, so unpaid deliveries sit in a min-heap keyed on
// their end and each one is popped exactly once. Level 3 is a sweep line over
// the deliveries that touch the 24 hour window. Level 4 gives each driver a
// rate history, and a delivery is priced once, when it is recorded, at the
// rate in effect when it started.

const RATE_SECONDS_PER_CENT = 3600 // cents per hour times seconds, per cent
const WINDOW_SECONDS = 24 * 60 * 60

/** An exact amount in rate-seconds as dollars, rounded half up to the cent. */
function dollars(rateSeconds) {
  const rest = rateSeconds % RATE_SECONDS_PER_CENT
  let cents = (rateSeconds - rest) / RATE_SECONDS_PER_CENT
  if (rest * 2 >= RATE_SECONDS_PER_CENT) cents += 1
  const whole = (cents - (cents % 100)) / 100
  return `${whole}.${String(cents % 100).padStart(2, '0')}`
}

/** A driver's rates over time. Each rate applies from its effective time on. */
class Driver {
  #times = [0] // effective times, ascending
  #rates

  constructor(rateCents) {
    this.#rates = [rateCents]
  }

  /** The first index whose effective time is above t, by binary search. */
  #after(t) {
    let lo = 0
    let hi = this.#times.length
    while (lo < hi) {
      const mid = (lo + hi) >> 1
      if (this.#times[mid] <= t) lo = mid + 1
      else hi = mid
    }
    return lo
  }

  setRate(rateCents, effective) {
    const at = this.#after(effective)
    if (at > 0 && this.#times[at - 1] === effective) {
      this.#rates[at - 1] = rateCents // the later update for a time wins
    } else {
      this.#times.splice(at, 0, effective)
      this.#rates.splice(at, 0, rateCents)
    }
  }

  /** The exact cost of one delivery at the rate when it started, in rate-seconds. */
  cost(start, end) {
    return this.#rates[this.#after(start) - 1] * (end - start)
  }
}

/** A binary min-heap of [end, cost] pairs, ordered by end. */
class MinHeap {
  #items = []

  get size() {
    return this.#items.length
  }

  peek() {
    return this.#items[0]
  }

  push(item) {
    const items = this.#items
    items.push(item)
    let at = items.length - 1
    while (at > 0) {
      const parent = (at - 1) >> 1
      if (items[parent][0] <= items[at][0]) break
      ;[items[parent], items[at]] = [items[at], items[parent]]
      at = parent
    }
  }

  pop() {
    const items = this.#items
    const top = items[0]
    const last = items.pop()
    if (items.length > 0) {
      items[0] = last
      let at = 0
      for (;;) {
        const left = 2 * at + 1
        const right = left + 1
        let low = at
        if (left < items.length && items[left][0] < items[low][0]) low = left
        if (right < items.length && items[right][0] < items[low][0]) low = right
        if (low === at) break
        ;[items[low], items[at]] = [items[at], items[low]]
        at = low
      }
    }
    return top
  }
}

/**
 * Unpaid deliveries, earliest end first. Paying up to a time pops exactly the
 * deliveries it settles and never looks at the rest.
 */
class PayQueue {
  #heap = new MinHeap()
  #unpaid = 0

  add(end, cost) {
    this.#heap.push([end, cost])
    this.#unpaid += cost
  }

  /** Pay every delivery that ended by upTo and return what they cost. */
  settle(upTo) {
    let paid = 0
    while (this.#heap.size > 0 && this.#heap.peek()[0] <= upTo) {
      paid += this.#heap.pop()[1]
    }
    this.#unpaid -= paid
    return paid
  }

  unpaid() {
    return this.#unpaid
  }
}

/** Every delivery's time span, to ask how many overlapped. */
class ActivityLog {
  #spans = []

  add(start, end) {
    this.#spans.push([start, end])
  }

  /**
   * The most spans in progress at one instant t, low <= t <= high. A span is
   * in progress at t when start <= t < end. An end sorts before a start at
   * the same instant, so back to back deliveries never overlap.
   */
  peak(low, high) {
    const events = []
    for (const [start, end] of this.#spans) {
      if (start <= high && end > low) {
        events.push([Math.max(start, low), 1])
        events.push([end, -1])
      }
    }
    events.sort((a, b) => a[0] - b[0] || a[1] - b[1])
    let best = 0
    let active = 0
    for (const [, change] of events) {
      active += change
      best = Math.max(best, active)
    }
    return best
  }
}

class DeliveryCostTracker {
  #drivers = new Map() // id -> Driver
  #total = 0 // rate-seconds, paid or not
  #queue = new PayQueue()
  #log = new ActivityLog()

  // ---- level 1 ----------------------------------------------------------
  addDriver(driverId, hourlyRateCents) {
    if (this.#drivers.has(driverId)) return false
    this.#drivers.set(driverId, new Driver(hourlyRateCents))
    return true
  }

  recordDelivery(driverId, startTime, endTime) {
    const driver = this.#drivers.get(driverId)
    if (driver === undefined || endTime <= startTime) return false
    const cost = driver.cost(startTime, endTime)
    this.#total += cost
    this.#queue.add(endTime, cost)
    this.#log.add(startTime, endTime)
    return true
  }

  getTotalCost() {
    return dollars(this.#total)
  }

  // ---- level 2 ----------------------------------------------------------
  payUpTo(upToTime) {
    return dollars(this.#queue.settle(upToTime))
  }

  getTotalCostUnpaid() {
    return dollars(this.#queue.unpaid())
  }

  // ---- level 3 ----------------------------------------------------------
  maxActiveDrivers(currentTime) {
    return this.#log.peak(currentTime - WINDOW_SECONDS, currentTime)
  }

  // ---- level 4 ----------------------------------------------------------
  updateDriverRate(driverId, hourlyRateCents, effectiveTime) {
    const driver = this.#drivers.get(driverId)
    if (driver === undefined) return false
    driver.setRate(hourlyRateCents, effectiveTime)
    return true
  }
}
