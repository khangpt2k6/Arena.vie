// Degrees of connection in a social graph. Level 1 is a breadth first search
// for the distance. Level 2 returns the chain itself, and visiting neighbours
// in name order makes the first chain found the alphabetically smallest one.
// Level 3 counts mutual connections of the people two steps away.

function neighbours(graph, user) {
  return Object.prototype.hasOwnProperty.call(graph, user) ? graph[user] : []
}

// Plain code unit order, the same as Python's. localeCompare is not.
function byName(a, b) {
  return a < b ? -1 : a > b ? 1 : 0
}

// ---- level 1 ----------------------------------------------------------
/**
 * @param {Object<string, string[]>} graph
 * @param {string} userA
 * @param {string} userB
 * @return {number}
 */
var connectionDistance = function(graph, userA, userB) {
  if (userA === userB) return 0
  const seen = new Set([userA])
  let frontier = [userA]
  let distance = 0
  while (frontier.length > 0) {
    distance += 1
    const next = []
    for (const user of frontier) {
      for (const friend of neighbours(graph, user)) {
        if (friend === userB) return distance
        if (!seen.has(friend)) {
          seen.add(friend)
          next.push(friend)
        }
      }
    }
    frontier = next
  }
  return -1
}

// ---- level 2 ----------------------------------------------------------
/**
 * @param {Object<string, string[]>} graph
 * @param {string} userA
 * @param {string} userB
 * @return {string[]}
 */
var connectionPath = function(graph, userA, userB) {
  if (userA === userB) return [userA]
  // A FIFO queue that expands neighbours in name order reaches every user
  // first along its alphabetically smallest shortest chain, so the parent
  // recorded at discovery is the right one.
  const parent = new Map([[userA, null]])
  const queue = [userA]
  for (let head = 0; head < queue.length; head += 1) {
    const user = queue[head]
    for (const friend of [...neighbours(graph, user)].sort(byName)) {
      if (parent.has(friend)) continue
      parent.set(friend, user)
      if (friend === userB) {
        const chain = [friend]
        while (parent.get(chain[chain.length - 1]) !== null) chain.push(parent.get(chain[chain.length - 1]))
        return chain.reverse()
      }
      queue.push(friend)
    }
  }
  return []
}

// ---- level 3 ----------------------------------------------------------
/**
 * @param {Object<string, string[]>} graph
 * @param {string} user
 * @param {number} k
 * @return {string[]}
 */
var suggestFriends = function(graph, user, k) {
  const friends = new Set(neighbours(graph, user))
  const mutual = new Map()
  for (const friend of friends) {
    for (const candidate of neighbours(graph, friend)) {
      if (candidate !== user && !friends.has(candidate)) {
        mutual.set(candidate, (mutual.get(candidate) || 0) + 1)
      }
    }
  }
  const ranked = [...mutual.keys()].sort((a, b) => mutual.get(b) - mutual.get(a) || byName(a, b))
  return ranked.slice(0, k)
}
