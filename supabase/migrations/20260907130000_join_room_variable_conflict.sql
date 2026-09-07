-- join_room declares OUT parameters named room_id, title, problem_slug and
-- language. Those names are also columns of the tables the body writes to, and
-- PL/pgSQL substitutes its own variables before resolving a column, so
--
--   insert into public.room_requests (room_id, user_id, display_name)
--
-- failed with 42702, column reference "room_id" is ambiguous, the moment the
-- screening branch was added. It only showed up on a room with
-- requires_approval set, because that is the only path that inserts.
--
-- `#variable_conflict use_column` tells PL/pgSQL that a bare name in a
-- statement means the column. Nothing in this body reads the OUT parameters by
-- name -- every exit is a `return query select ...` -- so resolving in favour
-- of columns is correct everywhere and leaves the returned shape unchanged.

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
  seat_limit smallint,
  outcome text
)
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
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
      insert into public.room_requests as rr (room_id, user_id, display_name)
      values (v_room.id, v_uid, coalesce(nullif(trim(p_display_name), ''), 'Guest'))
      on conflict (room_id, user_id) do update
        set display_name = excluded.display_name,
            requested_at = now(),
            decided_at = null,
            approved = null
        -- A rejection stands until the owner clears it, so a refused guest
        -- cannot re-knock their way in by reloading.
        where rr.approved is not false;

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
