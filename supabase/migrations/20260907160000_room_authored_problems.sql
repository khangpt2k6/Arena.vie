-- A problem the interviewer writes in the room, with its own test cases.
--
-- Until now a room could only load one of the twenty six built in problems.
-- Those have a runner that drives the solver's classes and judges what the
-- runner emits. A problem written during an interview has no runner, so it
-- uses the shape every online judge uses instead: each case is stdin in and
-- expected stdout out, and the candidate's own prints are the answer.
--
-- One honest limit is baked into the policies below. Grading runs in the
-- browser of whoever presses the button, so a case whose content that browser
-- cannot read cannot be run there either. Hidden cases are therefore hidden
-- from the candidate and runnable only by the interviewer. Pretending
-- otherwise would mean shipping the answers to the person being tested.

alter table public.rooms
  add column uses_custom_problem boolean not null default false;

comment on column public.rooms.uses_custom_problem is
  'True when the room is running the interviewer''s own problem rather than problem_slug.';

create table public.room_problems (
  room_id uuid primary key references public.rooms (id) on delete cascade,
  title text not null default 'Untitled problem',
  -- Plain text with light markdown. Rendered, never executed.
  statement text not null default '',
  -- What the candidate finds in the editor when the problem is loaded.
  starter text not null default '',
  updated_at timestamptz not null default now()
);

comment on table public.room_problems is
  'One authored problem per room. The owner writes it; everybody with a seat reads it.';

create trigger room_problems_touch
  before update on public.room_problems
  for each row execute function public.touch_updated_at();

create table public.room_cases (
  id bigint generated always as identity primary key,
  room_id uuid not null references public.rooms (id) on delete cascade,
  -- Display order, and the order grading walks.
  ordinal int not null,
  name text not null default '',
  input text not null default '',
  expected text not null default '',
  -- A hidden case is not readable by a seat holder, so it is also not runnable
  -- in their browser. Only the interviewer can grade against it.
  hidden boolean not null default false,
  -- Two cases in one room cannot claim the same position, which is what lets
  -- the order be edited by swapping ordinals rather than rewriting the list.
  constraint room_cases_order_unique unique (room_id, ordinal)
);

comment on table public.room_cases is
  'Test cases for the authored problem: stdin in, expected stdout out.';

create index room_cases_room_ordinal_idx on public.room_cases (room_id, ordinal);

-- ---------------------------------------------------------------------------
-- Row level security
-- ---------------------------------------------------------------------------

alter table public.room_problems enable row level security;
alter table public.room_cases enable row level security;

-- The statement has to reach the candidate, so a seat is enough to read it.
create policy room_problems_select on public.room_problems
  for select to authenticated
  using (private.holds_seat(room_id) or private.owns_room(room_id));

create policy room_problems_write on public.room_problems
  for all to authenticated
  using (private.owns_room(room_id))
  with check (private.owns_room(room_id));

-- A seat holder sees the visible cases. The owner sees everything.
create policy room_cases_select on public.room_cases
  for select to authenticated
  using (
    private.owns_room(room_id)
    or (private.holds_seat(room_id) and hidden = false)
  );

create policy room_cases_write on public.room_cases
  for all to authenticated
  using (private.owns_room(room_id))
  with check (private.owns_room(room_id));

-- ---------------------------------------------------------------------------
-- How many cases are there really?
-- ---------------------------------------------------------------------------

-- A candidate should know that hidden cases exist and how many, without being
-- able to read them. A count cannot come from a select the policy filters, so
-- it comes from here.
create or replace function public.case_counts(p_room uuid)
returns table (visible int, hidden int)
language sql
security definer
set search_path = ''
stable
as $$
  select
    count(*) filter (where c.hidden = false)::int,
    count(*) filter (where c.hidden = true)::int
  from public.room_cases c
  where c.room_id = p_room
    and (private.holds_seat(p_room) or private.owns_room(p_room));
$$;

-- ---------------------------------------------------------------------------
-- Realtime
-- ---------------------------------------------------------------------------

-- Both are streamed, so a candidate sees the statement appear and the case
-- list grow while the interviewer is still writing them. Realtime honours the
-- policies above, so a hidden case never reaches a candidate's client.
alter publication supabase_realtime add table public.room_problems;
alter publication supabase_realtime add table public.room_cases;
