// A rack is a Map of cellId -> [loadedAt, ratedDuration]. Every call first
// drops the spent cells, so the rest of the code only ever sees live ones.
// Cells are ranked by the moment their rated window ends (loadedAt +
// ratedDuration): the later it ends, the more charge is left. Racks are small,
// so picking a cell is a scan. The editorial covers the heap version.

/**
 * @param {number} numRacks
 */
var PowerCellBank = function(numRacks) {
  this.racks = Array.from({ length: numRacks }, () => new Map())
  this.capacity = Array.from({ length: numRacks }, (_, index) => 2 ** (index + 1))
}

PowerCellBank.prototype.dropSpent = function(timestamp) {
  for (const rack of this.racks) {
    for (const [cell, [loaded, rated]] of [...rack]) {
      if (timestamp - loaded >= 2 * rated) rack.delete(cell)
    }
  }
}

PowerCellBank.prototype.isCharged = function(cell, timestamp) {
  return timestamp - cell[0] < cell[1]
}

/** The cell that ranks first: by window end (latest or earliest), then by the smallest id. */
PowerCellBank.prototype.pick = function(rack, latest) {
  let best = null
  let bestEnd = 0
  for (const [cell, [loaded, rated]] of rack) {
    const end = loaded + rated
    const better = latest ? end > bestEnd : end < bestEnd
    if (best === null || better || (end === bestEnd && cell < best)) {
      best = cell
      bestEnd = end
    }
  }
  return best
}

// ---- level 1 ----------------------------------------------------------
/**
 * @param {number} timestamp
 * @param {string} cellId
 * @param {number} ratedDuration
 * @return {boolean}
 */
PowerCellBank.prototype.loadCell = function(timestamp, cellId, ratedDuration) {
  this.dropSpent(timestamp)
  for (let index = 0; index < this.racks.length; index += 1) {
    if (this.racks[index].size < this.capacity[index]) {
      this.racks[index].set(cellId, [timestamp, ratedDuration])
      return true
    }
  }
  return false
}

/**
 * @param {number} timestamp
 * @param {number} maxDispatch
 * @return {string[]}
 */
PowerCellBank.prototype.discharge = function(timestamp, maxDispatch) {
  this.dropSpent(timestamp)
  this.equalise(timestamp)
  const dispatched = []
  for (let pull = 0; pull < maxDispatch; pull += 1) {
    const active = this.racks.findIndex((rack) => rack.size > 0)
    if (active === -1) break
    const rack = this.racks[active]
    const cell = this.pick(rack, true)
    const state = this.isCharged(rack.get(cell), timestamp) ? 'charged' : 'depleted'
    rack.delete(cell)
    dispatched.push(`${cell}:${state}`)
    this.shiftInward(active)
  }
  return dispatched
}

// ---- level 2 ----------------------------------------------------------
// The hole travels to the back: each rack hands its most charged cell to the
// rack in front of it, until the rack behind has nothing to give.
PowerCellBank.prototype.shiftInward = function(vacated) {
  let index = vacated
  while (index + 1 < this.racks.length && this.racks[index + 1].size > 0) {
    const behind = this.racks[index + 1]
    const cell = this.pick(behind, true)
    this.racks[index].set(cell, behind.get(cell))
    behind.delete(cell)
    index += 1
  }
}

// ---- level 3 ----------------------------------------------------------
PowerCellBank.prototype.equalise = function(timestamp) {
  for (let index = 0; index + 1 < this.racks.length; index += 1) {
    const front = this.racks[index]
    const rear = this.racks[index + 1]
    while (front.size > 0 && this.belowSag(front, timestamp)) {
      if (![...rear.values()].some((cell) => this.isCharged(cell, timestamp))) break
      // The most charged cell of the rear rack is a charged one, because at
      // least one charged cell is in there.
      const weak = this.pick(front, false)
      const strong = this.pick(rear, true)
      const weakCell = front.get(weak)
      front.set(strong, rear.get(strong))
      rear.set(weak, weakCell)
      front.delete(weak)
      rear.delete(strong)
    }
  }
}

PowerCellBank.prototype.belowSag = function(rack, timestamp) {
  let charged = 0
  for (const cell of rack.values()) if (this.isCharged(cell, timestamp)) charged += 1
  return 2 * charged < rack.size
}
