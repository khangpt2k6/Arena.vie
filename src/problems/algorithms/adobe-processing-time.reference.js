// A processor's four cores run its four tasks at the same time, so only its
// longest task matters. Pair the processor that is free first with the four
// longest tasks, the next one with the next four, and so on. Swapping any two
// tasks between processors out of that order can only push the latest finish
// time later, never earlier.

/**
 * @param {number[]} processorTime
 * @param {number[]} tasks
 * @return {number}
 */
var minProcessingTime = function(processorTime, tasks) {
  const processors = [...processorTime].sort((a, b) => a - b)
  const longestFirst = [...tasks].sort((a, b) => b - a)
  let answer = 0
  processors.forEach((start, i) => {
    // Tasks 4i .. 4i+3 go to this processor; 4i is the longest of them.
    answer = Math.max(answer, start + longestFirst[4 * i])
  })
  return answer
}
