// One pipeline, three printers. Every level drops what must not print, sorts
// once by (due date, high priority first, create time, id), keeps the first
// task of each (description, due date) pair, then prints. Nesting is a
// preorder walk over the kept tasks, with an explicit stack so a chain of
// thousands of subtasks never meets a recursion limit.

const ID = 0, DESCRIPTION = 1, DUE = 2, CREATED = 3, HIGH = 4, ASSIGNEE = 5, STATUS = 6, PARENT = 7
const MARK = { pending: '[ ]', started: '[~]' }

/** Earlier due date, then high priority, then older, then smaller id. */
function compareTasks(a, b) {
  if (a[DUE] !== b[DUE]) return a[DUE] < b[DUE] ? -1 : 1
  if (a[HIGH] !== b[HIGH]) return a[HIGH] === 'true' ? -1 : 1
  const created = Number(a[CREATED]) - Number(b[CREATED])
  return created !== 0 ? created : Number(a[ID]) - Number(b[ID])
}

function line(task, depth) {
  const text = '  '.repeat(depth) + MARK[task[STATUS]] + ' ' + task[ID] + ' ' + task[DESCRIPTION] +
    ' (due ' + task[DUE] + ')'
  return task[HIGH] === 'true' ? text + ' !' : text
}

/** The tasks that print, sorted, with only the first of each duplicate. */
function toPrint(tasks, hidden) {
  const open = tasks.filter((t) => t[STATUS] !== 'completed' && !hidden.has(t[ID]))
  const seen = new Set()
  const kept = []
  for (const task of open.sort(compareTasks)) {
    const key = JSON.stringify([task[DESCRIPTION], task[DUE]])
    if (!seen.has(key)) { // the earlier one wins
      seen.add(key)
      kept.push(task)
    }
  }
  return kept
}

/** Each task, then its printed subtasks in order, at any depth. */
function nested(kept) {
  const printed = new Set(kept.map((task) => task[ID]))
  const children = new Map()
  const roots = []
  for (const task of kept) { // kept is sorted, so every child list is too
    if (printed.has(task[PARENT])) {
      if (!children.has(task[PARENT])) children.set(task[PARENT], [])
      children.get(task[PARENT]).push(task)
    } else {
      roots.push(task) // no parent, or its parent does not print
    }
  }
  const out = []
  const stack = roots.slice().reverse().map((task) => [task, 0])
  while (stack.length > 0) {
    const [task, depth] = stack.pop()
    out.push(line(task, depth))
    const below = children.get(task[ID]) || []
    for (let i = below.length - 1; i >= 0; i -= 1) stack.push([below[i], depth + 1])
  }
  return out
}

/** Ids of assigned tasks and everything below them, through any status. */
function assignedSubtrees(tasks) {
  const children = new Map()
  for (const task of tasks) {
    if (!children.has(task[PARENT])) children.set(task[PARENT], [])
    children.get(task[PARENT]).push(task[ID])
  }
  const hidden = new Set()
  const stack = tasks.filter((task) => task[ASSIGNEE] !== '').map((task) => task[ID])
  while (stack.length > 0) {
    const taskId = stack.pop()
    if (!hidden.has(taskId)) {
      hidden.add(taskId)
      stack.push(...(children.get(taskId) || []))
    }
  }
  return hidden
}

// ---- level 1 ----------------------------------------------------------
/**
 * @param {string[][]} tasks
 * @return {string[]}
 */
var printTasks = function(tasks) {
  return toPrint(tasks, new Set()).map((task) => line(task, 0))
}

// ---- level 2 ----------------------------------------------------------
/**
 * @param {string[][]} tasks
 * @return {string[]}
 */
var printTaskTree = function(tasks) {
  return nested(toPrint(tasks, new Set()))
}

// ---- level 3 ----------------------------------------------------------
/**
 * @param {string[][]} tasks
 * @return {string[]}
 */
var printUnassigned = function(tasks) {
  return nested(toPrint(tasks, assignedSubtrees(tasks)))
}
