// ---- level 1 ----

/**
 * Returns a new function. Its first call that returns normally runs fn and
 * remembers the result; every later call returns that result without running
 * fn again.
 *
 * @param {Function} fn
 * @returns {Function}
 */
function once(fn) {
  throw new Error('Not implemented')
}

// ---- level 2 ----

/**
 * @param {Function} fn
 * @param {{ before?: Function, after?: Function }} hooks
 * @returns {Function}
 */
function wrap(fn, hooks) {
  throw new Error('Not implemented')
}

/**
 * @param {Function} fn
 * @param {{ now(): number }} clock
 * @param {(entry: { name: string, ms: number, ok: boolean }) => void} report
 * @returns {Function}
 */
function timed(fn, clock, report) {
  throw new Error('Not implemented')
}

// ---- level 3 ----

/**
 * @param {Function} fn
 * @param {number} wait
 * @param {{ now(): number, schedule(cb: Function, ms: number): number, cancel(id: number): void }} clock
 * @returns {Function}
 */
function debounce(fn, wait, clock) {
  throw new Error('Not implemented')
}

/**
 * @param {Function} fn
 * @param {number} wait
 * @param {{ now(): number, schedule(cb: Function, ms: number): number, cancel(id: number): void }} clock
 * @returns {Function}
 */
function throttle(fn, wait, clock) {
  throw new Error('Not implemented')
}
