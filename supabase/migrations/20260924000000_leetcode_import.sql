-- LeetCode problems, imported into a room.
--
-- An imported problem is an authored problem with one extra piece: the
-- candidate writes LeetCode's `class Solution`, not a program that reads
-- stdin, so grading wraps their file in a driver that does. The driver lives
-- on the row so nobody in the room can edit it, and it stays null for a
-- problem typed by hand, which keeps those grading exactly as before.

alter table public.room_problems add column harness text;

comment on column public.room_problems.harness is
  'Python template holding the line "# @@SOLUTION@@". Null for hand written problems.';

-- What the import function already scraped and generated, keyed by slug, so a
-- second import of the same problem costs no model call. Only the function
-- (service role) touches it: RLS on and no policies.
create table public.leetcode_cache (
  slug text primary key,
  payload jsonb not null,
  created_at timestamptz not null default now()
);

alter table public.leetcode_cache enable row level security;

comment on table public.leetcode_cache is
  'Imported LeetCode problems with their generated reference and inputs. Service role only.';
