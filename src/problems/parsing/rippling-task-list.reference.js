// One pipeline, three printers. The tasks come from an export, so each one is
// cleaned once up front: a missing key, '' and null all mean "not set", ids,
// parent ids and create times may be numbers or digit strings, and 'false' is
// a string that is truthy. After that every level drops what must not print,
// sorts once by (due date, high priority first, create time, id), keeps the
// first task of each (description, due date) pair, then prints. Nesting is a
// preorder walk over the kept tasks, with an explicit stack so a chain of
// thousands of subtasks never meets a recursion limit.

const MARK = { pending: '[ ]', started: '[~]' }

const blank = (value) => value === undefined || value === null || value === ''

/** One task with every field present and typed. */
function clean(raw) {
  const high = raw.is_high_priority
  return {
    id: Number(raw.id),
    description: raw.description,
    due: blank(raw.due_date) ? null : raw.due_date,
    created: Number(raw.create_time),
    high: high === true || high === 'true',
    assignee: blank(raw.assignee) ? null : raw.assignee,
    status: blank(raw.status) ? 'pending' : raw.status,
    parent: blank(raw.parent_id) ? null : Number(raw.parent_id),
  }
}

/** Dated tasks first, earliest first, then high priority, then older, then smaller id. */
function compareTasks(a, b) {
  if (a.due !== b.due) {
    if (a.due === null) return 1
    if (b.due === null) return -1
    return a.due < b.due ? -1 : 1
  }
  if (a.high !== b.high) return a.high ? -1 : 1
  return a.created !== b.created ? a.created - b.created : a.id - b.id
}

function line(task, depth) {
  const due = task.due ? 'due ' + task.due : 'no due date'
  const text = '  '.repeat(depth) + MARK[task.status] + ' ' + task.id + ' ' + task.description + ' (' + due + ')'
  return task.high ? text + ' !' : text
}

/** The tasks that print, sorted, with only the first of each duplicate. */
function toPrint(tasks, hidden) {
  const open = tasks.filter((t) => t.status !== 'completed' && !hidden.has(t.id))
  const seen = new Set()
  const kept = []
  for (const task of open.sort(compareTasks)) {
    const key = JSON.stringify([task.description, task.due])
    if (!seen.has(key)) { // the earlier one wins
      seen.add(key)
      kept.push(task)
    }
  }
  return kept
}

/** Each task, then its printed subtasks in order, at any depth. */
function nested(kept) {
  const printed = new Set(kept.map((task) => task.id))
  const children = new Map()
  const roots = []
  for (const task of kept) { // kept is sorted, so every child list is too
    if (printed.has(task.parent)) {
      if (!children.has(task.parent)) children.set(task.parent, [])
      children.get(task.parent).push(task)
    } else {
      roots.push(task) // no parent, or its parent does not print
    }
  }
  const out = []
  const stack = roots.slice().reverse().map((task) => [task, 0])
  while (stack.length > 0) {
    const [task, depth] = stack.pop()
    out.push(line(task, depth))
    const below = children.get(task.id) || []
    for (let i = below.length - 1; i >= 0; i -= 1) stack.push([below[i], depth + 1])
  }
  return out
}

/** Ids of assigned tasks and everything below them, through any status. */
function assignedSubtrees(tasks) {
  const children = new Map()
  for (const task of tasks) {
    if (!children.has(task.parent)) children.set(task.parent, [])
    children.get(task.parent).push(task.id)
  }
  const hidden = new Set()
  const stack = tasks.filter((task) => task.assignee !== null).map((task) => task.id)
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
 * @param {Object[]} tasks
 * @return {string[]}
 */
var printTasks = function(tasks) {
  return toPrint(tasks.map(clean), new Set()).map((task) => line(task, 0))
}

// ---- level 2 ----------------------------------------------------------
/**
 * @param {Object[]} tasks
 * @return {string[]}
 */
var printTaskTree = function(tasks) {
  return nested(toPrint(tasks.map(clean), new Set()))
}

// ---- level 3 ----------------------------------------------------------
/**
 * @param {Object[]} tasks
 * @return {string[]}
 */
var printUnassigned = function(tasks) {
  const cleaned = tasks.map(clean)
  return nested(toPrint(cleaned, assignedSubtrees(cleaned)))
}
