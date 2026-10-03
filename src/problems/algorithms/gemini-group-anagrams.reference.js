// Group strings that are anagrams of each other, LeetCode 49. Two tags are
// anagrams exactly when they have the same letter counts, so the 26 counts
// joined into a string are a key every member of a group shares.

/**
 * @param {string[]} tags
 * @return {string[][]}
 */
var groupAnagrams = function(tags) {
  const groups = new Map()
  for (const tag of tags) {
    const counts = new Array(26).fill(0)
    for (let i = 0; i < tag.length; i += 1) counts[tag.charCodeAt(i) - 97] += 1
    // A separator keeps 1,11 and 11,1 apart.
    const key = counts.join(',')
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(tag)
  }
  return [...groups.values()]
}
