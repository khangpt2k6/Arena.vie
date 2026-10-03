// ---- level 1 ----

/**
 * Runs fn on the first call that returns normally and hands back that same
 * result on every later call. A call that throws is not remembered, so the
 * next call tries again.
 */
function once(fn) {
  let done = false
  let result
  return function (...args) {
    if (done) return result
    // `done` is set only after fn returns, so a throw leaves it false.
    result = fn.apply(this, args)
    done = true
    return result
  }
}

// ---- level 2 ----

/** Copies fn's name and length onto the wrapper. Both are read-only, so assigning them does nothing. */
function keepShape(wrapper, fn) {
  Object.defineProperty(wrapper, 'name', { value: fn.name, configurable: true })
  Object.defineProperty(wrapper, 'length', { value: fn.length, configurable: true })
  return wrapper
}

/** Calls before, then fn, then after, all with the caller's this. Returns fn's result. */
function wrap(fn, hooks = {}) {
  const { before, after } = hooks
  const wrapped = function (...args) {
    if (before) before.apply(this, args)
    const result = fn.apply(this, args)
    if (after) after.call(this, result, ...args)
    return result
  }
  return keepShape(wrapped, fn)
}

/** Reports how long each call took on the injected clock, whether it returned or threw. */
function timed(fn, clock, report) {
  const name = fn.name || 'anonymous'
  const wrapped = function (...args) {
    const started = clock.now()
    let ok = false
    try {
      const result = fn.apply(this, args)
      ok = true
      return result
    } finally {
      report({ name, ms: clock.now() - started, ok })
    }
  }
  return keepShape(wrapped, fn)
}

// ---- level 3 ----

/** Runs fn once, wait ms after the last call of a burst, with that last call's this and args. */
function debounce(fn, wait, clock) {
  let timer = null
  const debounced = function (...args) {
    if (timer !== null) clock.cancel(timer)
    // An arrow keeps this call's `this`.
    timer = clock.schedule(() => {
      timer = null
      fn.apply(this, args)
    }, wait)
  }
  debounced.cancel = () => {
    if (timer !== null) clock.cancel(timer)
    timer = null
  }
  return debounced
}

/** Runs fn at most once per wait ms: the first call at once, the latest skipped call at the end of the window. */
function throttle(fn, wait, clock) {
  let lastRun = null
  let pending = null
  let timer = null

  const run = (self, args) => {
    lastRun = clock.now()
    fn.apply(self, args)
  }

  const throttled = function (...args) {
    const now = clock.now()
    if (timer === null && (lastRun === null || now - lastRun >= wait)) {
      run(this, args)
      return
    }
    // Inside the window: remember only the latest call.
    pending = { self: this, args }
    if (timer === null) {
      timer = clock.schedule(() => {
        timer = null
        const next = pending
        pending = null
        run(next.self, next.args)
      }, lastRun + wait - now)
    }
  }
  throttled.cancel = () => {
    if (timer !== null) clock.cancel(timer)
    timer = null
    pending = null
    lastRun = null
  }
  return throttled
}
