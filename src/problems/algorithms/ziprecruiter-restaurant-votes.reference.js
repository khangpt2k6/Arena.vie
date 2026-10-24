// Three tallies over the same ballots: one vote per cell, then points by
// position, then a full ranking with a tie-break. Each is one pass to count
// and one sort of the distinct names, never a scan per name.

const byName = (a, b) => (a < b ? -1 : a > b ? 1 : 0)

// Ballots of different lengths make the round's answer an empty list.
const sameLength = (votes) => votes.every((ballot) => ballot.length === votes[0].length)

const leaders = (score) => {
  let best = -Infinity
  for (const total of score.values()) best = Math.max(best, total)
  const names = []
  for (const [name, total] of score) if (total === best) names.push(name)
  return names.sort(byName)
}

// In a ballot of m names, position j (0 based) is worth m - j points.
const tallyPoints = (votes) => {
  const points = new Map()
  for (const ballot of votes) {
    ballot.forEach((name, position) => {
      points.set(name, (points.get(name) || 0) + ballot.length - position)
    })
  }
  return points
}

// ---- level 1 ----------------------------------------------------------
/**
 * @param {string[][]} votes
 * @return {string[]}
 */
var mostVoted = function(votes) {
  if (!sameLength(votes)) return []
  const counts = new Map()
  for (const ballot of votes) {
    for (const name of ballot) counts.set(name, (counts.get(name) || 0) + 1)
  }
  return leaders(counts)
}

// ---- level 2 ----------------------------------------------------------
/**
 * @param {string[][]} votes
 * @return {string[]}
 */
var mostPoints = function(votes) {
  if (!sameLength(votes)) return []
  return leaders(tallyPoints(votes))
}

// ---- level 3 ----------------------------------------------------------
/**
 * @param {string[][]} votes
 * @return {string[]}
 */
var rankRestaurants = function(votes) {
  if (!sameLength(votes)) return []
  const points = tallyPoints(votes)
  const firsts = new Map()
  for (const ballot of votes) {
    if (ballot.length) firsts.set(ballot[0], (firsts.get(ballot[0]) || 0) + 1)
  }
  return [...points.keys()].sort(
    (a, b) =>
      points.get(b) - points.get(a) || (firsts.get(b) || 0) - (firsts.get(a) || 0) || byName(a, b),
  )
}
