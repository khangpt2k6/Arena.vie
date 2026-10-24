// Calls nest like a stack, so the function on top of the stack is the one
// running. Keep `prev`, the first time unit nobody has been charged for yet. A
// start charges the caller up to just before it; an end charges the callee
// through its own (inclusive) timestamp. For the inclusive time, charge a
// call's whole span only when no other call of the same function is still on
// the stack, so recursion is not counted twice.

const parse = (log) => {
  const [id, kind, time] = log.split(':')
  return [Number(id), kind, Number(time)]
}

// ---- level 1 ----------------------------------------------------------
/**
 * @param {number} n
 * @param {string[]} logs
 * @return {number[]}
 */
var exclusiveTime = function(n, logs) {
  const result = new Array(n).fill(0)
  const stack = []
  let prev = 0
  for (const log of logs) {
    const [id, kind, time] = parse(log)
    if (kind === 'start') {
      if (stack.length) result[stack[stack.length - 1]] += time - prev
      stack.push(id)
      prev = time
    } else {
      result[stack.pop()] += time - prev + 1
      prev = time + 1
    }
  }
  return result
}

// ---- level 2 ----------------------------------------------------------
/**
 * @param {number} n
 * @param {string[]} logs
 * @return {number[]}
 */
var inclusiveTime = function(n, logs) {
  const result = new Array(n).fill(0)
  const stack = [] // [function id, start time]
  const openCalls = new Array(n).fill(0) // calls of each function still on the stack
  for (const log of logs) {
    const [id, kind, time] = parse(log)
    if (kind === 'start') {
      stack.push([id, time])
      openCalls[id] += 1
    } else {
      const [fid, start] = stack.pop()
      openCalls[fid] -= 1
      if (openCalls[fid] === 0) result[fid] += time - start + 1 // the outermost call
    }
  }
  return result
}
