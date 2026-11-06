// Interface names written compactly, the way switch configs list ports:
// Ethernet{1-2}/{1-4} stands for Ethernet1/1 through Ethernet2/4. A ";"
// splits the input into independent parts and a comma outside braces starts
// a new name. Parse each name once into groups, where literal text is a
// group with one value, then expand that structure as the product of its
// groups and format everything at the end.

// The values one brace entry stands for: 7, or a range such as 1-3.
function parseEntry(entry) {
  const dash = entry.indexOf('-')
  if (dash < 0) return [entry]
  const lo = Number(entry.slice(0, dash))
  const hi = Number(entry.slice(dash + 1))
  const values = []
  for (let v = lo; v <= hi; v += 1) values.push(String(v))
  return values
}

// The pattern as a list of groups, each the list of its values.
function parsePattern(pattern) {
  const groups = []
  let i = 0
  while (i < pattern.length) {
    if (pattern[i] === '{') {
      const close = pattern.indexOf('}', i)
      groups.push(pattern.slice(i + 1, close).split(',').flatMap(parseEntry))
      i = close + 1
    } else {
      let end = i
      while (end < pattern.length && pattern[end] !== '{') end += 1
      groups.push([pattern.slice(i, end)])
      i = end
    }
  }
  return groups
}

// Split a part on the commas that are outside braces.
function splitNames(part) {
  const names = []
  let depth = 0
  let start = 0
  for (let i = 0; i < part.length; i += 1) {
    if (part[i] === '{') depth += 1
    else if (part[i] === '}') depth -= 1
    else if (part[i] === ',' && depth === 0) {
      names.push(part.slice(start, i))
      start = i + 1
    }
  }
  names.push(part.slice(start))
  return names
}

// Odometer order: the outer loop runs over the names built so far, so the
// first group changes slowest.
function expand(pattern) {
  let results = ['']
  for (const values of parsePattern(pattern)) {
    const next = []
    for (const prefix of results) {
      for (const value of values) next.push(prefix + value)
    }
    results = next
  }
  return results
}

/**
 * @param {string} s
 * @return {string}
 */
var decompress = function(s) {
  return s
    .split(';')
    .map((part) => splitNames(part).flatMap(expand).join(', '))
    .join('; ')
}
