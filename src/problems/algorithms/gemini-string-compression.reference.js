// Run-length compression written over the input, LeetCode 443. A read index
// finds each block, a write index trails behind it, and the write index can
// never pass the read index, so nothing is overwritten before it is read.

/**
 * @param {character[]} chars
 * @return {number}
 */
var compress = function(chars) {
  let write = 0
  let read = 0
  const n = chars.length
  while (read < n) {
    const ch = chars[read]
    const start = read
    while (read < n && chars[read] === ch) read += 1
    chars[write] = ch
    write += 1
    const run = read - start
    // A block of one is the character alone. A longer block adds its length
    // one digit per entry, which is never more entries than the block had.
    if (run > 1) {
      for (const digit of String(run)) {
        chars[write] = digit
        write += 1
      }
    }
  }
  return write
}
