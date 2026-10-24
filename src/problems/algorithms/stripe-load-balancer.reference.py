class Solution:
    def routeConnections(self, numTargets: int, maxPerTarget: int, requests: List[str]) -> List[str]:
        where = {}                                      # connId -> target
        members = [dict() for _ in range(numTargets)]   # target -> its connIds, in join order
        up = [True] * numTargets
        out = []
        cursor = 0                                      # where the round robin looks first

        def place(conn):
            nonlocal cursor
            for step in range(numTargets):
                target = (cursor + step) % numTargets
                if up[target] and len(members[target]) < maxPerTarget:
                    members[target][conn] = True
                    where[conn] = target
                    cursor = (target + 1) % numTargets
                    return '%s,%d' % (conn, target)
            return conn + ',REJECTED'

        for request in requests:
            kind, arg = request.split(',', 1)
            if kind == 'CONNECT':
                if arg in where:
                    out.append('%s,%d' % (arg, where[arg]))
                else:
                    out.append(place(arg))
            elif kind == 'DISCONNECT':
                target = where.pop(arg, None)
                if target is not None:
                    del members[target][arg]
            else:  # SHUTDOWN
                target = int(arg)
                if not up[target]:
                    continue
                up[target] = False
                evicted = list(members[target])
                members[target].clear()
                for conn in evicted:
                    del where[conn]
                    out.append(place(conn))
        return out
