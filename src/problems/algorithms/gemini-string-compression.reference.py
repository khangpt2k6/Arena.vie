# Run-length compression written over the input, LeetCode 443. A read index
# finds each block, a write index trails behind it, and the write index can
# never pass the read index, so nothing is overwritten before it is read.


class Solution:
    def compress(self, chars: List[str]) -> int:
        write = 0
        read = 0
        n = len(chars)
        while read < n:
            ch = chars[read]
            start = read
            while read < n and chars[read] == ch:
                read += 1
            chars[write] = ch
            write += 1
            run = read - start
            # A block of one is the character alone. A longer block adds its
            # length one digit per entry, which is never more entries than the
            # block had, so write stays at or behind read.
            if run > 1:
                for digit in str(run):
                    chars[write] = digit
                    write += 1
        return write
