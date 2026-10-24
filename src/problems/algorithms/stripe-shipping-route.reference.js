const legsOf = (routes) =>
  routes
    .split(',')
    .filter((entry) => entry.trim() !== '')
    .map((entry) => {
      const [origin, dest, carrier, cost] = entry.split(':').map((part) => part.trim());
      return { origin, dest, carrier, cost: Number(cost) };
    });

const show = (legs) => legs.map((leg) => `${leg.origin}:${leg.dest}:${leg.carrier}:${leg.cost}`);

// ---- level 1 ----------------------------------------------------------
/**
 * @param {string} routes
 * @param {string} source
 * @param {string} target
 * @return {number}
 */
var directCost = function(routes, source, target) {
  let best = -1;
  for (const leg of legsOf(routes)) {
    if (leg.origin === source && leg.dest === target && (best === -1 || leg.cost < best)) best = leg.cost;
  }
  return best;
};

// ---- level 2 ----------------------------------------------------------
/**
 * @param {string} routes
 * @param {string} source
 * @param {string} target
 * @return {string[]}
 */
var cheapestRoute = function(routes, source, target) {
  // The cheapest leg into each country from source, and out of each country to target.
  const into = new Map();
  const outOf = new Map();
  let best = null;
  for (const leg of legsOf(routes)) {
    if (leg.origin === source && leg.dest === target && (best === null || leg.cost < best.cost)) {
      best = { cost: leg.cost, legs: [leg] };
    }
    if (leg.origin === source && (!into.has(leg.dest) || leg.cost < into.get(leg.dest).cost)) into.set(leg.dest, leg);
    if (leg.dest === target && (!outOf.has(leg.origin) || leg.cost < outOf.get(leg.origin).cost)) outOf.set(leg.origin, leg);
  }
  for (const [middle, first] of into) {
    const second = outOf.get(middle);
    if (second && (best === null || first.cost + second.cost < best.cost)) {
      best = { cost: first.cost + second.cost, legs: [first, second] };
    }
  }
  return best ? show(best.legs) : [];
};

// ---- level 3 ----------------------------------------------------------
/**
 * @param {string} routes
 * @param {string} source
 * @param {string} target
 * @return {string[]}
 */
var cheapestRouteAnyStops = function(routes, source, target) {
  const outOf = new Map();
  for (const leg of legsOf(routes)) {
    if (!outOf.has(leg.origin)) outOf.set(leg.origin, []);
    outOf.get(leg.origin).push(leg);
  }

  // A binary min-heap of [spent, country].
  const heap = [];
  const push = (item) => {
    heap.push(item);
    let i = heap.length - 1;
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (heap[parent][0] <= heap[i][0]) break;
      [heap[parent], heap[i]] = [heap[i], heap[parent]];
      i = parent;
    }
  };
  const pop = () => {
    const top = heap[0];
    const last = heap.pop();
    if (heap.length > 0) {
      heap[0] = last;
      let i = 0;
      for (;;) {
        const left = 2 * i + 1;
        const right = left + 1;
        let small = i;
        if (left < heap.length && heap[left][0] < heap[small][0]) small = left;
        if (right < heap.length && heap[right][0] < heap[small][0]) small = right;
        if (small === i) break;
        [heap[small], heap[i]] = [heap[i], heap[small]];
        i = small;
      }
    }
    return top;
  };

  const dist = new Map([[source, 0]]);
  const cameBy = new Map();
  push([0, source]);
  while (heap.length > 0) {
    const [spent, country] = pop();
    if (spent > dist.get(country)) continue;
    if (country === target) break;
    for (const leg of outOf.get(country) ?? []) {
      const total = spent + leg.cost;
      if (!dist.has(leg.dest) || total < dist.get(leg.dest)) {
        dist.set(leg.dest, total);
        cameBy.set(leg.dest, leg);
        push([total, leg.dest]);
      }
    }
  }
  if (!dist.has(target)) return [];
  const path = [];
  for (let country = target; country !== source; country = cameBy.get(country).origin) {
    path.push(cameBy.get(country));
  }
  return show(path.reverse());
};
