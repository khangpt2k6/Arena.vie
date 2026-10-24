/**
 * @param {number} numTargets
 * @param {number} maxPerTarget
 * @param {string[]} requests
 * @return {string[]}
 */
var routeConnections = function(numTargets, maxPerTarget, requests) {
  const where = new Map(); // connId -> target
  const members = Array.from({ length: numTargets }, () => new Map()); // join order
  const up = new Array(numTargets).fill(true);
  const out = [];
  let cursor = 0; // where the round robin looks first

  const place = (conn) => {
    for (let step = 0; step < numTargets; step++) {
      const target = (cursor + step) % numTargets;
      if (up[target] && members[target].size < maxPerTarget) {
        members[target].set(conn, true);
        where.set(conn, target);
        cursor = (target + 1) % numTargets;
        return `${conn},${target}`;
      }
    }
    return `${conn},REJECTED`;
  };

  for (const request of requests) {
    const comma = request.indexOf(',');
    const kind = request.slice(0, comma);
    const arg = request.slice(comma + 1);
    if (kind === 'CONNECT') {
      out.push(where.has(arg) ? `${arg},${where.get(arg)}` : place(arg));
    } else if (kind === 'DISCONNECT') {
      if (where.has(arg)) {
        members[where.get(arg)].delete(arg);
        where.delete(arg);
      }
    } else {
      const target = Number(arg);
      if (!up[target]) continue;
      up[target] = false;
      const evicted = [...members[target].keys()];
      members[target].clear();
      for (const conn of evicted) {
        where.delete(conn);
        out.push(place(conn));
      }
    }
  }
  return out;
};
