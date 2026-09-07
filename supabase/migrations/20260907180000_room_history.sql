-- Keep a session readable after it ends.
--
-- Every read policy in this feature so far has been written in terms of
-- private.holds_seat, which is false the moment somebody leaves. That is the
-- right test for a live room: it is what caps the room at four people and what
-- stops a stranger broadcasting into the document. It is the wrong test for
-- history, because leaving is exactly when history starts to matter. Ten
-- minutes after an interview both people could still describe every line that
-- was written, and the app could no longer show them any of it.
--
-- So there are two questions now, not one. holds_seat asks whether you are in
-- the room. was_in_room asks whether you ever were. Live behaviour keeps the
-- first; the record uses the second.
--
-- Widening a read is where a privacy decision gets made by accident, so each
-- one below is deliberate:
--
--   the document, the chat, the roster   everyone in the room watched these
--                                        happen live, so reading them back
--                                        discloses nothing new
--
--   the timeline                         the owner sees all of it. A former
--                                        participant sees only their own rows,
--                                        because a paste flag is a judgment
--                                        about a person and their peers are
--                                        not the audience for it
--
--   notes, scores, hidden cases          unchanged, owner only. These were
--                                        never visible to the room and history
--                                        is not a reason to publish them

-- ---------------------------------------------------------------------------
-- Were you ever in this room?
-- ---------------------------------------------------------------------------

create or replace function private.was_in_room(p_room uuid)
returns boolean
language sql
security definer
set search_path = ''
stable
as $$
  select exists (
    select 1
    from public.room_participants rp
    where rp.room_id = p_room
      and rp.user_id = (select auth.uid())
  );
$$;

comment on function private.was_in_room(uuid) is
  'Membership without regard to left_at. holds_seat is the live test; this one is the historical one.';

-- Same reason as the holds_seat grant: a policy runs as the querying role, and
-- security definer decides what the function may read, not who may call it.
revoke all on function private.was_in_room(uuid) from public, anon;
grant execute on function private.was_in_room(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- What was submitted
-- ---------------------------------------------------------------------------

create table if not exists public.room_submissions (
  id bigint generated always as identity primary key,
  room_id uuid not null references public.rooms (id) on delete cascade,
  author uuid references auth.users (id) on delete set null,
  -- Denormalised on purpose. The display name lives on the participant row and
  -- can be edited on a later join; what history wants is the name that was on
  -- screen when this ran.
  by_name text not null default '',
  kind text not null check (kind in ('builtin', 'authored')),
  problem_title text not null default '',
  passed int not null default 0,
  total int not null default 0,
  -- Cases the grader could not read, so could not run. A candidate's browser
  -- never receives the hidden cases, so its own report is honest about the gap.
  unrunnable int not null default 0,
  time_ms int not null default 0,
  -- The file exactly as it was graded. Without this a score is a number with
  -- nothing behind it, and the shared document has moved on since.
  source text not null default '',
  at timestamptz not null default now()
);

comment on table public.room_submissions is
  'One graded run. Kept with its source so a score can be read back against the code that earned it.';

create index if not exists room_submissions_room_at_idx
  on public.room_submissions (room_id, at desc);
create index if not exists room_submissions_author_idx
  on public.room_submissions (author);

alter table public.room_submissions enable row level security;

-- You may record your own run while you hold the seat.
create policy submissions_insert on public.room_submissions
  for insert to authenticated
  with check (private.holds_seat(room_id) and author = (select auth.uid()));

-- The owner reads every run in their room; anyone else reads only their own.
-- A candidate reviewing their own attempt is the point; reading a later
-- candidate's attempt at the same problem is not.
create policy submissions_select on public.room_submissions
  for select to authenticated
  using (private.owns_room(room_id) or author = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- Reads that outlive the seat
-- ---------------------------------------------------------------------------

drop policy if exists participants_select on public.room_participants;
create policy participants_select on public.room_participants
  for select to authenticated
  using (
    user_id = (select auth.uid())
    or private.was_in_room(room_id)
    or private.owns_room(room_id)
  );

drop policy if exists messages_select on public.room_messages;
create policy messages_select on public.room_messages
  for select to authenticated
  using (private.was_in_room(room_id) or private.owns_room(room_id));

drop policy if exists doc_log_select on public.room_doc_log;
create policy doc_log_select on public.room_doc_log
  for select to authenticated
  using (private.was_in_room(room_id) or private.owns_room(room_id));

drop policy if exists events_select on public.room_events;
create policy events_select on public.room_events
  for select to authenticated
  using (
    private.owns_room(room_id)
    or (private.was_in_room(room_id) and actor = (select auth.uid()))
  );

-- ---------------------------------------------------------------------------
-- The list of past rooms
-- ---------------------------------------------------------------------------

-- Deliberately not a widened select on public.rooms. That table holds the join
-- code and the document blob, and a person who has left a room has no business
-- with either. This returns the columns history actually shows and nothing
-- else, which keeps the code unreadable once you are out.
create or replace function public.room_history(p_limit int default 60)
returns table (
  room_id uuid,
  title text,
  problem_slug text,
  language text,
  role text,
  is_owner boolean,
  created_at timestamptz,
  closed_at timestamptz,
  joined_at timestamptz,
  left_at timestamptz,
  seats int,
  messages int,
  submissions int,
  best_passed int,
  best_total int,
  doc_slices int,
  last_activity timestamptz
)
language sql
security definer
set search_path = ''
stable
as $$
  select
    r.id,
    r.title,
    r.problem_slug,
    r.language,
    rp.role,
    r.owner_id = (select auth.uid()),
    r.created_at,
    r.closed_at,
    rp.joined_at,
    rp.left_at,
    (select count(*)::int from public.room_participants p where p.room_id = r.id),
    (select count(*)::int from public.room_messages m where m.room_id = r.id),
    (select count(*)::int from public.room_submissions s where s.room_id = r.id),
    -- The best attempt, and the total it was out of. Ordering on the ratio
    -- rather than the raw count keeps a 3/3 above a 5/50.
    coalesce(best.passed, 0),
    coalesce(best.total, 0),
    (select count(*)::int from public.room_doc_log d where d.room_id = r.id),
    greatest(
      r.created_at,
      coalesce((select max(m.sent_at) from public.room_messages m where m.room_id = r.id), r.created_at),
      coalesce((select max(s.at) from public.room_submissions s where s.room_id = r.id), r.created_at),
      coalesce(r.doc_saved_at, r.created_at)
    )
  from public.room_participants rp
  join public.rooms r on r.id = rp.room_id
  left join lateral (
    select s.passed, s.total
    from public.room_submissions s
    where s.room_id = r.id
      and (r.owner_id = (select auth.uid()) or s.author = (select auth.uid()))
    order by
      case when s.total > 0 then s.passed::numeric / s.total else 0 end desc,
      s.passed desc,
      s.at desc
    limit 1
  ) best on true
  where rp.user_id = (select auth.uid())
  order by r.created_at desc
  limit greatest(1, least(coalesce(p_limit, 60), 200));
$$;

comment on function public.room_history(int) is
  'Every room the caller was ever seated in, newest first, with the counts the list page shows. Never returns the join code or the document blob.';

grant execute on function public.room_history(int) to authenticated;
