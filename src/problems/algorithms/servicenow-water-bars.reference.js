// Both levels move two pointers in from the ends. For the container, the
// shorter side can never do better with a narrower partner, so it is the one
// that moves. For the rain, the lower side's water level is already settled
// by the tallest bar seen on that side, so that position is counted and the
// pointer moves on.

// ---- level 1 ----------------------------------------------------------
/**
 * @param {number[]} height
 * @return {number}
 */
var maxArea = function(height) {
  let left = 0
  let right = height.length - 1
  let best = 0
  while (left < right) {
    best = Math.max(best, (right - left) * Math.min(height[left], height[right]))
    if (height[left] < height[right]) left += 1
    else right -= 1
  }
  return best
};

// ---- level 2 ----------------------------------------------------------
/**
 * @param {number[]} height
 * @return {number}
 */
var trap = function(height) {
  let left = 0
  let right = height.length - 1
  let leftTop = 0
  let rightTop = 0
  let water = 0
  while (left < right) {
    // The other pointer's bar is at least as tall as every bar seen so far,
    // so the lower end's water level is its own side's tallest bar.
    if (height[left] < height[right]) {
      leftTop = Math.max(leftTop, height[left])
      water += leftTop - height[left]
      left += 1
    } else {
      rightTop = Math.max(rightTop, height[right])
      water += rightTop - height[right]
      right -= 1
    }
  }
  return water
};
