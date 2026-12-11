// Count flight records per user, then answer "where was this user at this
// time" by sorting each user's flights once and binary searching the
// departure times.

// A flight row is [departureAirport, departureTime, arrivalAirport, arrivalTime, userId].
// The times are ISO-8601 UTC strings of one fixed shape, so comparing them as
// strings compares them as moments.

// ---- level 1 ----------------------------------------------------------
/**
 * @param {string[][]} flights
 * @return {string}
 */
var mostFlights = function(flights) {
  const counts = new Map()
  for (const flight of flights) counts.set(flight[4], (counts.get(flight[4]) || 0) + 1)
  // Most records first, then the smaller id. Empty input has no winner.
  let best = ''
  let bestCount = 0
  for (const [user, count] of counts) {
    if (count > bestCount || (count === bestCount && user < best)) {
      best = user
      bestCount = count
    }
  }
  return best
}

// ---- level 2 ----------------------------------------------------------
/**
 * @param {string[][]} flights
 */
var FlightTracker = function(flights) {
  // user -> that user's flights, sorted by departure. A user's flights never
  // overlap, so this is also the order they were flown in.
  this.trips = new Map()
  for (const [origin, departs, destination, arrives, user] of flights) {
    if (!this.trips.has(user)) this.trips.set(user, [])
    this.trips.get(user).push({ departs, arrives, origin, destination })
  }
  for (const trips of this.trips.values()) {
    trips.sort((a, b) => (a.departs < b.departs ? -1 : a.departs > b.departs ? 1 : 0))
  }
}

/**
 * @param {string} userId
 * @param {string} time
 * @return {string}
 */
FlightTracker.prototype.locationAt = function(userId, time) {
  const trips = this.trips.get(userId)
  if (!trips) return 'unknown'
  // Binary search for the last flight that has left by `time`.
  let lo = 0
  let hi = trips.length
  while (lo < hi) {
    const mid = (lo + hi) >> 1
    if (trips[mid].departs <= time) lo = mid + 1
    else hi = mid
  }
  if (lo === 0) return trips[0].origin // still waiting at the first airport
  const trip = trips[lo - 1]
  if (time < trip.arrives) return trip.origin + '->' + trip.destination // in the air
  return trip.destination
}

/**
 * Your FlightTracker object will be instantiated and called as such:
 * var obj = new FlightTracker(flights)
 * var param_1 = obj.locationAt(userId, time)
 */
