from scheduler.scheduler import Scheduler


def test_dependency_waits_for_its_blocker():
    scheduler = Scheduler()
    assert scheduler.add("build", 1, []) == 0
    assert scheduler.add("test", 2, ["build"]) == 1
    assert scheduler.pop() == "build"
    assert scheduler.complete("build") == 1
    assert scheduler.pop() == "test"


def test_lower_number_runs_first():
    scheduler = Scheduler()
    scheduler.add("slow", 5, [])
    scheduler.add("fast", 1, [])
    assert scheduler.pop() == "fast"


def test_cancel_releases_waiting_tasks():
    scheduler = Scheduler()
    scheduler.add("a", 1, [])
    scheduler.add("b", 1, ["a"])
    assert scheduler.cancel("a") is True
    assert scheduler.pending() == 1


def test_equal_priority_runs_in_the_order_added():
    scheduler = Scheduler()
    for name in ["first", "second", "third"]:
        scheduler.add(name, 2, [])
    assert [scheduler.pop() for _ in range(3)] == ["first", "second", "third"]
