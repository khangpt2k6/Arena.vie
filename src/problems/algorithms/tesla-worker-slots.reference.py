# A counting semaphore with k permits, replayed as a schedule. A min-heap
# holds the finish times of the workers on the job. Level 1 is first come,
# first served, so the next worker in arrival order simply takes the slot that
# frees first. Levels 2 and 3 pick among everyone waiting, so they step from
# event to event: at each instant, finished workers leave first, then new
# arrivals join the queue, then free slots go to the best waiting worker.


class Solution:
    # ---- level 1 ----------------------------------------------------------
    def startTimes(self, k: int, workers: List[List[int]]) -> List[int]:
        order = sorted(range(len(workers)), key=lambda i: (workers[i][0], i))
        busy_until = []
        start = [0] * len(workers)
        for i in order:
            arrive, duration = workers[i][0], workers[i][1]
            begin = arrive
            if len(busy_until) == k:
                # Every slot is taken: wait for the one that frees first.
                begin = max(arrive, heappop(busy_until))
            start[i] = begin
            heappush(busy_until, begin + duration)
        return start

    # ---- level 2 ----------------------------------------------------------
    def startTimesByPriority(self, k: int, workers: List[List[int]]) -> List[int]:
        return self._replay(k, workers, False)

    # ---- level 3 ----------------------------------------------------------
    def startTimesWithTimeout(self, k: int, workers: List[List[int]]) -> List[int]:
        return self._replay(k, workers, True)

    def _replay(self, k, workers, patient):
        n = len(workers)
        order = sorted(range(n), key=lambda i: (workers[i][0], i))
        start = [-1] * n
        busy_until = []
        waiting = []  # (-priority, arrival, index): the best worker on top
        nxt = 0
        now = workers[order[0]][0] if n else 0
        while nxt < n or waiting:
            while busy_until and busy_until[0] <= now:
                heappop(busy_until)
            while nxt < n and workers[order[nxt]][0] <= now:
                i = order[nxt]
                heappush(waiting, (-workers[i][2], workers[i][0], i))
                nxt += 1
            while waiting and len(busy_until) < k:
                _, arrive, i = heappop(waiting)
                if patient and arrive + workers[i][3] < now:
                    continue  # gave up before a slot came free
                start[i] = now
                heappush(busy_until, now + workers[i][1])
            # The next instant anything can change.
            events = []
            if nxt < n:
                events.append(workers[order[nxt]][0])
            if waiting:
                events.append(busy_until[0])
            if not events:
                break
            now = min(events)
        return start
