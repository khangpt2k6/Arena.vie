# Both levels sweep left to right and keep the farthest index reached so far.
# Level 1 fails as soon as the sweep steps past it. Level 2 is a breadth first
# search in disguise: the indices one more jump can land on form a window,
# and the next window ends at the farthest index any of them reaches.


class Solution:
    # ---- level 1 ----------------------------------------------------------
    def canJump(self, nums: List[int]) -> bool:
        farthest = 0
        for i, step in enumerate(nums):
            if i > farthest:
                return False
            farthest = max(farthest, i + step)
        return True

    # ---- level 2 ----------------------------------------------------------
    def jump(self, nums: List[int]) -> int:
        jumps = 0
        window_end = 0  # the last index the jumps so far can land on
        farthest = 0  # the farthest index one more jump can land on
        for i in range(len(nums) - 1):
            farthest = max(farthest, i + nums[i])
            if i == window_end:
                jumps += 1
                window_end = farthest
        return jumps
