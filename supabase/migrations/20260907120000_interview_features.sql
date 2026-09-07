-- Foundations for the interview features: private notes, a scorecard, a
-- replayable document log, a session timeline, and an approval queue.
--
-- Two rules shape every policy here.
--
-- The interviewer's notes and ratings must never reach the candidate, even
-- though the candidate holds a seat in the same room. Seat membership is
-- therefore not sufficient for those tables: they check ownership.
--
-- The document log and the timeline are written by everyone and read only by
-- the owner. A candidate can add to the record of their own session but cannot
-- read back what was recorded, which is what stops the log becoming a side
-- channel for reading someone else's session.

-- ---------------------------------------------------------------------------
-- Is the caller the owner of this room?
-- ---------------------------------------------------------------------------

create or replace function private.owns_room(p_room uuid)
returns boolean
language sql
security definer
set search_path = ''
stable
as $$
  select exists (
    select 1 from public.rooms r
    where r.id = p_room and r.owner_id = (select auth.uid())
  );
$$;

grant execute on function private.owns_room(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- The interviewer's private notes
-- ---------------------------------------------------------------------------

create table public.room_notes (
  room_id uuid primary key references public.rooms (id) on delete cascade,
  body text not null default '',
  updated_at timestamptz not null default now()
);

comment on table public.room_notes is
  'Owner only. Never published to realtime, so a candidate cannot even observe that it changed.';

create trigger room_notes_touch
  before update on public.room_notes
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- The scorecard
-- ---------------------------------------------------------------------------

create table public.room_scores (
  room_id uuid not null references public.rooms (id) on delete cascade,
  criterion text not null,
  -- Four points, deliberately even: there is no neutral middle to hide in.
  rating smallint check (rating is null or rating between 1 and 4),
  comment text,
  updated_at timestamptz not null default now(),
  primary key (room_id, criterion)
);

comment on table public.room_scores is
  'Owner only, one row per rubric criterion.';

create trigger room_scores_touch
  before update on public.room_scores
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- The document log, for replay
-- ---------------------------------------------------------------------------

create table public.room_doc_log (
  id bigint generated always as identity primary key,
  room_id uuid not null references public.rooms (id) on delete cascade,
  -- A Yjs update, already coalesced client side over a couple of seconds.
  -- Storing one row per keystroke would be tens of thousands of rows an hour
  -- for a replay nobody needs at that granularity.
  update_bytes bytea not null,
  author uuid references auth.users (id) on delete set null,
  at timestamptz not null default now()
);

comment on table public.room_doc_log is
  'Ordered Yjs updates. Applying them in id order reconstructs the session at any point, which is what the replay scrubber walks.';

create index room_doc_log_room_id_idx on public.room_doc_log (room_id, id);
create index room_doc_log_author_idx on public.room_doc_log (author);

-- ---------------------------------------------------------------------------
-- The session timeline
-- ---------------------------------------------------------------------------

create table public.room_events (
  id bigint generated always as identity primary key,
  room_id uuid not null references public.rooms (id) on delete cascade,
  actor uuid references auth.users (id) on delete set null,
  -- joined, left, ran, submitted, pasted, problem_changed, level_unlocked,
  -- pen_granted, screen_shared
  kind text not null,
  detail jsonb not null default '{}'::jsonb,
  at timestamptz not null default now()
);

comment on table public.room_events is
  'What happened and when. A paste of several hundred characters is a row here, which is a signal for the interviewer rather than an accusation.';

create index room_events_room_at_idx on public.room_events (room_id, at);
create index room_events_actor_idx on public.room_events (actor);

-- ---------------------------------------------------------------------------
-- The approval queue
-- ---------------------------------------------------------------------------

alter table public.rooms
  add column requires_approval boolean not null default false;

comment on column public.rooms.requires_approval is
  'When true the code alone does not grant a seat: join_room parks the caller in room_requests and the owner admits them.';

create table public.room_requests (
  room_id uuid not null references public.rooms (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  display_name text not null,
  requested_at timestamptz not null default now(),
  decided_at timestamptz,
  approved boolean,
  primary key (room_id, user_id)
);

comment on table public.room_requests is
  'Waiting room. A row with decided_at null is somebody knocking.';

create index room_requests_room_idx on public.room_requests (room_id) where decided_at is null;
create index room_requests_user_idx on public.room_requests (user_id);

-- ---------------------------------------------------------------------------
-- Row level security
-- ---------------------------------------------------------------------------

alter table public.room_notes enable row level security;
alter table public.room_scores enable row level security;
alter table public.room_doc_log enable row level security;
alter table public.room_events enable row level security;
alter table public.room_requests enable row level security;

-- Notes and scores: the owner, and nobody else. Holding a seat is not enough.
create policy notes_all on public.room_notes
  for all to authenticated
  using (private.owns_room(room_id))
  with check (private.owns_room(room_id));

create policy scores_all on public.room_scores
  for all to authenticated
  using (private.owns_room(room_id))
  with check (private.owns_room(room_id));

-- The log and the timeline: anyone in the room may add to their own record,
-- only the owner may read it back.
create policy doc_log_insert on public.room_doc_log
  for insert to authenticated
  with check (private.holds_seat(room_id) and author = (select auth.uid()));

create policy doc_log_select on public.room_doc_log
  for select to authenticated
  using (private.owns_room(room_id));

create policy events_insert on public.room_events
  for insert to authenticated
  with check (private.holds_seat(room_id) and actor = (select auth.uid()));

create policy events_select on public.room_events
  for select to authenticated
  using (private.owns_room(room_id));

-- The queue: you may see and create your own knock, the owner sees them all.
create policy requests_select on public.room_requests
  for select to authenticated
  using (user_id = (select auth.uid()) or private.owns_room(room_id));

create policy requests_update on public.room_requests
  for update to authenticated
  using (private.owns_room(room_id))
  with check (private.owns_room(room_id));

-- ---------------------------------------------------------------------------
-- Joining a room that screens its guests
-- ---------------------------------------------------------------------------

-- The signature gains an outcome column, and create or replace cannot widen a
-- function's return type, so the old one has to go first. Both statements run
-- in the same transaction as the rest of this migration, so there is no window
-- where join_room does not exist.
drop function if exists public.join_room(text, text);

create function public.join_room(
  p_code text,
  p_display_name text default null
)
returns table (
  room_id uuid,
  title text,
  problem_slug text,
  language text,
  role text,
  seat_limit smallint,
  -- 'seated' or 'waiting'. A waiting caller has no seat yet and must poll or
  -- listen for the owner's decision.
  outcome text
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_room public.rooms;
  v_taken int;
  v_role text;
  v_approved boolean;
begin
  if v_uid is null then
    raise exception 'sign in required to join a room' using errcode = '28000';
  end if;

  select * into v_room
  from public.rooms r
  where r.code = upper(trim(p_code))
    and r.closed_at is null
  for update;

  if not found then
    raise exception 'no open room with that code' using errcode = 'P0002';
  end if;

  -- Already seated? Coming back does not take a second seat.
  if exists (
    select 1 from public.room_participants rp
    where rp.room_id = v_room.id and rp.user_id = v_uid
  ) then
    update public.room_participants rp
       set left_at = null,
           display_name = coalesce(nullif(trim(p_display_name), ''), rp.display_name)
     where rp.room_id = v_room.id and rp.user_id = v_uid
    returning rp.role into v_role;

    return query
      select v_room.id, v_room.title, v_room.problem_slug,
             v_room.language, v_role, v_room.seat_limit, 'seated'::text;
    return;
  end if;

  -- The owner is never screened by their own door.
  if v_room.requires_approval and v_uid <> v_room.owner_id then
    select rr.approved into v_approved
    from public.room_requests rr
    where rr.room_id = v_room.id and rr.user_id = v_uid;

    if v_approved is not true then
      insert into public.room_requests (room_id, user_id, display_name)
      values (v_room.id, v_uid, coalesce(nullif(trim(p_display_name), ''), 'Guest'))
      on conflict (room_id, user_id) do update
        set display_name = excluded.display_name,
            requested_at = now(),
            decided_at = null,
            approved = null
        -- A rejection stands until the owner clears it, so a refused guest
        -- cannot re-knock their way in by reloading.
        where public.room_requests.approved is not false;

      return query
        select v_room.id, v_room.title, null::text,
               v_room.language, 'guest'::text, v_room.seat_limit, 'waiting'::text;
      return;
    end if;
  end if;

  select count(*) into v_taken
  from public.room_participants rp
  where rp.room_id = v_room.id and rp.left_at is null;

  if v_taken >= v_room.seat_limit then
    raise exception 'room is full' using errcode = '53300';
  end if;

  v_role := case when v_uid = v_room.owner_id then 'owner' else 'guest' end;
  insert into public.room_participants (room_id, user_id, display_name, role)
  values (v_room.id, v_uid,
          coalesce(nullif(trim(p_display_name), ''), 'Guest'), v_role);

  return query
    select v_room.id, v_room.title, v_room.problem_slug,
           v_room.language, v_role, v_room.seat_limit, 'seated'::text;
end;
$$;

-- The owner's decision. Approving does not seat anybody: the guest's next
-- join_room call finds the approval and takes the seat, which keeps the seat
-- count under one lock in one place.
create or replace function public.decide_request(
  p_room uuid,
  p_user uuid,
  p_approved boolean
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.owns_room(p_room) then
    return false;
  end if;
  update public.room_requests rr
     set approved = p_approved, decided_at = now()
   where rr.room_id = p_room and rr.user_id = p_user;
  return found;
end;
$$;

-- ---------------------------------------------------------------------------
-- Realtime
-- ---------------------------------------------------------------------------

-- The queue is streamed so the owner sees a knock arrive and the guest sees
-- the decision. Realtime honours the policies above, so a guest receives only
-- their own row.
alter publication supabase_realtime add table public.room_requests;

-- Notes, scores, the log and the timeline are deliberately not published. They
-- are read on demand by the owner, and keeping them off the stream means a
-- candidate's client is never even told that a note changed.
