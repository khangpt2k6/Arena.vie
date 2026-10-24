# The k-th largest three ways: one pass over a fixed array, the k closest
# points by the same idea, then a stream that keeps the answer current. All
# three keep a heap of exactly k items whose root is the one about to fall
# out, so each new value costs O(log k), never a sort of everything.


class Solution:
    # ---- level 1 ----------------------------------------------------------
    def findKthLargest(self, nums: List[int], k: int) -> int:
        # A min heap of the k largest seen so far. Its root is the smallest of
        # them, which is the k-th largest overall once every value is seen.
        heap = nums[:k]
        heapify(heap)
        for x in nums[k:]:
            if x > heap[0]:
                heapreplace(heap, x)
        return heap[0]

    # ---- level 2 ----------------------------------------------------------
    def kClosest(self, points: List[List[int]], k: int) -> List[List[int]]:
        # A max heap (negated) of the k closest so far, keyed on the squared
        # distance. No square root: it keeps the order and stays exact.
        heap = []
        for x, y in points:
            d = x * x + y * y
            if len(heap) < k:
                heappush(heap, (-d, x, y))
            elif d < -heap[0][0]:
                heapreplace(heap, (-d, x, y))
        return [[x, y] for _, x, y in heap]


# ---- level 3 ----------------------------------------------------------
class KthLargest:

    def __init__(self, k: int, nums: List[int]):
        # Keep only the k largest values. Everything smaller can never be the
        # k-th largest again, because values are only ever added.
        self.k = k
        self.heap = list(nums)
        heapify(self.heap)
        while len(self.heap) > k:
            heappop(self.heap)

    def add(self, val: int) -> int:
        if len(self.heap) < self.k:
            heappush(self.heap, val)
        elif val > self.heap[0]:
            heapreplace(self.heap, val)
        return self.heap[0]
