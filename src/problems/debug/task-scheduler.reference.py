# One entry per bug you fix: (function or method name, one line on the root cause)
# Methods are written Class.method, for example ('Scheduler.pop', 'why').
BUGS = [
    ('MinHeap._less', 'compared priority only, so ties lost insertion order'),
    ('MinHeap._sift_down', 'only compared the left child, so the invariant broke at three or more'),
    ('Scheduler.complete', 'released the dependents of a task that had been cancelled'),
    ('Scheduler.pop', 'no empty guard, so an exhausted scheduler raised instead of returning None'),
]


class MinHeap:
    """An array backed binary heap over (priority, sequence, name) triples.

    It knows nothing about tasks. Keeping it that way is what lets the ordering
    bugs be reasoned about without reading the scheduler at all.
    """

    def __init__(self):
        self._items = []

    def __len__(self):
        return len(self._items)

    def _less(self, left, right):
        first = self._items[left]
        second = self._items[right]
        if first[0] != second[0]:
            return first[0] < second[0]
        return first[1] < second[1]

    def _swap(self, left, right):
        self._items[left], self._items[right] = self._items[right], self._items[left]

    def _sift_up(self, index):
        while index > 0:
            parent = (index - 1) // 2
            if not self._less(index, parent):
                break
            self._swap(index, parent)
            index = parent

    def _sift_down(self, index):
        size = len(self._items)
        while True:
            child = 2 * index + 1
            if child >= size:
                break
            right = child + 1
            if right < size and self._less(right, child):
                child = right
            if not self._less(child, index):
                break
            self._swap(index, child)
            index = child

    def push(self, priority, sequence, name):
        self._items.append((priority, sequence, name))
        self._sift_up(len(self._items) - 1)

    def pop(self):
        top = self._items[0]
        last = self._items.pop()
        if self._items:
            self._items[0] = last
            self._sift_down(0)
        return top[2]


class Task:
    """One unit of work and the count of things it is still waiting on."""

    def __init__(self, name, priority, sequence, blockers):
        self.name = name
        self.priority = int(priority)
        self.sequence = sequence
        self.blockers = blockers
        self.cancelled = False
        self.done = False


class Scheduler:
    """The task table, the dependents map, and one heap of what is runnable.

    A task enters the heap exactly once, at the moment its last blocker clears.
    Everything that goes wrong in this problem goes wrong around that sentence.
    """

    def __init__(self):
        self._tasks = {}
        self._dependents = {}
        self._heap = MinHeap()
        self._next = 0
        self._popped = []

    def add(self, name, priority, after):
        blocking = [
            dep for dep in after
            if dep in self._tasks and not self._tasks[dep].done and not self._tasks[dep].cancelled
        ]
        task = Task(name, priority, self._next, len(blocking))
        self._next += 1
        self._tasks[name] = task
        for dep in blocking:
            self._dependents.setdefault(dep, []).append(name)
        if task.blockers == 0:
            self._heap.push(task.priority, task.sequence, name)
        return task.blockers

    def _release(self, name):
        released = 0
        for dependent in self._dependents.get(name, []):
            other = self._tasks[dependent]
            other.blockers -= 1
            if other.blockers == 0 and not other.cancelled:
                self._heap.push(other.priority, other.sequence, dependent)
                released += 1
        return released

    def pop(self):
        while len(self._heap):
            name = self._heap.pop()
            if self._tasks[name].cancelled:
                continue
            self._popped.append(name)
            return name
        return None

    def complete(self, name):
        task = self._tasks.get(name)
        if task is None or task.done:
            return 0
        task.done = True
        if task.cancelled:
            return 0
        return self._release(name)

    def cancel(self, name):
        task = self._tasks.get(name)
        if task is None or task.cancelled or task.done:
            return False
        task.cancelled = True
        # A cancelled task will never run, so anything waiting on it stops
        # waiting. Leaving them blocked forever would be a different bug.
        self._release(name)
        return True

    def pending(self):
        return sum(
            1 for task in self._tasks.values()
            if not task.done and not task.cancelled
        )

    def order(self):
        return list(self._popped)
