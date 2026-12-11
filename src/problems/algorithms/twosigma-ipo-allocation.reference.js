// Work through the prices from the highest down. Inside one price the round
// robin never has to be played out share by share: if the shares left cover
// one each, every bidder at that price gets something; if not, only the
// earliest few do.

/**
 * @param {number[][]} bids
 * @param {number} totalShares
 * @return {number[]}
 */
var getResults = function(bids, totalShares) {
  let left = totalShares
  const unserved = []
  for (const group of byPriceDescending(bids)) {
    unserved.push(...missedOut(group, left))
    const wanted = group.reduce((sum, bid) => sum + bid[1], 0)
    left -= Math.min(left, wanted)
  }
  return unserved.sort((a, b) => a - b)
}

function byPriceDescending(bids) {
  const groups = new Map()
  for (const bid of bids) {
    if (!groups.has(bid[2])) groups.set(bid[2], [])
    groups.get(bid[2]).push(bid)
  }
  const prices = [...groups.keys()].sort((a, b) => b - a)
  return prices.map((price) => groups.get(price))
}

// The first lap hands one share to each bidder in timestamp order, so exactly
// the first `left` bidders get anything when shares are short.
function missedOut(group, left) {
  if (left >= group.length) return []
  const inLine = [...group].sort((a, b) => a[3] - b[3])
  return inLine.slice(left).map((bid) => bid[0])
}
