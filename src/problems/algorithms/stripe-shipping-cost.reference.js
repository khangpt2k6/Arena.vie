/**
 * @param {string[]} rates
 * @param {string} destination
 * @param {number} quantity
 * @return {number}
 */
var calculateShipping = function(rates, destination, quantity) {
  let unit = null;
  let base = null;
  let found = false;
  const tiers = [];
  for (const row of rates) {
    const fields = row.split(',');
    if (fields[0] !== destination) continue;
    found = true;
    if (fields[1] === 'unit') {
      unit = Number(fields[2]);
    } else if (fields[1] === 'base') {
      base = [Number(fields[2]), Number(fields[3])];
    } else {
      const upTo = fields[2] === '*' ? null : Number(fields[2]);
      tiers.push([upTo, Number(fields[3])]);
    }
  }

  if (!found) return -1;
  if (quantity <= 0) return 0;
  if (unit !== null) return unit * quantity;

  // Items 1..priced are already paid for. A base row pays for its items at once.
  let total = 0;
  let priced = 0;
  if (base !== null) {
    [priced, total] = base;
    if (quantity <= priced) return total;
  }

  let lower = 0; // the previous tier's upTo: this tier starts at item lower + 1
  for (const [upTo, price] of tiers) {
    const upper = upTo === null ? quantity : Math.min(upTo, quantity);
    const first = Math.max(lower, priced);
    if (upper > first) total += (upper - first) * price;
    if (upTo === null || upTo >= quantity) break;
    lower = upTo;
  }
  return total;
};
