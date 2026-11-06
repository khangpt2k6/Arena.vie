// Interface names written compactly, the way switch configs list ports:
// Ethernet{1-3} stands for Ethernet1, Ethernet2 and Ethernet3. Parse the
// pattern once into groups, where literal text is a group with one value,
// then every level works on that structure: expand takes the product of the
// groups, and the k-th lookup reads k as a mixed radix number over them.

// One brace entry as { kind, start, size }: 7, 1-3, a-c or a plain word.
function parseEntry(entry) {
  const dash = entry.indexOf('-')
  if (dash >= 0) {
    const lo = entry.slice(0, dash)
    const hi = entry.slice(dash + 1)
    if (/^[0-9]+$/.test(lo)) {
      return { kind: 'num', start: Number(lo), size: Number(hi) - Number(lo) + 1 }
    }
    return { kind: 'chr', start: lo.charCodeAt(0), size: hi.charCodeAt(0) - lo.charCodeAt(0) + 1 }
  }
  return { kind: 'word', start: entry, size: 1 }
}

function valueAt(entry, offset) {
  if (entry.kind === 'num') return String(entry.start + offset)
  if (entry.kind === 'chr') return String.fromCharCode(entry.start + offset)
  return entry.start
}

// The pattern as a list of groups, each a list of entries, in order.
function parsePattern(pattern) {
  const groups = []
  let i = 0
  while (i < pattern.length) {
    if (pattern[i] === '{') {
      const close = pattern.indexOf('}', i)
      groups.push(pattern.slice(i + 1, close).split(',').map(parseEntry))
      i = close + 1
    } else {
      let end = i
      while (end < pattern.length && pattern[end] !== '{') end += 1
      groups.push([{ kind: 'word', start: pattern.slice(i, end), size: 1 }])
      i = end
    }
  }
  return groups
}

// Split s at every sep that is not inside a pair of braces.
function splitOutsideBraces(s, sep) {
  const pieces = []
  let depth = 0
  let start = 0
  for (let i = 0; i < s.length; i += 1) {
    if (s[i] === '{') depth += 1
    else if (s[i] === '}') depth -= 1
    else if (s[i] === sep && depth === 0) {
      pieces.push(s.slice(start, i))
      start = i + 1
    }
  }
  pieces.push(s.slice(start))
  return pieces
}

// ---- level 1 ----------------------------------------------------------
// Level 2 extends this same function.
/**
 * @param {string} s
 * @return {string[]}
 */
var expand = function(s) {
  // Odometer order: the outer loop runs over the strings built so far, so
  // the first group changes slowest.
  let results = ['']
  for (const group of parsePattern(s)) {
    const values = []
    for (const entry of group) {
      for (let offset = 0; offset < entry.size; offset += 1) values.push(valueAt(entry, offset))
    }
    const next = []
    for (const prefix of results) {
      for (const value of values) next.push(prefix + value)
    }
    results = next
  }
  return results
}

// ---- level 3 ----------------------------------------------------------
/**
 * @param {string} s
 * @return {string[][]}
 */
var expandAll = function(s) {
  const answer = []
  for (const part of s.split(';')) {
    const names = []
    for (const raw of splitOutsideBraces(part, ',')) {
      const pattern = raw.trim()
      if (pattern) names.push(...expand(pattern))
    }
    if (names.length > 0) answer.push(names)
  }
  return answer
}

// ---- level 4 ----------------------------------------------------------
/**
 * @param {string} s
 * @param {number} k
 * @return {string}
 */
var kthExpansion = function(s, k) {
  // The last group is the lowest digit. Peel it off with % and a division,
  // then walk that group's entries until the offset lands inside one. Every
  // count stays under 2^53, so plain numbers are exact.
  const groups = parsePattern(s)
  const pieces = []
  for (let g = groups.length - 1; g >= 0; g -= 1) {
    const group = groups[g]
    let size = 0
    for (const entry of group) size += entry.size
    let offset = k % size
    k = Math.floor(k / size)
    for (const entry of group) {
      if (offset < entry.size) {
        pieces.push(valueAt(entry, offset))
        break
      }
      offset -= entry.size
    }
  }
  return pieces.reverse().join('')
}
