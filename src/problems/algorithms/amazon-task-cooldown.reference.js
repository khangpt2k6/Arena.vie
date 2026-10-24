// Both levels are decided by the most frequent letter. Level 1 counts the
// frame it forces: (maxCount - 1) blocks of n + 1 slots, plus one slot for
// every letter tied for the max, unless the tasks overflow the frame. Level 2
// builds the string left to right, always placing the letter with the most
// copies left among those whose cooldown has passed.

// ---- level 1 ----------------------------------------------------------
/**
 * @param {character[]} tasks
 * @param {number} n
 * @return {number}
 */
var leastInterval = function(tasks, n) {
  const counts = new Map()
  for (const t of tasks) counts.set(t, (counts.get(t) || 0) + 1)
  const most = Math.max(...counts.values())
  let tied = 0
  for (const c of counts.values()) if (c === most) tied++
  return Math.max(tasks.length, (most - 1) * (n + 1) + tied)
}

// ---- level 2 ----------------------------------------------------------
/**
 * @param {string} s
 * @param {number} k
 * @return {string}
 */
var rearrange = function(s, k) {
  const counts = new Array(26).fill(0)
  for (let i = 0; i < s.length; i++) counts[s.charCodeAt(i) - 97]++
  const last = new Array(26).fill(-1e9) // index where each letter was last placed
  const out = []
  for (let i = 0; i < s.length; i++) {
    let best = -1
    for (let c = 0; c < 26; c++) {
      // Strict > keeps the alphabetically first letter on a tie.
      if (counts[c] && i - last[c] >= k && (best < 0 || counts[c] > counts[best])) best = c
    }
    if (best < 0) return '' // every letter left is still cooling down
    out.push(String.fromCharCode(97 + best))
    counts[best]--
    last[best] = i
  }
  return out.join('')
}
