// The first slot can take any process. Every later slot can take any process
// except the one right before it. So the count is n * (n - 1) ^ (m - 1), and
// the only work left is raising to a power of up to 10^9 under a modulus:
// square the base and halve the exponent, about 30 steps.
//
// Two residues below 10^9 + 7 multiply to about 10^18, past what a double
// holds exactly, so the arithmetic is done in BigInt.

const MOD = 1000000007n

// base ** exponent modulo MOD, by repeated squaring.
function power(base, exponent) {
  let result = 1n
  base %= MOD
  while (exponent > 0n) {
    if (exponent & 1n) result = (result * base) % MOD
    base = (base * base) % MOD
    exponent >>= 1n
  }
  return result
}

/**
 * @param {number} nProcesses
 * @param {number} nIntervals
 * @return {number}
 */
var countSchedules = function(nProcesses, nIntervals) {
  const n = BigInt(nProcesses)
  const m = BigInt(nIntervals)
  return Number(((n % MOD) * power(n - 1n, m - 1n)) % MOD)
}
