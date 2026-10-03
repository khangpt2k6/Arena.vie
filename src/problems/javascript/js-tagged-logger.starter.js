// ---- level 1 ----------------------------------------------------------
/** @returns {(...args) => void} */
function createLogger(env) {
  throw new Error('Not implemented')
}

// ---- level 2 ----------------------------------------------------------
/** @returns {{ log, info, warn, error }} */
function createTaggedLogger(tag, env = 'development') {
  throw new Error('Not implemented')
}

// ---- level 3 ----------------------------------------------------------
/** A constructor function. The methods go on Logger.prototype. */
function Logger(tag, env = 'development') {
  throw new Error('Not implemented')
}

Logger.prototype.log = function (...args) {
  throw new Error('Not implemented')
}

Logger.prototype.info = function (...args) {
  throw new Error('Not implemented')
}

Logger.prototype.warn = function (...args) {
  throw new Error('Not implemented')
}

Logger.prototype.error = function (...args) {
  throw new Error('Not implemented')
}

Logger.prototype.child = function (subTag) {
  throw new Error('Not implemented')
}

// ---- level 4 ----------------------------------------------------------
/** @returns {{ log, info, warn, error }} */
Logger.prototype.bound = function () {
  throw new Error('Not implemented')
}
