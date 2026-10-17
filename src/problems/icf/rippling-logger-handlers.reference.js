// A handler is two parts: a transform that turns the message into new text,
// and a sink that decides where that text goes, printed or kept. REMOVE,
// TRUNCATE, UPPERCASE, PREFIX and SUFFIX are transforms, STORE is a sink, and
// a level 3 chain is one more transform built out of the others. The logger
// only talks to the handler interface, so a new kind is one class and one
// entry in TRANSFORMS.
//
// The store keeps an inverted index from each word to the ids of the stored
// messages holding it. It is built once, when a message is stored, so a
// lookup touches only the ids it returns.

/** Text in, text out. The base class leaves the text as it is. */
class Transform {
  apply(text) {
    return text
  }
}

/** Every occurrence of a fixed string, in one left to right pass. */
class Remove extends Transform {
  #target
  constructor(target) {
    super()
    this.#target = target
  }
  apply(text) {
    // Removing "" removes nothing.
    return this.#target ? text.split(this.#target).join('') : text
  }
}

class Truncate extends Transform {
  #limit
  constructor(limit) {
    super()
    // slice(0, -3) would cut from the end, so a limit below 0 keeps nothing.
    this.#limit = Math.max(0, limit)
  }
  apply(text) {
    return text.slice(0, this.#limit)
  }
}

class Uppercase extends Transform {
  apply(text) {
    return text.toUpperCase()
  }
}

class Prefix extends Transform {
  #prefix
  constructor(prefix) {
    super()
    this.#prefix = prefix
  }
  apply(text) {
    return this.#prefix + text
  }
}

class Suffix extends Transform {
  #suffix
  constructor(suffix) {
    super()
    this.#suffix = suffix
  }
  apply(text) {
    return text + this.#suffix
  }
}

/** Steps in order, each one working on the previous step's output. */
class Chain extends Transform {
  #steps
  constructor(steps) {
    super()
    this.#steps = steps
  }
  apply(text) {
    return this.#steps.reduce((current, step) => step.apply(current), text)
  }
}

// Kind to transform, built from the handler's configured argument.
const TRANSFORMS = {
  REMOVE: (arg) => new Remove(arg),
  TRUNCATE: (arg) => new Truncate(parseInt(arg, 10)),
  UPPERCASE: () => new Uppercase(),
  PREFIX: (arg) => new Prefix(arg),
  SUFFIX: (arg) => new Suffix(arg),
}

/** Stored messages in id order, and the words that find them. */
class MessageStore {
  #messages = []
  #index = new Map() // word -> ids, ascending

  add(text) {
    this.#messages.push(text)
    const id = this.#messages.length
    // A set, so a word said twice lists the id once.
    for (const word of new Set(text.split(' ').filter((part) => part !== ''))) {
      if (!this.#index.has(word)) this.#index.set(word, [])
      this.#index.get(word).push(id)
    }
  }

  messages() {
    return [...this.#messages]
  }

  idsWithAny(keywords) {
    const found = new Set()
    for (const word of keywords) {
      for (const id of this.#index.get(word) ?? []) found.add(id)
    }
    return [...found].sort((a, b) => a - b)
  }
}

/** Prints what its transform makes of the original message. */
class PrintHandler {
  #transform
  constructor(transform) {
    this.#transform = transform
  }
  handle(message) {
    return this.#transform.apply(message)
  }
}

/** Keeps its result and prints nothing. */
class StoreHandler {
  #transform
  #store
  constructor(transform, store) {
    this.#transform = transform
    this.#store = store
  }
  handle(message) {
    this.#store.add(this.#transform.apply(message))
    return null
  }
}

class Logger {
  #handlers = []
  #store = new MessageStore()

  // ---- level 1 ----------------------------------------------------------
  addHandler(kind, arg) {
    this.#handlers.push(this.#build([kind], [arg]))
  }

  log(message) {
    // Every handler gets the original message, never another one's output.
    const printed = []
    for (const handler of this.#handlers) {
      const line = handler.handle(message)
      if (line !== null) printed.push(line)
    }
    return printed
  }

  getStored() {
    return this.#store.messages()
  }

  // ---- level 2 ----------------------------------------------------------
  search(keywords) {
    return this.#store.idsWithAny(keywords)
  }

  // ---- level 3 ----------------------------------------------------------
  addChain(kinds, args) {
    this.#handlers.push(this.#build(kinds, args))
  }

  /** One handler from its steps. STORE only ever comes last. */
  #build(kinds, args) {
    const steps = []
    kinds.forEach((kind, at) => {
      if (kind !== 'STORE') steps.push(TRANSFORMS[kind](args[at]))
    })
    if (kinds[kinds.length - 1] === 'STORE') return new StoreHandler(new Chain(steps), this.#store)
    return new PrintHandler(new Chain(steps))
  }
}
