const DATASET_PATH = '/candidateTest/v3/problem/dataset'

/** An integer literal. */
class NumberNode {
  #value

  constructor(value) {
    this.#value = value
  }

  evaluate() {
    return this.#value
  }

  depth() {
    return 1
  }
}

/** The value of a name in the dataset's variables, or null if it is missing. */
class Variable {
  #name

  constructor(name) {
    this.#name = name
  }

  evaluate(scope) {
    return scope.variable(this.#name)
  }

  depth() {
    return 1
  }
}

/**
 * The value of another expression, by id.
 *
 * A leaf for depth: following it would count another tree's nodes, and on a
 * cycle it would never stop.
 */
class Ref {
  #target

  constructor(target) {
    this.#target = target
  }

  evaluate(scope) {
    return scope.valueOf(this.#target)
  }

  depth() {
    return 1
  }
}

/**
 * Integer division that truncates toward zero, exactly. Dividing the
 * remainder-free part keeps it in integers rather than trusting a float.
 */
function divide(a, b) {
  if (b === 0) return null
  const quotient = (Math.abs(a) - (Math.abs(a) % Math.abs(b))) / Math.abs(b)
  return a < 0 === b < 0 ? quotient : -quotient
}

/** An operator applied to its arguments. Any null argument makes it null. */
class Operation {
  static APPLY = {
    '+': (xs) => xs[0] + xs[1],
    '-': (xs) => xs[0] - xs[1],
    '*': (xs) => xs[0] * xs[1],
    '/': (xs) => divide(xs[0], xs[1]),
    max: (xs) => Math.max(...xs),
    min: (xs) => Math.min(...xs),
    sum: (xs) => xs.reduce((total, x) => total + x, 0),
  }
  static BINARY = new Set(['+', '-', '*', '/'])

  #op
  #args

  constructor(op, args) {
    if (!Object.hasOwn(Operation.APPLY, op)) throw new Error(`unknown op ${op}`)
    if ((Operation.BINARY.has(op) && args.length !== 2) || args.length === 0) {
      throw new Error(`bad argument count for ${op}: ${args.length}`)
    }
    this.#op = op
    this.#args = args
  }

  evaluate(scope) {
    // Every argument is evaluated, with no short circuit, so a ref inside
    // max(null, @c4) is still resolved and memoised.
    const values = this.#args.map((arg) => arg.evaluate(scope))
    if (values.some((value) => value === null)) return null
    return Operation.APPLY[this.#op](values)
  }

  depth() {
    return 1 + Math.max(...this.#args.map((arg) => arg.depth()))
  }
}

/** Turns the JSON shape of a node into one of the node classes above. */
class NodeParser {
  parse(raw) {
    switch (raw.type) {
      case 'number':
        return new NumberNode(Number(raw.value))
      case 'variable':
        return new Variable(raw.name)
      case 'ref':
        return new Ref(raw.id)
      case 'op':
        return new Operation(raw.op, raw.args.map((arg) => this.parse(arg)))
      default:
        throw new Error(`unknown node type ${raw.type}`)
    }
  }
}

/**
 * Every expression's value, computed at most once, with cycle detection.
 *
 * Two states per id, not a visited set. An id still on the stack ("visiting")
 * that is reached again is on a cycle. An id that finished ("done") is just a
 * memo hit, which is what a diamond of refs to one expression looks like.
 */
class Scope {
  #roots
  #variables
  #done = new Map()
  #visiting = new Set()

  constructor(roots, variables) {
    this.#roots = roots
    this.#variables = variables
  }

  variable(name) {
    return Object.hasOwn(this.#variables, name) ? this.#variables[name] : null
  }

  valueOf(id) {
    if (this.#done.has(id)) return this.#done.get(id)
    if (this.#visiting.has(id) || !this.#roots.has(id)) return null
    this.#visiting.add(id)
    const value = this.#roots.get(id).evaluate(this)
    this.#visiting.delete(id)
    this.#done.set(id, value)
    return value
  }
}

/** Fetches the dataset once, parses it once, and answers all four parts. */
class ExpressionApi {
  #client
  #roots = null
  #scope = null

  constructor(client) {
    this.#client = client
  }

  part1() {
    return this.#group('a')
  }

  part2() {
    return this.#group('b')
  }

  part3() {
    return this.#group('c')
  }

  part4() {
    const roots = this.#load()
    const depth = new Map([...roots].map(([id, root]) => [id, root.depth()]))
    return [...roots.keys()]
      .sort((a, b) => depth.get(b) - depth.get(a) || (a < b ? -1 : a > b ? 1 : 0))
      .slice(0, 3)
  }

  #group(prefix) {
    const roots = this.#load()
    const values = {}
    for (const id of roots.keys()) {
      if (id.startsWith(prefix)) values[id] = this.#scope.valueOf(id)
    }
    return values
  }

  #load() {
    if (this.#roots === null) {
      const dataset = this.#client.get(DATASET_PATH)
      const parser = new NodeParser()
      this.#roots = new Map(dataset.expressions.map((raw) => [raw.id, parser.parse(raw.root)]))
      this.#scope = new Scope(this.#roots, dataset.variables ?? {})
    }
    return this.#roots
  }
}
