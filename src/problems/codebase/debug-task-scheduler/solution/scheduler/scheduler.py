from scheduler.heap import MinHeap
from scheduler.task import Task


class Scheduler:
    """The task table, the dependents map, and one heap of what is runnable.

    A task enters the heap exactly once, at the moment its last blocker clears.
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
        if task.cancelled:
            return 0
        task.done = True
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
