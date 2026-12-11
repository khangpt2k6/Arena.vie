# The first slot can take any process. Every later slot can take any process
# except the one right before it. So the count is n * (n - 1) ^ (m - 1), and
# the only work left is raising to a power of up to 10^9 under a modulus:
# square the base and halve the exponent, about 30 steps.

MOD = 1_000_000_007


def power(base: int, exponent: int) -> int:
    """base ** exponent modulo MOD, by repeated squaring."""
    result = 1
    base %= MOD
    while exponent > 0:
        if exponent & 1:
            result = result * base % MOD
        base = base * base % MOD
        exponent >>= 1
    return result


class Solution:
    def countSchedules(self, nProcesses: int, nIntervals: int) -> int:
        return nProcesses % MOD * power(nProcesses - 1, nIntervals - 1) % MOD
