// Finds the one user who messaged everyone and heard from no one.
//
// Every question goes through the log, and the log is the expensive part, so
// the search is two passes of at most n - 1 and 2(n - 1) calls. Nothing is
// kept between searches, so it is a function, not a class.

const NOBODY = -1

function findSpammer(log, users) {
  const candidate = lastStanding(log, users)
  return isSpammer(log, users, candidate) ? candidate : NOBODY
}

/**
 * The only user the elimination pass could not rule out.
 *
 * Each call rules one of two users out. If the candidate did not message u,
 * the candidate is not the spammer. If they did, u received a message, so u
 * is not the spammer.
 */
function lastStanding(log, users) {
  let candidate = 0
  for (let user = 1; user < users; user += 1) {
    if (!log.hasMessaged(candidate, user)) candidate = user
  }
  return candidate
}

/**
 * Check the survivor against everyone, asking nothing twice.
 *
 * The elimination pass already saw the candidate message every user after
 * it, so only the users before it need the outgoing check.
 */
function isSpammer(log, users, candidate) {
  for (let user = 0; user < users; user += 1) {
    if (user === candidate) continue
    if (user < candidate && !log.hasMessaged(candidate, user)) return false
    if (log.hasMessaged(user, candidate)) return false
  }
  return true
}
