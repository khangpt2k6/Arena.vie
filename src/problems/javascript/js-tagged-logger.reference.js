// Levels 1 and 2 build loggers out of closures: the env and the tag live in
// the scope of the function that made them, so the returned functions work
// however they are called. Level 3 moves the methods onto a prototype so every
// logger shares one copy, and pays for it with `this`. Level 4 gets detached
// calls back without giving the sharing up.

// ---- level 1 ----------------------------------------------------------
function createLogger(env) {
  // Decided once, when the logger is made. The closure remembers it.
  const enabled = env !== 'production'
  return function log(...args) {
    // Rest in, spread out: every argument reaches the console as itself, so
    // an object is still inspected rather than flattened to [object Object].
    if (enabled) console.log(...args)
  }
}

// ---- level 2 ----------------------------------------------------------
function createTaggedLogger(tag, env = 'development') {
  const prefix = `[${tag}]`
  const writer = (method) =>
    function (...args) {
      // Production keeps errors and drops everything else.
      if (env === 'production' && method !== 'error') return
      console[method](prefix, ...args)
    }
  return { log: writer('log'), info: writer('info'), warn: writer('warn'), error: writer('error') }
}

// ---- level 3 ----------------------------------------------------------
function Logger(tag, env = 'development') {
  // Called without new, `this` is not a fresh Logger. Start over with new
  // rather than writing tag and env onto whatever `this` happens to be.
  if (!new.target) return new Logger(tag, env)
  this.tag = tag
  this.env = env
}

/** Throws unless the method was called on a Logger. */
function requireLogger(self, method) {
  if (!(self instanceof Logger)) {
    throw new TypeError(`Logger.prototype.${method} needs a Logger as this. Use logger.bound()`)
  }
}

/** One console call for one logger, reading tag and env off it at call time. */
function write(logger, method, args) {
  requireLogger(logger, method)
  if (logger.env === 'production' && method !== 'error') return
  console[method](`[${logger.tag}]`, ...args)
}

// Assigned one by one rather than replacing Logger.prototype with an object
// literal, which would lose Logger.prototype.constructor.
Logger.prototype.log = function (...args) {
  write(this, 'log', args)
}

Logger.prototype.info = function (...args) {
  write(this, 'info', args)
}

Logger.prototype.warn = function (...args) {
  write(this, 'warn', args)
}

Logger.prototype.error = function (...args) {
  write(this, 'error', args)
}

Logger.prototype.child = function (subTag) {
  requireLogger(this, 'child')
  return new Logger(`${this.tag}:${subTag}`, this.env)
}

// ---- level 4 ----------------------------------------------------------
// Bound copies are made on first request and remembered per logger. A
// WeakMap keeps them off the instance, so the methods still live only on the
// prototype, and lets a logger nobody holds any more be collected.
const boundCopies = new WeakMap()

Logger.prototype.bound = function () {
  requireLogger(this, 'bound')
  if (!boundCopies.has(this)) {
    boundCopies.set(
      this,
      Object.freeze({
        log: this.log.bind(this),
        info: this.info.bind(this),
        warn: this.warn.bind(this),
        error: this.error.bind(this),
      }),
    )
  }
  return boundCopies.get(this)
}
