// ---- level 1 ----

/** Resolves with every value in input order, or rejects with the first rejection to happen. */
function promiseAll(iterable) {
  return new Promise((resolve, reject) => {
    // Inside the executor, so a value that is not iterable rejects instead of throwing.
    const items = [...iterable]
    const results = new Array(items.length)
    let remaining = items.length
    if (remaining === 0) {
      resolve(results)
      return
    }
    items.forEach((item, index) => {
      // Promise.resolve adopts promises and thenables and wraps plain values.
      Promise.resolve(item).then((value) => {
        results[index] = value
        remaining -= 1
        if (remaining === 0) resolve(results)
      }, reject)
    })
  })
}

// ---- level 2 ----

/** Describes how each input settled, in input order. Rejects only when the input is not iterable. */
function promiseAllSettled(iterable) {
  return new Promise((resolve) => {
    // Spread, not Array.from: Array.from(5) quietly returns [] instead of failing.
    const described = [...iterable].map((item) =>
      Promise.resolve(item).then(
        (value) => ({ status: 'fulfilled', value }),
        (reason) => ({ status: 'rejected', reason }),
      ),
    )
    resolve(promiseAll(described))
  })
}

/** Resolves with the first value to fulfil, or rejects with every reason once all have rejected. */
function promiseAny(iterable) {
  return new Promise((resolve, reject) => {
    const items = [...iterable]
    const errors = new Array(items.length)
    let remaining = items.length
    if (remaining === 0) {
      reject(new AggregateError([], 'All promises were rejected'))
      return
    }
    items.forEach((item, index) => {
      Promise.resolve(item).then(resolve, (reason) => {
        // Kept by input position, not by the order the rejections arrived in.
        errors[index] = reason
        remaining -= 1
        if (remaining === 0) reject(new AggregateError(errors, 'All promises were rejected'))
      })
    })
  })
}

// ---- level 3 ----

/** Runs asyncFn over items with at most `limit` calls in flight, results in input order. */
function mapLimit(items, limit, asyncFn) {
  return new Promise((resolve, reject) => {
    const list = [...items]
    const results = new Array(list.length)
    let next = 0
    let finished = 0
    let failed = false

    const fail = (error) => {
      if (failed) return
      failed = true
      reject(error)
    }

    const startNext = () => {
      if (failed || next >= list.length) return
      const index = next++
      let pending
      try {
        pending = Promise.resolve(asyncFn(list[index], index))
      } catch (error) {
        // A synchronous throw fails the whole run right now.
        fail(error)
        return
      }
      pending.then((value) => {
        if (failed) return
        results[index] = value
        finished += 1
        if (finished === list.length) resolve(results)
        else startNext()
      }, fail)
    }

    if (list.length === 0) {
      resolve(results)
      return
    }
    for (let i = 0; i < Math.min(limit, list.length); i++) startNext()
  })
}
