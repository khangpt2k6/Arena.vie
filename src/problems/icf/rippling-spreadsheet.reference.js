// Each cell keeps the text it was given, parsed once into a constant and the
// cells it reads. A value is computed when someone asks for it, with a memo
// that lives for one getCell call, so a cell read along several paths is
// summed once. Level 3 walks the references before it stores anything.
const REFERENCE = /^[A-Z][1-9][0-9]?$/

/** A raw value, parsed: the sum of its integer terms and the cells it reads. */
class Formula {
  constructor(raw) {
    this.raw = raw
    this.constant = 0
    this.references = [] // one entry per term, so "=A1+A1" reads A1 twice
    const terms = raw.startsWith('=') ? raw.slice(1).split('+') : [raw]
    for (const term of terms) {
      if (REFERENCE.test(term)) this.references.push(term)
      else this.constant += Number(term)
    }
  }
}

class Spreadsheet {
  #cells = new Map() // cell -> Formula, for cells that are not empty

  // ---- level 1 ----------------------------------------------------------
  setCell(cell, value) {
    if (value === '') {
      this.resetCell(cell)
      return true
    }
    const formula = new Formula(value)
    if (this.#reaches(formula.references, cell)) return false // the cell would end up reading itself
    this.#cells.set(cell, formula)
    return true
  }

  getCell(cell) {
    return this.#value(cell, new Map())
  }

  resetCell(cell) {
    this.#cells.delete(cell)
  }

  getRaw(cell) {
    const formula = this.#cells.get(cell)
    return formula ? formula.raw : ''
  }

  /** The computed value of cell. An empty cell is 0. */
  #value(cell, memo) {
    if (!memo.has(cell)) {
      const formula = this.#cells.get(cell)
      let total = 0
      if (formula) {
        total = formula.constant
        for (const reference of formula.references) total += this.#value(reference, memo)
      }
      memo.set(cell, total)
    }
    return memo.get(cell)
  }

  /**
   * Whether target can be reached from any of starts through references.
   *
   * The seen set matters: without it a cell read along many paths is walked
   * once per path, which grows exponentially.
   */
  #reaches(starts, target) {
    const stack = [...starts]
    const seen = new Set()
    while (stack.length) {
      const cell = stack.pop()
      if (cell === target) return true
      if (seen.has(cell)) continue
      seen.add(cell)
      const formula = this.#cells.get(cell)
      if (formula) stack.push(...formula.references)
    }
    return false
  }
}
