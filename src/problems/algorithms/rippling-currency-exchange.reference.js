// Three questions over one list of one-way quotes. Every walk follows the
// quotes forwards, so the useful index is from -> [[to, value]]. Nothing adds
// the reverse edge: a quote says nothing about converting back. The walks use
// an explicit stack or queue, so a chain of 5,000 quotes never depends on how
// deep the call stack can go.

function quotesFrom(pairs, values) {
  const out = new Map()
  pairs.forEach(([base, quote], i) => {
    if (!out.has(base)) out.set(base, [])
    out.get(base).push([quote, values[i]])
  })
  return out
}

/** Best rate from source into every currency it reaches, and where it came from. */
function bestRates(out, source) {
  const reached = new Set([source])
  const stack = [source]
  while (stack.length > 0) {
    const here = stack.pop()
    for (const [there] of out.get(here) || []) {
      if (!reached.has(there)) {
        reached.add(there)
        stack.push(there)
      }
    }
  }
  // Settle a currency only after every quote into it from the reached part
  // (Kahn's algorithm started at source), so its best rate is final before it
  // passes it on. Quotes from currencies source cannot reach never count.
  const waiting = new Map()
  for (const here of reached) {
    for (const [there] of out.get(here) || []) {
      waiting.set(there, (waiting.get(there) || 0) + 1)
    }
  }
  const best = new Map([[source, 1]])
  const cameFrom = new Map()
  const queue = [source]
  for (let at = 0; at < queue.length; at += 1) {
    const here = queue[at]
    for (const [there, value] of out.get(here) || []) {
      const rate = best.get(here) * value
      if (rate > (best.get(there) || 0)) {
        best.set(there, rate)
        cameFrom.set(there, here)
      }
      waiting.set(there, waiting.get(there) - 1)
      if (waiting.get(there) === 0) queue.push(there)
    }
  }
  return [best, cameFrom]
}

// ---- level 1 ----------------------------------------------------------
/**
 * @param {string[][]} pairs
 * @param {number[]} values
 * @param {string} source
 * @param {string} target
 * @return {number}
 */
var convert = function(pairs, values, source, target) {
  if (source === target) return 1
  const out = quotesFrom(pairs, values)
  // At most one route leads anywhere, so the first rate found is the rate.
  const rate = new Map([[source, 1]])
  const stack = [source]
  while (stack.length > 0) {
    const here = stack.pop()
    for (const [there, value] of out.get(here) || []) {
      if (!rate.has(there)) {
        rate.set(there, rate.get(here) * value)
        stack.push(there)
      }
    }
  }
  return rate.has(target) ? rate.get(target) : -1
}

// ---- level 2 ----------------------------------------------------------
/**
 * @param {string[][]} pairs
 * @param {number[]} values
 * @param {string} source
 * @param {string} target
 * @return {number}
 */
var bestRate = function(pairs, values, source, target) {
  if (source === target) return 1
  const [best] = bestRates(quotesFrom(pairs, values), source)
  return best.has(target) ? best.get(target) : -1
}

// ---- level 3 ----------------------------------------------------------
/**
 * @param {string[][]} pairs
 * @param {number[]} values
 * @param {string} source
 * @param {string} target
 * @return {string[]}
 */
var bestRoute = function(pairs, values, source, target) {
  if (source === target) return [source]
  const [best, cameFrom] = bestRates(quotesFrom(pairs, values), source)
  if (!best.has(target)) return []
  const route = [target]
  while (route[route.length - 1] !== source) route.push(cameFrom.get(route[route.length - 1]))
  return route.reverse()
}
