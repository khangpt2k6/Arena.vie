// Walk the days in order. A rain on a lake that is already full needs a dry
// day between its last rain and today; take the earliest one still free. The
// "earliest free dry day at or after x" lookup is a union-find over the days,
// where every day that is not a free dry day points past itself.

/**
 * @param {number[]} rains
 * @return {number[]}
 */
var avoidFlood = function(rains) {
  const n = rains.length
  // next[d] leads to the first free dry day >= d, or n if there is none.
  const next = new Int32Array(n + 1)
  for (let d = 0; d < n; d += 1) next[d] = rains[d] === 0 ? d : d + 1
  next[n] = n

  const freeFrom = (start) => {
    let root = start
    while (next[root] !== root) root = next[root]
    let day = start
    while (next[day] !== root) {
      const after = next[day]
      next[day] = root // path compression
      day = after
    }
    return root
  }

  const answer = new Array(n).fill(1) // a dry day nobody needs dries lake 1
  const lastRain = new Map() // lake -> the day it last filled
  for (let day = 0; day < n; day += 1) {
    const lake = rains[day]
    if (lake === 0) continue
    answer[day] = -1
    if (lastRain.has(lake)) {
      const dry = freeFrom(lastRain.get(lake) + 1)
      if (dry > day) return [] // no free dry day since it filled
      answer[dry] = lake
      next[dry] = dry + 1 // used up
    }
    lastRain.set(lake, day)
  }
  return answer
}
