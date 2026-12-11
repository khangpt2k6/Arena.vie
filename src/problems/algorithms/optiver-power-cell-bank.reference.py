# A rack is a dict of cellId -> (loadedAt, ratedDuration). Every call first
# drops the spent cells, so the rest of the code only ever sees live ones.
# Cells are ranked by the moment their rated window ends (loadedAt +
# ratedDuration): the later it ends, the more charge is left. Racks are small,
# so picking a cell is a scan. The editorial covers the heap version.
from typing import List


class PowerCellBank:

    def __init__(self, numRacks: int):
        self._racks = [dict() for _ in range(numRacks)]
        self._capacity = [2 ** (index + 1) for index in range(numRacks)]

    def _drop_spent(self, timestamp: float) -> None:
        for rack in self._racks:
            spent = [cell for cell, (loaded, rated) in rack.items() if timestamp - loaded >= 2 * rated]
            for cell in spent:
                del rack[cell]

    @staticmethod
    def _is_charged(cell: tuple, timestamp: float) -> bool:
        loaded, rated = cell
        return timestamp - loaded < rated

    @staticmethod
    def _most_charged(rack: dict) -> str:
        # Latest window end first, then the smallest id.
        return min(rack, key=lambda cell: (-(rack[cell][0] + rack[cell][1]), cell))

    @staticmethod
    def _most_depleted(rack: dict) -> str:
        return min(rack, key=lambda cell: (rack[cell][0] + rack[cell][1], cell))

    # ---- level 1 ----------------------------------------------------------
    def loadCell(self, timestamp: float, cellId: str, ratedDuration: float) -> bool:
        self._drop_spent(timestamp)
        for rack, capacity in zip(self._racks, self._capacity):
            if len(rack) < capacity:
                rack[cellId] = (timestamp, ratedDuration)
                return True
        return False

    def discharge(self, timestamp: float, maxDispatch: int) -> List[str]:
        self._drop_spent(timestamp)
        self._equalise(timestamp)
        dispatched = []
        for _ in range(maxDispatch):
            active = next((index for index, rack in enumerate(self._racks) if rack), None)
            if active is None:
                break
            rack = self._racks[active]
            cell = self._most_charged(rack)
            state = 'charged' if self._is_charged(rack.pop(cell), timestamp) else 'depleted'
            dispatched.append('%s:%s' % (cell, state))
            self._shift_inward(active)
        return dispatched

    # ---- level 2 ----------------------------------------------------------
    def _shift_inward(self, vacated: int) -> None:
        # The hole travels to the back: each rack hands its most charged cell
        # to the rack in front of it, until the rack behind has nothing to give.
        index = vacated
        while index + 1 < len(self._racks) and self._racks[index + 1]:
            behind = self._racks[index + 1]
            cell = self._most_charged(behind)
            self._racks[index][cell] = behind.pop(cell)
            index += 1

    # ---- level 3 ----------------------------------------------------------
    def _equalise(self, timestamp: float) -> None:
        for index in range(len(self._racks) - 1):
            front, rear = self._racks[index], self._racks[index + 1]
            while front and self._below_sag(front, timestamp):
                if not any(self._is_charged(cell, timestamp) for cell in rear.values()):
                    break
                # The most charged cell of the rear rack is a charged one,
                # because at least one charged cell is in there.
                weak, strong = self._most_depleted(front), self._most_charged(rear)
                front[strong], rear[weak] = rear.pop(strong), front.pop(weak)

    def _below_sag(self, rack: dict, timestamp: float) -> bool:
        charged = sum(1 for cell in rack.values() if self._is_charged(cell, timestamp))
        return 2 * charged < len(rack)
