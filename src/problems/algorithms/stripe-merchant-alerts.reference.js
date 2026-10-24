const runAlerts = (logs, volume, resolve) => {
  const rows = logs.map((line) => {
    const [stamp, merchant, code, count] = line.split(',');
    return { stamp: Number(stamp), merchant, code: Number(code), count: Number(count) };
  });

  let head = 0; // rows[head..] that are still in the window, since rows are sorted
  const failures = new Map(); // "merchant|code" -> failures in the window
  const successes = new Map(); // merchant -> 200s in the window
  const active = new Map(); // merchant -> Set of codes with an open alert
  const events = [];

  const bump = (row, sign) => {
    if (row.code === 200) {
      successes.set(row.merchant, (successes.get(row.merchant) ?? 0) + sign * row.count);
    } else {
      const key = `${row.merchant}|${row.code}`;
      failures.set(key, (failures.get(key) ?? 0) + sign * row.count);
    }
  };
  const firing = (merchant, code) => {
    const fails = failures.get(`${merchant}|${code}`) ?? 0;
    return fails >= 5 && (!volume || fails * 100 > (successes.get(merchant) ?? 0));
  };
  const openSet = (merchant) => {
    if (!active.has(merchant)) active.set(merchant, new Set());
    return active.get(merchant);
  };

  let i = 0;
  while (i < rows.length) {
    const stamp = rows[i].stamp;
    let j = i;
    while (j < rows.length && rows[j].stamp === stamp) bump(rows[j++], 1); // every log at this second joins first
    while (rows[head].stamp < stamp - 29) bump(rows[head++], -1);

    for (let k = i; k < j; k++) {
      const { merchant, code } = rows[k];
      if (code !== 200 && !openSet(merchant).has(code) && firing(merchant, code)) {
        openSet(merchant).add(code);
        events.push([stamp, merchant, code, 'TRIGGER']);
      }
    }
    if (resolve) {
      const merchants = new Set(rows.slice(i, j).map((row) => row.merchant));
      for (const merchant of merchants) {
        for (const code of [...openSet(merchant)].sort((a, b) => a - b)) {
          if (!firing(merchant, code)) {
            openSet(merchant).delete(code);
            events.push([stamp, merchant, code, 'RESOLVE']);
          }
        }
      }
    }
    i = j;
  }

  const order = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
  events.sort((a, b) => a[0] - b[0] || order(a[1], b[1]) || a[2] - b[2] || order(a[3], b[3]));
  return events.map(([stamp, merchant, code, kind]) => `${stamp},${kind},${merchant},${code}`);
};

// ---- level 1 ----------------------------------------------------------
/**
 * @param {string[]} logs
 * @return {string[]}
 */
var triggerAlerts = function(logs) {
  return runAlerts(logs, false, false);
};

// ---- level 2 ----------------------------------------------------------
/**
 * @param {string[]} logs
 * @return {string[]}
 */
var triggerAlertsWithVolume = function(logs) {
  return runAlerts(logs, true, false);
};

// ---- level 3 ----------------------------------------------------------
/**
 * @param {string[]} logs
 * @return {string[]}
 */
var alertsWithResolve = function(logs) {
  return runAlerts(logs, true, true);
};
