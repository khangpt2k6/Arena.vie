const balancesOf = (transactions) => {
  const rows = transactions.map((line, index) => {
    const [account, stamp, currency, amount] = line.split(',').map((field) => field.trim());
    return { stamp: Number(stamp), index, account, currency, amount: Number(amount) };
  });
  rows.sort((a, b) => a.stamp - b.stamp || a.index - b.index);
  const balances = new Map(); // "account,currency" -> balance
  for (const { account, currency, amount } of rows) {
    const key = `${account},${currency}`;
    const current = balances.get(key) ?? 0;
    // A debit that would go below zero is rejected, but the pair is still listed.
    balances.set(key, current + amount >= 0 ? current + amount : current);
  }
  return balances;
};

const compare = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

// ---- levels 1 and 2 ---------------------------------------------------
/**
 * @param {string[]} transactions
 * @return {string[]}
 */
var computeBalances = function(transactions) {
  const balances = balancesOf(transactions);
  const keys = [...balances.keys()].map((key) => key.split(','));
  keys.sort((a, b) => compare(a[0], b[0]) || compare(a[1], b[1]));
  return keys.map(([account, currency]) => `${account},${currency},${balances.get(`${account},${currency}`)}`);
};

// ---- level 3 ----------------------------------------------------------
/**
 * @param {string[]} transactions
 * @param {number} minimum
 * @return {string[]}
 */
var rebalance = function(transactions, minimum) {
  const balances = balancesOf(transactions);
  const firstSeen = new Map();
  for (const line of transactions) {
    const account = line.split(',')[0].trim();
    if (!firstSeen.has(account)) firstSeen.set(account, firstSeen.size);
  }

  const byCurrency = new Map();
  for (const [key, balance] of balances) {
    const [account, currency] = key.split(',');
    if (!byCurrency.has(currency)) byCurrency.set(currency, []);
    byCurrency.get(currency).push([account, balance]);
  }

  const out = [];
  for (const currency of [...byCurrency.keys()].sort(compare)) {
    const held = byCurrency.get(currency).sort((a, b) => firstSeen.get(a[0]) - firstSeen.get(b[0]));
    const total = held.reduce((sum, [, balance]) => sum + balance, 0);
    if (total < minimum * held.length) {
      out.push(`${currency},INSUFFICIENT`);
      continue;
    }
    const donors = held.filter(([, balance]) => balance > minimum).map(([account, balance]) => [account, balance - minimum]);
    let d = 0;
    for (const [account, balance] of held) {
      let need = minimum - balance;
      while (need > 0) {
        const give = Math.min(need, donors[d][1]);
        out.push(`${donors[d][0]},${account},${currency},${give}`);
        need -= give;
        donors[d][1] -= give;
        if (donors[d][1] === 0) d += 1;
      }
    }
  }
  return out;
};
