// Using a robot to print the lexicographically smallest string, LeetCode 2434.
// The robot's string t is a stack. Write its top whenever no letter still
// unread in s is smaller, which needs the smallest letter of every suffix.

/**
 * @param {string} s
 * @return {string}
 */
var robotWithString = function(s) {
  const n = s.length
  // smallest[i] is the smallest letter in s[i:]. Past the end it is '{',
  // which sorts after 'z', so the stack empties once s runs out.
  const smallest = new Array(n + 1).fill('{')
  for (let i = n - 1; i >= 0; i -= 1) {
    smallest[i] = s[i] < smallest[i + 1] ? s[i] : smallest[i + 1]
  }
  const stack = []
  const paper = []
  for (let i = 0; i < n; i += 1) {
    stack.push(s[i])
    // A tie writes too: waiting cannot bring a smaller letter.
    while (stack.length > 0 && stack[stack.length - 1] <= smallest[i + 1]) {
      paper.push(stack.pop())
    }
  }
  return paper.join('')
}
