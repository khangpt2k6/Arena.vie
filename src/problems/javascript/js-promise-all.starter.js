// ---- level 1 ----

/**
 * Behaves like Promise.all, without using it.
 *
 * @param {Iterable<any>} iterable
 * @returns {Promise<any[]>}
 */
function promiseAll(iterable) {
  throw new Error('Not implemented')
}

// ---- level 2 ----

/**
 * @param {Iterable<any>} iterable
 * @returns {Promise<Array<{ status: string, value?: any, reason?: any }>>}
 */
function promiseAllSettled(iterable) {
  throw new Error('Not implemented')
}

/**
 * @param {Iterable<any>} iterable
 * @returns {Promise<any>}
 */
function promiseAny(iterable) {
  throw new Error('Not implemented')
}

// ---- level 3 ----

/**
 * @param {any[]} items
 * @param {number} limit
 * @param {(item: any, index: number) => any} asyncFn
 * @returns {Promise<any[]>}
 */
function mapLimit(items, limit, asyncFn) {
  throw new Error('Not implemented')
}
