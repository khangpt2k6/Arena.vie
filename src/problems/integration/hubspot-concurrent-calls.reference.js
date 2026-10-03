const DAY_MS = 86_400_000
const DATASET_PATH = '/candidateTest/v3/problem/dataset'
const RESULT_PATH = '/candidateTest/v3/problem/result'

/** One call from the dataset. Start is inclusive, end is exclusive. */
class CallRecord {
  constructor(customerId, callId, start, end) {
    this.customerId = customerId
    this.callId = callId
    this.start = start
    this.end = end
  }
}

/**
 * Every call one customer had running during one UTC day, clipped to it.
 *
 * Clipping is what keeps the answer inside the day. A call that started
 * yesterday is live from this day's midnight, so the peak of the middle day
 * of a long call can be exactly 00:00:00.000.
 */
class DayPeak {
  #customerId
  #day
  #pieces = []

  constructor(customerId, day) {
    this.#customerId = customerId
    this.#day = day
  }

  add(call) {
    const midnight = this.#day * DAY_MS
    const start = Math.max(call.start, midnight)
    const end = Math.min(call.end, midnight + DAY_MS)
    this.#pieces.push({ start, end, callId: call.callId })
  }

  toJson() {
    // An end sorts before a start at the same instant (0 before 1), so two
    // calls that only touch are never counted as overlapping.
    const events = [
      ...this.#pieces.map((piece) => [piece.start, 1]),
      ...this.#pieces.map((piece) => [piece.end, 0]),
    ].sort((a, b) => a[0] - b[0] || a[1] - b[1])
    let live = 0
    let best = 0
    let peak = null
    for (const [at, isStart] of events) {
      live += isStart ? 1 : -1
      if (live > best) {
        best = live
        peak = at
      }
    }
    return {
      customerId: this.#customerId,
      date: new Date(this.#day * DAY_MS).toISOString().slice(0, 10),
      maxConcurrentCalls: best,
      timestamp: peak,
      // The peak is a piece start inside the day, so every piece live at it
      // starts at or before it and ends after it.
      callIds: this.#pieces
        .filter((piece) => piece.start <= peak && peak < piece.end)
        .map((piece) => piece.callId),
    }
  }
}

/** Fetches the call records once, computes the daily peaks and posts them. */
class ConcurrencyReport {
  #client

  constructor(client) {
    this.#client = client
  }

  submit() {
    const body = { results: this.#peaks().map((peak) => peak.toJson()) }
    const [status] = this.#client.post(RESULT_PATH, body)
    return status
  }

  #calls() {
    const dataset = this.#client.get(DATASET_PATH)
    return dataset.callRecords.map(
      (raw) => new CallRecord(raw.customerId, raw.callId, raw.startTimestamp, raw.endTimestamp),
    )
  }

  /** One DayPeak per (customer, UTC day) that any call is live during. */
  #peaks() {
    const days = new Map()
    for (const call of this.#calls()) {
      // end is exclusive, so a call ending exactly at midnight does not reach
      // the next day: the last millisecond it is live is end - 1.
      const last = Math.floor((call.end - 1) / DAY_MS)
      for (let day = Math.floor(call.start / DAY_MS); day <= last; day += 1) {
        const key = `${call.customerId}|${day}`
        if (!days.has(key)) days.set(key, { customerId: call.customerId, day, peak: new DayPeak(call.customerId, day) })
        days.get(key).peak.add(call)
      }
    }
    return [...days.values()]
      .sort((a, b) => a.customerId - b.customerId || a.day - b.day)
      .map((entry) => entry.peak)
  }
}
