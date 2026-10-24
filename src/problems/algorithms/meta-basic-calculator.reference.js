// One left to right scan with a stack of signed terms. A + or - starts a new
// term; * and / fold into the term on top, which is how they bind tighter.
// An open parenthesis saves the current stack and starts a fresh one; the
// matching close collapses it into a single number. A minus with nothing in
// front of it (at the start, or right after an open parenthesis) reads as
// 0 - x, which needs no special case at all. No recursion, so nesting depth
// never matters.

// ---- level 1 ----------------------------------------------------------
// Levels 2 and 3 extend this same function.
/**
 * @param {string} s
 * @return {number}
 */
var calculate = function(s) {
  const fold = (terms, op, num) => {
    if (op === '+') terms.push(num)
    else if (op === '-') terms.push(-num)
    else if (op === '*') terms.push(terms.pop() * num)
    // Division truncates toward zero. Every value fits in 32 bits, so the
    // float quotient is close enough that Math.trunc lands on the right side.
    else terms.push(Math.trunc(terms.pop() / num))
  }
  const total = (terms) => terms.reduce((sum, term) => sum + term, 0)

  const saved = [] // [terms, op] waiting outside each open parenthesis
  let terms = []
  let op = '+'
  let num = 0
  for (const ch of s) {
    if (ch >= '0' && ch <= '9') {
      num = num * 10 + (ch.charCodeAt(0) - 48)
    } else if (ch === '(') {
      saved.push([terms, op])
      terms = []
      op = '+'
      num = 0
    } else if ('+-*/)'.includes(ch)) {
      fold(terms, op, num)
      if (ch === ')') {
        num = total(terms)
        ;[terms, op] = saved.pop()
      } else {
        op = ch
        num = 0
      }
    }
  }
  fold(terms, op, num)
  return total(terms) + 0 // + 0 turns a -0 from the truncation into 0
}
