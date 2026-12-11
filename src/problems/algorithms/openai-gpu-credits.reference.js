// The ledger never applies a call when it arrives. It records the call, and a
// balance query replays every recorded call up to that time, in time order.
// That one decision makes late arrivals (level 2) cost nothing extra.

/**
 * Remove credits whose window has closed, and return the new balance.
 *
 * A credit is usable while now < expiresAt, and the list is sorted by
 * expiresAt, so the expired ones are all at the front.
 */
function dropExpired(credits, balance, now) {
  while (credits.length > 0 && credits[0].expiresAt <= now) {
    balance -= credits.shift().remaining
  }
  return balance
}

/** Insert a credit so the list stays sorted by expiresAt. */
function insertByExpiry(credits, credit) {
  let low = 0
  let high = credits.length
  while (low < high) {
    const middle = (low + high) >> 1
    if (credits[middle].expiresAt <= credit.expiresAt) low = middle + 1
    else high = middle
  }
  credits.splice(low, 0, credit)
}

/** Take amount from the credits that expire soonest. */
function spend(credits, amount) {
  while (amount > 0) {
    const soonest = credits[0]
    const used = Math.min(amount, soonest.remaining)
    soonest.remaining -= used
    amount -= used
    if (soonest.remaining === 0) credits.shift()
  }
}

class GPUCredits {
  // { timestamp, arrival, amount, expiresAt }. expiresAt is null for a charge.
  #calls = []

  // ---- level 1 ----------------------------------------------------------
  addCredit(creditId, amount, timestamp, expiration) {
    this.#calls.push({ timestamp, arrival: this.#calls.length, amount, expiresAt: timestamp + expiration })
  }

  charge(amount, timestamp) {
    this.#calls.push({ timestamp, arrival: this.#calls.length, amount, expiresAt: null })
  }

  getBalance(timestamp) {
    // Time order, and calls at the same timestamp in the order they arrived.
    const ordered = [...this.#calls].sort((a, b) => a.timestamp - b.timestamp || a.arrival - b.arrival)
    const credits = [] // sorted by expiresAt, soonest first
    let balance = 0 // total remaining over the list

    for (const call of ordered) {
      if (call.timestamp > timestamp) break
      balance = dropExpired(credits, balance, call.timestamp)
      if (call.expiresAt !== null) {
        insertByExpiry(credits, { expiresAt: call.expiresAt, remaining: call.amount })
        balance += call.amount
      } else if (call.amount <= balance) {
        balance -= call.amount
        spend(credits, call.amount)
      }
      // A charge larger than the balance is declined: nothing changes.
    }

    return dropExpired(credits, balance, timestamp)
  }

  // ---- level 2 ----------------------------------------------------------
  // Calls now arrive in any timestamp order. Replaying from the recorded
  // calls already handles that, so nothing is added here.
}
