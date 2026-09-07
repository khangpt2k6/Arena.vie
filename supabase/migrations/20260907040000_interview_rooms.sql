-- Interview rooms: a short code lets up to four people into one shared
-- editing session.
--
-- The security shape is the whole point of this file. A guest arrives holding
-- nothing but a six character code, so there has to be a way to turn that code
-- into a room. Giving rooms a public select policy would do it, and would also
-- let anyone read every room that exists. Instead the code is only ever
-- resolved inside join_room, a security definer function that checks the seat
-- count and inserts the caller in one locked transaction. The table itself is
-- readable only by people already in the room.

create table public.rooms (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  owner_id uuid not null references auth.users (id) on delete cascade,
  title text not null default 'Interview',
  -- Null means a blank editor. Set it to load one of the app's problems.
  problem_slug text,
  language text not null default 'python',
  seat_limit smallint not null default 4 check (seat_limit between 1 and 4),
  -- The collaborative document, as a Yjs update. Kept so a room survives
  -- everybody disconnecting at once; the live editing itself goes over
  -- Realtime broadcast and never touches this row.
  doc_state bytea,
  doc_saved_at timestamptz,
  created_at timestamptz not null default now(),
  closed_at timestamptz
);

comment on table public.rooms is
  'One interview session. The code is resolved only through join_room, never by selecting this table.';

create table public.room_participants (
  room_id uuid not null references public.rooms (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  display_name text not null,
  role text not null check (role in ('owner', 'guest')),
  joined_at timestamptz not null default now(),
  -- Set when someone leaves, so the seat is released without losing the
  -- record that they were here.
  left_at timestamptz,
  primary key (room_id, user_id)
);

comment on table public.room_participants is
  'Who holds a seat. A row with left_at null occupies one of the seat_limit seats.';

create index room_participants_user_idx on public.room_participants (user_id);
create index room_participants_open_idx
  on public.room_participants (room_id) where left_at is null;

create table public.room_messages (
  id bigint generated always as identity primary key,
  room_id uuid not null references public.rooms (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  body text not null check (length(body) between 1 and 4000),
  sent_at timestamptz not null default now()
);

create index room_messages_room_sent_idx on public.room_messages (room_id, sent_at);
create index room_messages_user_idx on public.room_messages (user_id);

-- ---------------------------------------------------------------------------
-- Membership test, used by every policy below.
-- ---------------------------------------------------------------------------

-- Lives in its own schema so it is not reachable over the API, and is security
-- definer so the policies that call it do not recurse into the very tables
-- they are protecting.
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create or replace function private.holds_seat(p_room uuid)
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
      and rp.left_at is null
  );
$$;

revoke all on function private.holds_seat(uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Creating a room
-- ---------------------------------------------------------------------------

create or replace function public.create_room(
  p_title text default 'Interview',
  p_problem_slug text default null,
  p_display_name text default null
)
returns table (room_id uuid, code text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_code text;
  v_id uuid;
  v_attempt int := 0;
begin
  if v_uid is null then
    raise exception 'sign in required to open a room' using errcode = '28000';
  end if;

  -- Unambiguous alphabet: no O, 0, I or 1, because these get read aloud.
  loop
    v_attempt := v_attempt + 1;
    v_code := (
      select string_agg(
        substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789',
               1 + floor(random() * 32)::int, 1), '')
      from generate_series(1, 6)
    );
    begin
      insert into public.rooms (code, owner_id, title, problem_slug)
      values (v_code, v_uid, coalesce(nullif(trim(p_title), ''), 'Interview'),
              nullif(trim(p_problem_slug), ''))
      returning id into v_id;
      exit;
    exception when unique_violation then
      if v_attempt >= 10 then
        raise exception 'could not allocate a room code';
      end if;
    end;
  end loop;

  insert into public.room_participants (room_id, user_id, display_name, role)
  values (v_id, v_uid,
          coalesce(nullif(trim(p_display_name), ''), 'Interviewer'), 'owner');

  return query select v_id, v_code;
end;
$$;

-- ---------------------------------------------------------------------------
-- Joining by code
-- ---------------------------------------------------------------------------

create or replace function public.join_room(
  p_code text,
  p_display_name text default null
)
returns table (
  room_id uuid,
  title text,
  problem_slug text,
  language text,
  role text,
  seat_limit smallint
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
begin
  if v_uid is null then
    raise exception 'sign in required to join a room' using errcode = '28000';
  end if;

  -- for update holds the row for the rest of the transaction, so two people
  -- racing for the last seat cannot both read a count below the limit.
  select * into v_room
  from public.rooms r
  where r.code = upper(trim(p_code))
    and r.closed_at is null
  for update;

  if not found then
    raise exception 'no open room with that code' using errcode = 'P0002';
  end if;

  if exists (
    select 1 from public.room_participants rp
    where rp.room_id = v_room.id and rp.user_id = v_uid
  ) then
    -- Coming back does not take a second seat.
    update public.room_participants rp
       set left_at = null,
           display_name = coalesce(nullif(trim(p_display_name), ''), rp.display_name)
     where rp.room_id = v_room.id and rp.user_id = v_uid
    returning rp.role into v_role;
  else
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
  end if;

  return query
    select v_room.id, v_room.title, v_room.problem_slug,
           v_room.language, v_role, v_room.seat_limit;
end;
$$;

-- ---------------------------------------------------------------------------
-- Leaving, and closing
-- ---------------------------------------------------------------------------

create or replace function public.leave_room(p_room uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
begin
  if v_uid is null then
    return false;
  end if;
  update public.room_participants rp
     set left_at = now()
   where rp.room_id = p_room and rp.user_id = v_uid and rp.left_at is null;
  return found;
end;
$$;

create or replace function public.close_room(p_room uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
begin
  update public.rooms r
     set closed_at = now()
   where r.id = p_room and r.owner_id = v_uid and r.closed_at is null;
  if not found then
    return false;
  end if;
  update public.room_participants rp
     set left_at = now()
   where rp.room_id = p_room and rp.left_at is null;
  return true;
end;
$$;

-- ---------------------------------------------------------------------------
-- Row level security
-- ---------------------------------------------------------------------------

alter table public.rooms enable row level security;
alter table public.room_participants enable row level security;
alter table public.room_messages enable row level security;

-- No insert policy on rooms: create_room is the only way in, which is what
-- keeps codes generated by the server rather than chosen by a caller.
create policy rooms_select on public.rooms
  for select to authenticated
  using (owner_id = (select auth.uid()) or private.holds_seat(id));

-- The owner may retitle the room, swap the problem, and save the document.
create policy rooms_update on public.rooms
  for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

create policy participants_select on public.room_participants
  for select to authenticated
  using (user_id = (select auth.uid()) or private.holds_seat(room_id));

-- Seats are taken and released through the functions above, never directly.
create policy participants_update_self on public.room_participants
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy messages_select on public.room_messages
  for select to authenticated
  using (private.holds_seat(room_id));

create policy messages_insert on public.room_messages
  for insert to authenticated
  with check (user_id = (select auth.uid()) and private.holds_seat(room_id));

-- ---------------------------------------------------------------------------
-- Realtime
-- ---------------------------------------------------------------------------

-- The roster and the chat are worth streaming from Postgres. The document is
-- not: it goes over broadcast, thousands of updates a minute, and writing each
-- one to a table would be pointless traffic.
alter publication supabase_realtime add table public.room_participants;
alter publication supabase_realtime add table public.room_messages;
alter publication supabase_realtime add table public.rooms;
