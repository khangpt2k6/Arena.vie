// A grocery coupon system in three parts: item coupons, then category coupons
// that stack under an 80% cap, then choosing coupons on a point budget.
// Every amount is whole cents and every percent is a whole number, so the
// savings stay exact integers until the one rounding step per item.
const CAP = 8000; // the most one item can save, in hundredths of a percent
const POINT_BUDGET = 20;
const POINT_COST = { item: 2, category: 5 };

// numerator / denominator to the nearest whole number, exact halves to even.
// Math.round would send every half up, which is not what the round wants.
function roundHalfEven(numerator, denominator) {
  const quotient = Math.floor(numerator / denominator);
  const remainder = numerator - quotient * denominator;
  if (2 * remainder > denominator) return quotient + 1;
  if (2 * remainder === denominator && quotient % 2 === 1) return quotient + 1;
  return quotient;
}

function percents(discounts, kind) {
  const table = new Map();
  for (const discount of discounts) {
    if (discount.type === kind) table.set(discount.name, discount.percent_off);
  }
  return table;
}

// What is left after both coupons is (100 - a)% of (100 - b)% of the price.
function saving(item, byItem, byCategory) {
  const kept = (100 - (byItem.get(item.name) ?? 0)) * (100 - (byCategory.get(item.category) ?? 0));
  const off = Math.min(10000 - kept, CAP);
  return roundHalfEven(item.price * off, 10000);
}

// Every set of coupons that fits the budget, with its point cost. Each coupon
// doubles the list, minus the sets it would push over budget.
function affordableSubsets(discounts) {
  const subsets = [{ chosen: [], points: 0 }];
  for (const discount of discounts) {
    const cost = POINT_COST[discount.type];
    const grown = [];
    for (const { chosen, points } of subsets) {
      if (points + cost <= POINT_BUDGET) grown.push({ chosen: [...chosen, discount], points: points + cost });
    }
    subsets.push(...grown);
  }
  return subsets;
}

// ---- level 1 ----------------------------------------------------------
/**
 * @param {Array<{name: string, price: number}>} items
 * @param {Array<{name: string, percent_off: number}>} discounts
 * @return {number[]}
 */
var applyDiscounts = function(items, discounts) {
  const percentByName = new Map(discounts.map((discount) => [discount.name, discount.percent_off]));
  let subtotal = 0;
  let totalDiscount = 0;
  for (const item of items) {
    subtotal += item.price;
    totalDiscount += roundHalfEven(item.price * (percentByName.get(item.name) ?? 0), 100);
  }
  return [subtotal, totalDiscount, subtotal - totalDiscount];
};

// ---- level 2 ----------------------------------------------------------
/**
 * @param {Array<{name: string, price: number, category: string}>} items
 * @param {Array<{type: string, name: string, percent_off: number}>} discounts
 * @return {number[]}
 */
var applyStackedDiscounts = function(items, discounts) {
  const byItem = percents(discounts, 'item');
  const byCategory = percents(discounts, 'category');
  let subtotal = 0;
  let totalDiscount = 0;
  for (const item of items) {
    subtotal += item.price;
    totalDiscount += saving(item, byItem, byCategory);
  }
  return [subtotal, totalDiscount, subtotal - totalDiscount];
};

// ---- level 3 ----------------------------------------------------------
/**
 * @param {Array<{name: string, price: number, category: string}>} items
 * @param {Array<{type: string, name: string, percent_off: number}>} discounts
 * @return {number[]}
 */
var optimizeDiscounts = function(items, discounts) {
  let bestSaving = 0;
  let bestPoints = 0;
  for (const { chosen, points } of affordableSubsets(discounts)) {
    const found = applyStackedDiscounts(items, chosen)[1];
    if (found > bestSaving || (found === bestSaving && points < bestPoints)) {
      bestSaving = found;
      bestPoints = points;
    }
  }
  return [bestSaving, bestPoints];
};
