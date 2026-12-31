const WINDOW_MS = 60_000

/**
 * So many calls a minute from one address, then a wait. Every instance of the
 * function counts for itself, so this slows somebody down who hammers the
 * server. It is not a quota.
 */
export function limiter(perMinute: number, now: () => number = Date.now): (address: string) => number {
  let since = now()
  let calls = new Map<string, number>()
  return (address) => {
    const at = now()
    if (at - since >= WINDOW_MS) {
      since = at
      calls = new Map()
    }
    const count = (calls.get(address) ?? 0) + 1
    calls.set(address, count)
    return count > perMinute ? Math.max(1, Math.ceil((since + WINDOW_MS - at) / 1000)) : 0
  }
}
