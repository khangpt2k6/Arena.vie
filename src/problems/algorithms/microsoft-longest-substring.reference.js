// Three sliding windows over one string. The right end walks forward one
// character at a time, and the left end only ever moves forward too, so each
// level is one pass: every character enters the window once and leaves once.

// ---- level 1 ----------------------------------------------------------
/**
 * @param {string} s
 * @return {number}
 */
var lengthOfLongestSubstring = function(s) {
  // Where each character was last seen. A repeat inside the window pulls the
  // left end to just past the earlier copy; a repeat already left behind
  // (before `left`) changes nothing.
  const lastSeen = new Map()
  let left = 0
  let best = 0
  for (let right = 0; right < s.length; right += 1) {
    const ch = s[right]
    if (lastSeen.has(ch) && lastSeen.get(ch) >= left) left = lastSeen.get(ch) + 1
    lastSeen.set(ch, right)
    best = Math.max(best, right - left + 1)
  }
  return best
}

// ---- level 2 ----------------------------------------------------------
/**
 * @param {string} s
 * @param {number} k
 * @return {number}
 */
var lengthOfLongestSubstringKDistinct = function(s, k) {
  // How many times each character sits in the window. When a new character
  // pushes the count of distinct ones past k, shrink from the left until one
  // of them drops out completely.
  const counts = new Map()
  let left = 0
  let best = 0
  for (let right = 0; right < s.length; right += 1) {
    const ch = s[right]
    counts.set(ch, (counts.get(ch) ?? 0) + 1)
    while (counts.size > k) {
      const out = s[left]
      counts.set(out, counts.get(out) - 1)
      if (counts.get(out) === 0) counts.delete(out)
      left += 1
    }
    best = Math.max(best, right - left + 1)
  }
  return best
}

// ---- level 3 ----------------------------------------------------------
/**
 * @param {string} s
 * @param {string} t
 * @return {string}
 */
var minWindow = function(s, t) {
  // `need` is what the window still owes, per character. `missing` is the
  // total still owed, so "the window covers t" is one comparison.
  const need = new Map()
  for (const ch of t) need.set(ch, (need.get(ch) ?? 0) + 1)
  let missing = t.length
  let left = 0
  let bestStart = 0
  let bestLen = 0
  for (let right = 0; right < s.length; right += 1) {
    const ch = s[right]
    const owed = need.get(ch) ?? 0
    if (owed > 0) missing -= 1
    need.set(ch, owed - 1)
    if (missing > 0) continue
    // The window covers t. Drop characters from the left while it still
    // does: those are the ones the window holds a spare of.
    while (need.get(s[left]) < 0) {
      need.set(s[left], need.get(s[left]) + 1)
      left += 1
    }
    const length = right - left + 1
    if (bestLen === 0 || length < bestLen) {
      bestStart = left
      bestLen = length
    }
    // Give up the left character, which t needs, and look for the next window
    // that covers t again.
    need.set(s[left], need.get(s[left]) + 1)
    missing += 1
    left += 1
  }
  return s.slice(bestStart, bestStart + bestLen)
}
