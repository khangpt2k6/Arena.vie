// The judge calls one function, but each kind of rule is a small class and the
// rule names map to them in a registry. A new kind of rule is a new class and
// one registry line. evaluateRules itself never changes.

// The order of the fields in an expense row.
const FIELDS = ['expense_id', 'trip_id', 'amount_usd', 'expense_type', 'vendor_type', 'vendor_name']

/** '49.99' -> 4999, '120' -> 12000, '0.1' -> 10. Exact, never a float. */
function cents(amount) {
  const [whole, fraction = ''] = amount.split('.')
  return Number(whole) * 100 + Number((fraction + '00').slice(0, 2))
}

/** One expense: its fields by name, and its amount in cents. */
class Expense {
  constructor(row) {
    this.fields = Object.fromEntries(FIELDS.map((field, at) => [field, row[at]]))
    this.cents = cents(this.fields.amount_usd)
  }
}

/** One line of a policy. A rule flags single expenses, whole trips, or both. */
class Rule {
  flagsExpense(expense) {
    return false
  }

  flagsTrip(expenses) {
    return false
  }
}

// ---- level 1 ----------------------------------------------------------
/** No expense whose field has this value. */
class Ban extends Rule {
  #field
  #value

  constructor(field, value) {
    super()
    this.#field = field
    this.#value = value
  }

  flagsExpense(expense) {
    return expense.fields[this.#field] === this.#value
  }
}

/** No single expense over the limit, or only those whose field has a value. */
class MaxAmount extends Rule {
  #limit
  #field
  #value

  constructor(limit, field = null, value = '') {
    super()
    this.#limit = cents(limit)
    this.#field = field
    this.#value = value
  }

  flagsExpense(expense) {
    const applies = this.#field === null || expense.fields[this.#field] === this.#value
    return applies && expense.cents > this.#limit
  }
}

// ---- level 2 ----------------------------------------------------------
/** A trip's expenses, or only those of one expense type, may not sum over the limit. */
class TripTotal extends Rule {
  #limit
  #type

  constructor(limit, expenseType = null) {
    super()
    this.#limit = cents(limit)
    this.#type = expenseType
  }

  flagsTrip(expenses) {
    let total = 0
    for (const expense of expenses) {
      if (this.#type === null || expense.fields.expense_type === this.#type) total += expense.cents
    }
    return total > this.#limit
  }
}

// Rule name -> how to build that rule from the rest of its strings.
const REGISTRY = {
  max_expense: (limit) => new MaxAmount(limit),
  max_expense_type: (kind, limit) => new MaxAmount(limit, 'expense_type', kind),
  max_vendor_type: (kind, limit) => new MaxAmount(limit, 'vendor_type', kind),
  ban_expense_type: (kind) => new Ban('expense_type', kind),
  ban_vendor_type: (kind) => new Ban('vendor_type', kind),
  ban_vendor: (name) => new Ban('vendor_name', name),
  max_trip_total: (limit) => new TripTotal(limit),
  max_trip_type_total: (kind, limit) => new TripTotal(limit, kind),
}

/** Expenses grouped by trip, trips in order of first appearance. */
function byTrip(expenses) {
  const trips = new Map()
  for (const expense of expenses) {
    const trip = expense.fields.trip_id
    if (!trips.has(trip)) trips.set(trip, [])
    trips.get(trip).push(expense)
  }
  return trips
}

/**
 * @param {string[][]} rules
 * @param {string[][]} expenses
 * @return {string[]}
 */
var evaluateRules = function(rules, expenses) {
  const policy = rules.map(([name, ...args]) => REGISTRY[name](...args))
  const rows = expenses.map((row) => new Expense(row))
  const flags = []
  for (const expense of rows) {
    policy.forEach((rule, index) => {
      if (rule.flagsExpense(expense)) flags.push(`${expense.fields.expense_id}:${index}`)
    })
  }
  for (const [trip, members] of byTrip(rows)) {
    policy.forEach((rule, index) => {
      if (rule.flagsTrip(members)) flags.push(`trip:${trip}:${index}`)
    })
  }
  return flags
}
