from scheduler.scheduler import Scheduler


def main():
    scheduler = Scheduler()
    # A lower number runs first. Equal numbers run in the order they were added.
    scheduler.add("checkout", 1, [])
    scheduler.add("docs", 5, [])
    scheduler.add("lint", 3, [])
    scheduler.add("typecheck", 3, [])
    scheduler.add("unit", 2, [])
    scheduler.add("package", 1, ["unit", "lint"])

    while True:
        job = scheduler.pop()
        if job is None:
            break
        print("running", job)
        scheduler.complete(job)
    print("order:", ", ".join(scheduler.order()))


if __name__ == "__main__":
    main()
