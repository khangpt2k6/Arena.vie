-- Take the LeetCode import back out.
--
-- 20260924000000 added two things for it: public.leetcode_cache, and the
-- harness column on public.room_problems. The import copied LeetCode's
-- statements word for word and showed them to candidates, so the feature is
-- gone from the app and its edge function is deleted. This file removes what
-- only the import used.
--
-- The cache goes. Only the import function read or wrote it, through the
-- service role. It never had a policy, a trigger, a function or a Realtime
-- publication of its own, so dropping the table takes its primary key index,
-- its RLS flag, its comment and its default grants with it. No `cascade`:
-- if something did come to depend on it, this should fail loudly rather than
-- take that something along.
--
-- The harness column stays, and so do the rows. Rooms the import opened are
-- ordinary authored problems with a driver on the row, and grading still
-- wraps the candidate's file in it, so dropping the column would break
-- grading in those rooms. Whether to delete them is the owner's call, made
-- separately. They are the rows where `harness is not null`.

drop table if exists public.leetcode_cache;

comment on column public.room_problems.harness is
  'Python template holding the line "# @@SOLUTION@@". Set only by the removed LeetCode import; null for hand written problems.';
