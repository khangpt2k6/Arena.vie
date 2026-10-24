# Two string scans that are all edge cases: walk an abbreviation against a
# word, then read an integer out of a messy string. Both read one character
# at a time and build numbers digit by digit, never by slicing and converting.

INT_MAX = 2 ** 31 - 1
INT_MIN = -(2 ** 31)


class Solution:
    # ---- level 1 ----------------------------------------------------------
    def validWordAbbreviation(self, word: str, abbr: str) -> bool:
        i = j = 0  # i walks the word, j the abbreviation
        while i < len(word) and j < len(abbr):
            if abbr[j].isdigit():
                if abbr[j] == "0":
                    return False  # a leading zero, or a skip of zero letters
                skip = 0
                while j < len(abbr) and abbr[j].isdigit():
                    skip = skip * 10 + ord(abbr[j]) - 48
                    j += 1
                i += skip
            else:
                if word[i] != abbr[j]:
                    return False
                i += 1
                j += 1
        # Both must run out together: a skip past the end leaves i too big.
        return i == len(word) and j == len(abbr)

    # ---- level 2 ----------------------------------------------------------
    def myAtoi(self, s: str) -> int:
        i, n = 0, len(s)
        while i < n and s[i] == " ":
            i += 1
        sign = 1
        if i < n and s[i] in "+-":
            sign = -1 if s[i] == "-" else 1
            i += 1
        value = 0
        while i < n and s[i].isdigit():
            value = value * 10 + ord(s[i]) - 48
            # Clamp as soon as it is out of range, so the number never grows
            # past 11 digits however long the input is.
            if sign * value > INT_MAX:
                return INT_MAX
            if sign * value < INT_MIN:
                return INT_MIN
            i += 1
        return sign * value
