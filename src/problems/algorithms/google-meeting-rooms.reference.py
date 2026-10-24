# Meetings sorted by start time, with a min heap of the times rooms free up.
# Level 1 only counts rooms, level 2 also names them (a second heap of free
# room numbers), level 3 caps the rooms and makes meetings wait.


class Solution:
    # ---- level 1 ----------------------------------------------------------
    def minMeetingRooms(self, intervals: List[List[int]]) -> int:
        ends = []  # end time of the meeting in each room in use
        for start, end in sorted(intervals):
            if ends and ends[0] <= start:
                heapreplace(ends, end)  # the earliest room is free again: reuse it
            else:
                heappush(ends, end)
        return len(ends)

    # ---- level 2 ----------------------------------------------------------
    def assignRooms(self, intervals: List[List[int]]) -> List[int]:
        order = sorted(range(len(intervals)), key=lambda i: (intervals[i][0], i))
        free = []  # room numbers ready for a meeting, lowest first
        busy = []  # (end, room) for every room in use
        opened = 0
        room_of = [0] * len(intervals)
        for i in order:
            start, end = intervals[i]
            while busy and busy[0][0] <= start:
                heappush(free, heappop(busy)[1])
            if free:
                room = heappop(free)
            else:
                room = opened
                opened += 1
            room_of[i] = room
            heappush(busy, (end, room))
        return room_of

    # ---- level 3 ----------------------------------------------------------
    def mostBooked(self, n: int, meetings: List[List[int]]) -> int:
        free = list(range(n))
        heapify(free)
        busy = []  # (time the room frees up, room)
        held = [0] * n
        for start, end in sorted(meetings):
            while busy and busy[0][0] <= start:
                heappush(free, heappop(busy)[1])
            if free:
                room = heappop(free)
                heappush(busy, (end, room))
            else:
                # Wait for the room that frees first (lowest number on a tie)
                # and keep the meeting's length.
                frees_at, room = heappop(busy)
                heappush(busy, (frees_at + end - start, room))
            held[room] += 1
        return held.index(max(held))
