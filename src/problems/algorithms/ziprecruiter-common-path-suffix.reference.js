// Resolve every path to its list of names with a stack (LeetCode 71), then
// walk all the lists from the end while their names agree. Names are compared
// whole, so "myleaf.txt" and "leaf.txt" share nothing.

const resolve = (path) => {
  const names = []
  for (const part of path.split('/')) {
    if (part === '' || part === '.') continue
    if (part === '..') names.pop() // the input never climbs above the root
    else names.push(part)
  }
  return names
}

/**
 * @param {string[]} paths
 * @return {string}
 */
var commonSuffixPath = function(paths) {
  const resolved = paths.map(resolve)
  const shortest = Math.min(...resolved.map((names) => names.length))
  let common = 0
  while (common < shortest) {
    const at = (names) => names[names.length - 1 - common]
    const name = at(resolved[0])
    if (resolved.some((names) => at(names) !== name)) break
    common += 1
  }
  if (common === 0) return ''
  return '/' + resolved[0].slice(resolved[0].length - common).join('/')
}
