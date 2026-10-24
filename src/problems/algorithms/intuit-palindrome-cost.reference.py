# The cost of one substring is floor(odd / 2), where odd is how many letters
# appear an odd number of times in it. odd always has the same parity as the
# substring's length, so floor(odd / 2) = (odd - (length % 2)) / 2 and the sum
# splits in two:
#   the sum of odd over every substring, which is, letter by letter, the
#   number of substrings holding that letter an odd number of times,
#   minus the number of substrings of odd length.
# A substring s[i:j] holds letter c an odd number of times exactly when the
# prefix parities of c at i and at j differ. Counting the prefixes where the
# parity is 1 gives the pairs that differ as ones * (n + 1 - ones). O(n) in
# total, because each letter only walks its own positions.


class Solution:
    def palindromeCostSum(self, s: str) -> int:
        n = len(s)
        positions = {}
        for index, letter in enumerate(s):
            positions.setdefault(letter, []).append(index)

        odd_total = 0
        for spots in positions.values():
            # The prefix of length p holds an odd count of this letter for p in
            # (spots[0], spots[1]], (spots[2], spots[3]], ... and, when the
            # count is odd, (spots[-1], n].
            ones = 0
            for k in range(0, len(spots) - 1, 2):
                ones += spots[k + 1] - spots[k]
            if len(spots) % 2 == 1:
                ones += n - spots[-1]
            odd_total += ones * (n + 1 - ones)

        # Prefix lengths 0..n: a substring has odd length when its two ends
        # differ in parity.
        even_ends = n // 2 + 1
        odd_ends = (n + 1) // 2
        odd_length = even_ends * odd_ends

        return (odd_total - odd_length) // 2
