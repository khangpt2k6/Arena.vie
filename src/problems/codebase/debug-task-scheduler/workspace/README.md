# Job Scheduler

The scheduler behind a small build system. Jobs have a priority and can wait
on other jobs. Four bug reports came in. Find the cause of each one and fix it
without breaking anything that works today.

## Setup

The environment is ready. Everything used here is in the Python standard
library, so there is nothing to install.

```
python main.py     # run a sample build pipeline
pytest             # run the tests in tests/
```

## Project layout

```
scheduler/heap.py       MinHeap: a binary heap of (priority, sequence, name)
scheduler/task.py       Task
scheduler/scheduler.py  Scheduler
main.py                 runs a sample pipeline
tests/                  tests you can run with pytest
```

## How the scheduler should behave

A task has a name, a priority and a list of blockers. A blocker is an earlier
task that this task waits for. A task is runnable when it has no blockers
left, is not cancelled and has not been popped yet. A task is pending until
it is completed or cancelled.

Ordering:

- `pop` returns the runnable task with the lowest priority number.
- Tasks with the same priority come out in the order they were added.

`add(name, priority, after) -> int`

- `after` is a list of task names. It can be empty.
- A name in `after` blocks the new task only if that task has been added and
  is neither done nor cancelled. An unknown, done or cancelled task does not
  block.
- Returns how many tasks the new task is waiting on. A task with no blockers
  is runnable at once.

`pop() -> str | None`

- Returns the next runnable task, following the ordering rules.
- A cancelled task is never returned.
- Popping does not complete a task.
- When no task is runnable, returns `None`. It never raises.

`complete(name) -> int`

- If `name` is unknown or already done, returns 0.
- If the task was cancelled, releases nothing and returns 0. Its waiting
  tasks were already released when it was cancelled.
- Otherwise every task waiting on `name` has one blocker fewer. Each one that
  now has no blockers and is not cancelled becomes runnable.
- Returns how many tasks became runnable.

`cancel(name) -> bool`

- If `name` is unknown, already cancelled or already done, changes nothing and
  returns `False`.
- Otherwise marks the task cancelled, releases the tasks waiting on it the same
  way `complete` does, and returns `True`.

The rest:

- `pending()` returns how many tasks are neither done nor cancelled.
- `order()` returns the names returned by `pop` so far, in order.

## Bug reports

### 1. Ties run in the wrong order

> `lint` and `typecheck` both have priority 3. `typecheck` sometimes runs
> first even though `lint` was added first.

`test_equal_priority_runs_in_the_order_added` reproduces this report.

### 2. Priorities ignored under load

> With a lot of jobs queued, a priority 5 job ran before a priority 2 job.

### 3. A job started too early

> `package` waits on two jobs. Someone cancelled one of them and then marked
> it complete by mistake. `package` started while the other job was still
> running.

### 4. Crash at the end of the queue

> `python main.py` crashes with `IndexError` once every job has run.

There are no tests for reports 2, 3 and 4 yet. Report 2 only shows up when
four or more tasks are runnable at the same time.

## Your task

Fix the four bugs in the code, not in the tests. Change only what is needed.

Some bugs hide others: a fix can leave a test failing until another bug is
fixed too.

## How you are graded

Hidden tests call `Scheduler` directly and check every return value. Some of
them already pass on the code you were given and must still pass after your
fix. The tests in `tests/` are a subset of them.
