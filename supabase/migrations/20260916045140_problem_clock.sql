-- How long a solver actually spent on a problem, and what they were aiming at.
--
-- problem_progress already carried best_time_ms, which is easy to mistake for
-- this and is not it: that one is how long the tests took to execute, handed
-- over by the judge. Nothing until now recorded wall clock time spent thinking,
-- which is the number the countdown on the problem page is about.
--
-- Three columns, all defaulted, so every row written before this migration is
-- still valid without a backfill. A solver who has never run the clock reads as
-- zero spent across zero sittings, which is true.
--
-- RLS needs nothing here. The four policies on this table from 20260906220000
-- are table wide and keyed on `(select auth.uid()) = user_id`, so they cover
-- columns added afterwards. Worth stating rather than assuming: a policy that
-- had named its columns would have needed editing, and the reason this one does
-- not is that it does not name any.

alter table public.problem_progress
  add column if not exists spent_ms bigint not null default 0
    check (spent_ms >= 0),
  -- bigint rather than integer. The judge's time_ms fits in an int because a
  -- test run is seconds; a total across every sitting on a hard problem is the
  -- kind of number that is only ever added to.
  add column if not exists sessions integer not null default 0
    check (sessions >= 0),
  -- One per sitting, not per submission. attempts already counts submissions,
  -- and the two answer different questions: how many times you came back, and
  -- how many times you pressed submit once you were here.
  add column if not exists target_minutes integer
    check (target_minutes is null or target_minutes > 0);
  -- Null means the solver never overrode the authored budget, so the problem's
  -- own budgetMinutes is what the countdown uses. Storing the authored number
  -- here instead would freeze it: re-rating a problem later would then leave
  -- every existing row pointing at the old figure.

comment on column public.problem_progress.spent_ms is
  'Wall clock milliseconds spent on this problem, summed across sittings. Not best_time_ms, which is how long the tests ran.';

comment on column public.problem_progress.sessions is
  'How many separate sittings the clock has been started for.';

comment on column public.problem_progress.target_minutes is
  'The solver''s own budget for this problem. Null means use the problem''s authored budgetMinutes.';
