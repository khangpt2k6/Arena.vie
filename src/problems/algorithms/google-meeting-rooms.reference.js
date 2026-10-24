// Meetings sorted by start time, with a min heap of the times rooms free up.
// Level 1 only counts rooms, level 2 also names them (a second heap of free
// room numbers), level 3 caps the rooms and makes meetings wait.

// A binary min heap ordered by `less`.
class MinHeap {
  constructor(less) {
    this.less = less
    this.items = []
  }
  get size() {
    return this.items.length
  }
  peek() {
    return this.items[0]
  }
  push(item) {
    const a = this.items
    a.push(item)
    let i = a.length - 1
    while (i > 0) {
      const parent = (i - 1) >> 1
      if (!this.less(a[i], a[parent])) break
      ;[a[i], a[parent]] = [a[parent], a[i]]
      i = parent
    }
  }
  pop() {
    const a = this.items
    const top = a[0]
    const last = a.pop()
    if (a.length > 0) {
      a[0] = last
      let i = 0
      for (;;) {
        const l = 2 * i + 1
        const r = l + 1
        let m = i
        if (l < a.length && this.less(a[l], a[m])) m = l
        if (r < a.length && this.less(a[r], a[m])) m = r
        if (m === i) break
        ;[a[i], a[m]] = [a[m], a[i]]
        i = m
      }
    }
    return top
  }
}

const byNumber = (a, b) => a < b
const byEndThenRoom = (a, b) => a[0] < b[0] || (a[0] === b[0] && a[1] < b[1])

// ---- level 1 ----------------------------------------------------------
/**
 * @param {number[][]} intervals
 * @return {number}
 */
var minMeetingRooms = function(intervals) {
  const ends = new MinHeap(byNumber)
  for (const [start, end] of [...intervals].sort((a, b) => a[0] - b[0])) {
    if (ends.size > 0 && ends.peek() <= start) ends.pop() // that room is free again
    ends.push(end)
  }
  return ends.size
}

// ---- level 2 ----------------------------------------------------------
/**
 * @param {number[][]} intervals
 * @return {number[]}
 */
var assignRooms = function(intervals) {
  const order = intervals.map((_, i) => i).sort((i, j) => intervals[i][0] - intervals[j][0] || i - j)
  const free = new MinHeap(byNumber)
  const busy = new MinHeap(byEndThenRoom)
  const roomOf = new Array(intervals.length).fill(0)
  let opened = 0
  for (const i of order) {
    const [start, end] = intervals[i]
    while (busy.size > 0 && busy.peek()[0] <= start) free.push(busy.pop()[1])
    const room = free.size > 0 ? free.pop() : opened++
    roomOf[i] = room
    busy.push([end, room])
  }
  return roomOf
}

// ---- level 3 ----------------------------------------------------------
/**
 * @param {number} n
 * @param {number[][]} meetings
 * @return {number}
 */
var mostBooked = function(n, meetings) {
  const free = new MinHeap(byNumber)
  for (let room = 0; room < n; room += 1) free.push(room)
  const busy = new MinHeap(byEndThenRoom)
  const held = new Array(n).fill(0)
  for (const [start, end] of [...meetings].sort((a, b) => a[0] - b[0])) {
    while (busy.size > 0 && busy.peek()[0] <= start) free.push(busy.pop()[1])
    let room
    if (free.size > 0) {
      room = free.pop()
      busy.push([end, room])
    } else {
      // Wait for the room that frees first (lowest number on a tie) and keep
      // the meeting's length.
      const [freesAt, first] = busy.pop()
      room = first
      busy.push([freesAt + end - start, room])
    }
    held[room] += 1
  }
  let best = 0
  for (let room = 1; room < n; room += 1) if (held[room] > held[best]) best = room
  return best
}
