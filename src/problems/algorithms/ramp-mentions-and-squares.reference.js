// Count the messages that mention each user with one scan per message, then
// count overlapping 2 by 2 squares by bucketing equal centers and looking only
// at the 24 nearby centers that can overlap.

const isIdChar = (ch) => (ch >= 'a' && ch <= 'z') || (ch >= '0' && ch <= '9') || ch === '_'

// ---- level 1 ----------------------------------------------------------
/**
 * @param {string[]} messages
 * @return {string[]}
 */
var countMentions = function(messages) {
  const counts = new Map()
  for (const message of messages) {
    // A set, so a user named twice in one message counts once.
    for (const user of mentioned(message)) counts.set(user, (counts.get(user) || 0) + 1)
  }
  const ranked = [...counts.keys()].sort(
    (a, b) => counts.get(b) - counts.get(a) || (a < b ? -1 : a > b ? 1 : 0),
  )
  return ranked.map((user) => user + ' ' + counts.get(user))
}

function mentioned(message) {
  const found = new Set()
  let i = 0
  while (i < message.length) {
    if (message[i] !== '@') {
      i++
      continue
    }
    i = readGroup(message, i + 1, found)
  }
  return found
}

// Reads id,id,id starting at i and returns where the group stopped.
function readGroup(message, i, found) {
  for (;;) {
    let end = i
    while (end < message.length && isIdChar(message[end])) end++
    if (end === i) return i // no id here: the group is over
    found.add(message.slice(i, end))
    if (end === message.length || message[end] !== ',') return end
    i = end + 1 // past the comma; the next round checks for an id
  }
}

// ---- level 2 ----------------------------------------------------------
/**
 * @param {number[][]} centers
 * @return {number}
 */
var countOverlappingPairs = function(centers) {
  // Coordinates reach 10^9, so the key is a string, not a packed number.
  const at = new Map()
  for (const [x, y] of centers) {
    const key = x + ',' + y
    at.set(key, (at.get(key) || 0) + 1)
  }
  let pairs = 0
  for (const [key, here] of at) {
    const [x, y] = key.split(',').map(Number)
    pairs += (here * (here - 1)) / 2 // squares on the same center
    // Half of the offsets, so each pair of different centers is counted once.
    for (let dx = 0; dx <= 2; dx++) {
      for (let dy = -2; dy <= 2; dy++) {
        if (dx === 0 && dy <= 0) continue
        pairs += here * (at.get(x + dx + ',' + (y + dy)) || 0)
      }
    }
  }
  return pairs
}
