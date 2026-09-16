class Backoff:
    """How long a job waits between goes, and when it stops getting them.

    The scheduler holds one of these per job and never asks it anything else.
    That is the whole reason a rule somebody else wrote can take its place.
    """

    def __init__(self, limit: int) -> None:
        self._limit = limit

    def next_delay(self, attempt: int):
        """Units to wait before attempt + 1, or None to stop trying."""
        if attempt >= self._limit:
            return None
        return 2 ** (attempt - 1)


class Retry:
    """One job's history of goes, and the rule that decides the next one."""

    def __init__(self, rule) -> None:
        self._rule = rule
        self._attempts = 0
        self._failures = 0
        self._due = 0

    @property
    def attempts(self) -> int:
        return self._attempts

    @property
    def due(self) -> int:
        return self._due

    def use(self, rule) -> None:
        """Swap in a rule written by somebody else."""
        self._rule = rule

    def arm(self, failures: int) -> int:
        """Say how many of the coming goes come back broken."""
        self._failures = failures
        return self._failures

    def plan(self, limit: int) -> list:
        """The delays the rule asks for, from the first go until it gives up."""
        delays = []
        for attempt in range(1, limit + 1):
            delay = self._rule.next_delay(attempt)
            if delay is None:
                break
            delays.append(delay)
        return delays

    def begin(self) -> bool:
        """Count this go, and answer whether it is one of the ones that works."""
        self._attempts += 1
        if self._failures <= 0:
            return True
        self._failures -= 1
        return False

    def defer(self, now: int):
        """When the job may be tried again, or None once the rule gives up."""
        delay = self._rule.next_delay(self._attempts)
        if delay is None:
            return None
        self._due = now + delay
        return self._due


class Job:
    """One step of a build: what it costs, what it owes, and how it is doing.

    It reads its own state through the steps it waits on rather than being told
    when they finish. A prerequisite that fails is therefore never propagated
    anywhere: the jobs downstream of it simply start answering skipped.
    """

    WAITING = 'waiting'
    BLOCKED = 'blocked'
    BACKOFF = 'backoff'
    DONE = 'done'
    FAILED = 'failed'
    SKIPPED = 'skipped'

    def __init__(self, name: str, duration: int, priority: int, order: int, retry: Retry) -> None:
        self.name = name
        self.duration = duration
        self.priority = priority
        self.order = order
        self.retry = retry
        self._state = self.WAITING
        self._needs = []

    def state(self) -> str:
        if self._state in (self.DONE, self.FAILED):
            return self._state
        for need in self._needs:
            upstream = need.state()
            if upstream in (self.FAILED, self.SKIPPED):
                return self.SKIPPED
            if upstream != self.DONE:
                return self.BLOCKED
        return self._state

    def must_follow(self, other) -> int:
        """Wait for other. Returns how many steps this job now waits on."""
        if all(need is not other for need in self._needs):
            self._needs.append(other)
        return len(self._needs)

    def depends_on(self, other) -> bool:
        return any(need is other or need.depends_on(other) for need in self._needs)

    def runnable(self, now: int) -> bool:
        here = self.state()
        if here == self.WAITING:
            return True
        return here == self.BACKOFF and self.retry.due <= now

    def waking(self):
        """The time this job comes back, or None when nothing is holding it."""
        return self.retry.due if self.state() == self.BACKOFF else None

    def finished(self) -> bool:
        return self.state() in (self.DONE, self.FAILED, self.SKIPPED)

    def succeed(self) -> None:
        self._state = self.DONE

    def hold(self) -> None:
        self._state = self.BACKOFF

    def give_up(self) -> None:
        self._state = self.FAILED


class BuildScheduler:
    """A build queue that picks what runs next and moves the clock as it goes."""

    ATTEMPT_LIMIT = 3
    PLAN_LENGTH = 8

    def __init__(self, clock) -> None:
        self._clock = clock
        self._jobs = {}
        self._order = []
        self._custom = set()

    def submit(self, name: str, duration: int, priority: int) -> int:
        if name in self._jobs:
            raise ValueError('duplicate job')
        retry = Retry(Backoff(self.ATTEMPT_LIMIT))
        job = Job(name, duration, priority, len(self._order), retry)
        self._jobs[name] = job
        self._order.append(job)
        return sum(1 for entry in self._order if not entry.finished())

    def step(self) -> str:
        job = self._next()
        if job is None:
            return 'idle'
        now = self._clock.advance(job.duration)
        if job.retry.begin():
            job.succeed()
            return 'run %s %d' % (job.name, now)
        due = job.retry.defer(now)
        if due is None:
            job.give_up()
            return 'fail %s %d' % (job.name, now)
        job.hold()
        return 'retry %s %d' % (job.name, due)

    def status(self, name: str) -> str:
        return self._find(name).state()

    def report(self) -> list:
        return ['%s %s' % (job.name, job.state()) for job in self._order]

    def require(self, name: str, prerequisite: str) -> int:
        job = self._find(name)
        needed = self._find(prerequisite)
        if needed is job or needed.depends_on(job):
            raise ValueError('cycle')
        return job.must_follow(needed)

    def ready(self) -> list:
        return [job.name for job in self._runnable(self._clock.now())]

    def flaky(self, name: str, failures: int) -> int:
        return self._find(name).retry.arm(failures)

    def attempts(self, name: str) -> int:
        return self._find(name).retry.attempts

    def policy(self, name: str, rule) -> int:
        self._find(name).retry.use(rule)
        self._custom.add(name)
        return len(self._custom)

    def plan(self, name: str) -> list:
        return self._find(name).retry.plan(self.PLAN_LENGTH)

    def _find(self, name: str) -> Job:
        if name not in self._jobs:
            raise ValueError('unknown job')
        return self._jobs[name]

    def _runnable(self, now: int) -> list:
        ready = [job for job in self._order if job.runnable(now)]
        ready.sort(key=lambda job: (-job.priority, job.order))
        return ready

    def _next(self):
        """The job to run now, moving the clock on to a due retry if it has to."""
        ready = self._runnable(self._clock.now())
        if ready:
            return ready[0]
        due = [when for when in (job.waking() for job in self._order) if when is not None]
        if not due:
            return None
        self._clock.advance(min(due) - self._clock.now())
        ready = self._runnable(self._clock.now())
        return ready[0] if ready else None
