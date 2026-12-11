# Work through the prices from the highest down. Inside one price the round
# robin never has to be played out share by share: if the shares left cover
# one each, every bidder at that price gets something; if not, only the
# earliest few do.


class Solution:
    def getResults(self, bids: List[List[int]], totalShares: int) -> List[int]:
        left = totalShares
        unserved = []
        for group in self.byPriceDescending(bids):
            unserved += self.missedOut(group, left)
            left -= min(left, sum(shares for _user, shares, _price, _time in group))
        return sorted(unserved)

    def byPriceDescending(self, bids: List[List[int]]) -> List[List[List[int]]]:
        groups = defaultdict(list)
        for bid in bids:
            groups[bid[2]].append(bid)
        return [groups[price] for price in sorted(groups, reverse=True)]

    def missedOut(self, group: List[List[int]], left: int) -> List[int]:
        # The first lap hands one share to each bidder in timestamp order, so
        # exactly the first `left` bidders get anything when shares are short.
        if left >= len(group):
            return []
        inLine = sorted(group, key=lambda bid: bid[3])
        return [user for user, _shares, _price, _time in inLine[left:]]
