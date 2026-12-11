# A part may be rearranged, so nesting never matters: only the counts do. A
# part works when its length is even and its wildcards can cover the gap
# between "(" and ")" plus the gap between "[" and "]". Leftover wildcards
# then come in pairs and turn into "()" pairs.

ROUND = {'(': 1, ')': -1}
SQUARE = {'[': 1, ']': -1}


class Solution:
    def countBalancedSplits(self, s: str) -> int:
        if len(s) % 2:
            return 0  # one of the two parts would have odd length
        allRound, allSquare, allWild = self.tally(s)
        roundGap = squareGap = wild = splits = 0
        for i in range(len(s) - 1):
            ch = s[i]
            roundGap += ROUND.get(ch, 0)
            squareGap += SQUARE.get(ch, 0)
            wild += ch == '?'
            if i % 2 == 0:
                continue  # the left part s[0..i] has odd length
            left = self.covers(roundGap, squareGap, wild)
            right = self.covers(allRound - roundGap, allSquare - squareGap, allWild - wild)
            splits += left and right
        return splits

    def tally(self, s: str) -> List[int]:
        roundGap = s.count('(') - s.count(')')
        squareGap = s.count('[') - s.count(']')
        return [roundGap, squareGap, s.count('?')]

    def covers(self, roundGap: int, squareGap: int, wild: int) -> bool:
        # Each missing bracket costs one wildcard. The length is even, so
        # whatever is left over is an even number of wildcards.
        return abs(roundGap) + abs(squareGap) <= wild
