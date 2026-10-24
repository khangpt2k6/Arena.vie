// Weighted sums over a nested list. Level 1 weighs each integer by its depth,
// level 2 by its height above the deepest integer. Both walk the list one
// level at a time, so neither needs recursion.

// The sum of the integers at each depth, and the deepest depth holding one.
// A level made only of lists adds a 0 to sums but does not move the deepest
// depth, which is what makes [[[]], 1] weigh 1 rather than 3 at level 2.
function levelSums(nestedList) {
  const sums = []
  let deepest = 0
  let level = nestedList
  let depth = 1
  while (level.length > 0) {
    let total = 0
    const next = []
    for (const item of level) {
      if (Array.isArray(item)) {
        for (const inner of item) next.push(inner)
      } else {
        total += item
        deepest = depth
      }
    }
    sums.push(total)
    level = next
    depth += 1
  }
  return { sums, deepest }
}

// ---- level 1 ----------------------------------------------------------
/**
 * @param {Array} nestedList  integers and nested arrays
 * @return {number}
 */
var depthSum = function(nestedList) {
  const { sums } = levelSums(nestedList)
  let result = 0
  sums.forEach((total, index) => {
    result += total * (index + 1)
  })
  return result
}

// ---- level 2 ----------------------------------------------------------
/**
 * @param {Array} nestedList  integers and nested arrays
 * @return {number}
 */
var depthSumInverse = function(nestedList) {
  // weight = maxDepth - depth + 1, where maxDepth only counts integers.
  const { sums, deepest } = levelSums(nestedList)
  let result = 0
  for (let depth = 1; depth <= deepest; depth += 1) {
    result += sums[depth - 1] * (deepest - depth + 1)
  }
  return result
}
