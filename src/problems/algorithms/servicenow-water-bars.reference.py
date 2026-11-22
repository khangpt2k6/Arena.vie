# Both levels move two pointers in from the ends. For the container, the
# shorter side can never do better with a narrower partner, so it is the one
# that moves. For the rain, the lower side's water level is already settled
# by the tallest bar seen on that side, so that position is counted and the
# pointer moves on.


class Solution:
    # ---- level 1 ----------------------------------------------------------
    def maxArea(self, height: List[int]) -> int:
        left, right = 0, len(height) - 1
        best = 0
        while left < right:
            best = max(best, (right - left) * min(height[left], height[right]))
            if height[left] < height[right]:
                left += 1
            else:
                right -= 1
        return best

    # ---- level 2 ----------------------------------------------------------
    def trap(self, height: List[int]) -> int:
        left, right = 0, len(height) - 1
        left_top = right_top = 0
        water = 0
        while left < right:
            # The other pointer's bar is at least as tall as every bar seen so
            # far, so the lower end's water level is its own side's tallest bar.
            if height[left] < height[right]:
                left_top = max(left_top, height[left])
                water += left_top - height[left]
                left += 1
            else:
                right_top = max(right_top, height[right])
                water += right_top - height[right]
                right -= 1
        return water
