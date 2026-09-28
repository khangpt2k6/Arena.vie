from scheduler.scheduler import Scheduler


def drain(scheduler):
    names = []
    while True:
        name = scheduler.pop()
        if name is None:
            return names
        names.append(name)


def test_right_child_is_compared():
    scheduler = Scheduler()
    for name, priority in [("a", 1), ("b", 9), ("c", 2), ("d", 8), ("e", 3)]:
        scheduler.add(name, priority, [])
    assert drain(scheduler) == ["a", "c", "e", "d", "b"]


def test_deep_heap_orders_everything():
    scheduler = Scheduler()
    priorities = [7, 3, 9, 1, 8, 2, 6, 4, 5, 0]
    for index, priority in enumerate(priorities):
        scheduler.add("t%d" % index, priority, [])
    assert drain(scheduler) == ["t%d" % priorities.index(p) for p in sorted(priorities)]


def test_ties_keep_insertion_order():
    scheduler = Scheduler()
    for name in ["lint", "typecheck", "docs", "unit"]:
        scheduler.add(name, 3, [])
    assert drain(scheduler) == ["lint", "typecheck", "docs", "unit"]


def test_ties_and_priorities_mixed():
    scheduler = Scheduler()
    for name, priority in [("x", 2), ("y", 1), ("z", 2), ("w", 1), ("v", 2)]:
        scheduler.add(name, priority, [])
    assert drain(scheduler) == ["y", "w", "x", "z", "v"]


def test_pop_on_empty_returns_none():
    scheduler = Scheduler()
    assert scheduler.pop() is None


def test_pop_after_draining_returns_none():
    scheduler = Scheduler()
    scheduler.add("a", 1, [])
    assert scheduler.pop() == "a"
    assert scheduler.pop() is None


def test_only_cancelled_left():
    scheduler = Scheduler()
    scheduler.add("a", 1, [])
    scheduler.cancel("a")
    assert scheduler.pop() is None


def test_complete_after_cancel_releases_nothing():
    scheduler = Scheduler()
    scheduler.add("unit", 1, [])
    scheduler.add("lint", 1, [])
    assert scheduler.add("package", 1, ["unit", "lint"]) == 2
    scheduler.cancel("unit")
    assert scheduler.complete("unit") == 0
    assert drain(scheduler) == ["lint"]
    assert scheduler.complete("lint") == 1
    assert scheduler.pop() == "package"


def test_two_blockers_both_needed():
    scheduler = Scheduler()
    scheduler.add("a", 1, [])
    scheduler.add("b", 1, [])
    scheduler.add("c", 1, ["a", "b"])
    assert scheduler.complete("a") == 0
    assert scheduler.complete("b") == 1


def test_popped_task_stays_pending():
    scheduler = Scheduler()
    scheduler.add("a", 1, [])
    scheduler.add("b", 2, [])
    scheduler.pop()
    assert scheduler.pending() == 2


def test_add_counts_only_live_blockers():
    scheduler = Scheduler()
    scheduler.add("done", 1, [])
    scheduler.add("gone", 1, [])
    scheduler.pop()
    scheduler.complete("done")
    scheduler.cancel("gone")
    assert scheduler.add("new", 1, ["done", "gone", "ghost"]) == 0


def test_chain_runs_in_dependency_order():
    scheduler = Scheduler()
    scheduler.add("a", 3, [])
    scheduler.add("b", 1, ["a"])
    scheduler.add("c", 1, ["b"])
    order = []
    while True:
        name = scheduler.pop()
        if name is None:
            break
        order.append(name)
        scheduler.complete(name)
    assert order == ["a", "b", "c"]
    assert scheduler.order() == ["a", "b", "c"]
