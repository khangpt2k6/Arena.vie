// ---- level 1 ----

/** What `this` becomes: the global object for null or undefined, a wrapper object for a primitive. */
function toThis(context) {
  if (context === null || context === undefined) return globalThis
  return Object(context)
}

Function.prototype.myCall = function myCall(context, ...args) {
  if (typeof this !== 'function') throw new TypeError('myCall must be called on a function')
  const target = toThis(context)
  // A fresh Symbol cannot clash with any key the context already has, and
  // Object.keys and JSON.stringify never see it.
  const key = Symbol('myCall')
  target[key] = this
  try {
    // Calling it as a method of target is what sets `this`.
    return target[key](...args)
  } finally {
    delete target[key]
  }
}

Function.prototype.myApply = function myApply(context, args) {
  if (typeof this !== 'function') throw new TypeError('myApply must be called on a function')
  if (args === null || args === undefined) return this.myCall(context)
  if (typeof args !== 'object' && typeof args !== 'function') {
    throw new TypeError('myApply needs an array or an array-like object')
  }
  // Array.from reads any array-like: an array, `arguments`, or { length: 2, 0: 'a', 1: 'b' }.
  return this.myCall(context, ...Array.from(args))
}

// ---- level 2 ----

Function.prototype.myBind = function myBind(context, ...bound) {
  if (typeof this !== 'function') throw new TypeError('myBind must be called on a function')
  const target = this

  // A `function`, not an arrow, so it can be called with `new`.
  function boundFn(...args) {
    // Level 3. Called with new: the bound context is ignored and target is constructed.
    // new.target is set only by `new`, so a plain call through a method of an
    // instance is not mistaken for one.
    if (new.target) return new target(...bound, ...args)
    return target.myCall(context, ...bound, ...args)
  }

  // Shares the target's prototype, so `instance instanceof boundFn` holds the
  // same way it does for a built-in bound function.
  if (target.prototype) boundFn.prototype = target.prototype
  return boundFn
}
