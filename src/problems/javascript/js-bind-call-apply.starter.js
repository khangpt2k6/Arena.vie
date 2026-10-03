// ---- level 1 ----

/**
 * fn.myCall(context, ...args) behaves like fn.call(context, ...args).
 * Do not use call, apply, bind or Reflect.apply anywhere.
 */
Function.prototype.myCall = function myCall(context, ...args) {
  throw new Error('Not implemented')
}

/**
 * fn.myApply(context, args) behaves like fn.apply(context, args).
 */
Function.prototype.myApply = function myApply(context, args) {
  throw new Error('Not implemented')
}

// ---- level 2 ----

/**
 * fn.myBind(context, ...boundArgs) behaves like fn.bind(context, ...boundArgs).
 */
Function.prototype.myBind = function myBind(context, ...boundArgs) {
  throw new Error('Not implemented')
}
