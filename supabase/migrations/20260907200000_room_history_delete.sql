-- Throwing a session away.
--
-- History accumulates faster than anybody expects, because every abandoned
-- room is a row: opening one to check a layout leaves the same trace as a real
-- interview. Without a way to delete, the useful sessions end up buried under
-- the throwaways and the page stops being worth opening.
--
-- Three operations, because "delete" means two different things depending on
-- which side of the room you were on, and because clearing the noise one row
-- at a time is not clearing it.
--
-- Deleting is a real delete, not a flag. Every room scoped table references
-- public.rooms (id) on delete cascade, so removing the room row takes the
-- participants, the chat, the replay log, the timeline, the submissions, the
-- notes, the scorecard, the waiting room and any authored problem with it.
-- That is the point: a record kept after somebody asked for it to go is worse
-- than no record. It is also why only the owner may do it, and why a guest
-- gets a different operation instead of a refusal.

-- ---------------------------------------------------------------------------
-- The owner deletes the room
-- ---------------------------------------------------------------------------

create or replace function public.delete_room(p_room uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.owns_room(p_room) then
    raise exception 'only the person who opened a room may delete it'
      using errcode = '42501';
  end if;
  delete from public.rooms r where r.id = p_room;
  return found;
end;
$$;

comment on function public.delete_room(uuid) is
  'Owner only. Cascades through every room scoped table, so the session is gone rather than hidden.';

grant execute on function public.delete_room(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- A guest drops it from their own history
-- ---------------------------------------------------------------------------

-- A candidate cannot delete somebody else's record of an interview, and should
-- not be able to: the interviewer's notes on it are theirs. What a candidate
-- can do is stop carrying it around, which is the participant row. Removing it
-- makes was_in_room false, so the session disappears from their list and their
-- access to the document and the chat goes with it.
create or replace function public.forget_room(p_room uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_closed timestamptz;
  v_left timestamptz;
begin
  if v_uid is null then
    raise exception 'sign in required' using errcode = '28000';
  end if;

  select r.closed_at into v_closed from public.rooms r where r.id = p_room;
  select rp.left_at into v_left
    from public.room_participants rp
   where rp.room_id = p_room and rp.user_id = v_uid;

  if not found then
    return false;
  end if;

  -- Forgetting a room you are sitting in would drop you out of it mid
  -- sentence, which is a leave and not a delete. Leave first.
  if v_left is null and v_closed is null then
    raise exception 'leave the room before removing it from your history'
      using errcode = '55006';
  end if;

  delete from public.room_participants rp
   where rp.room_id = p_room and rp.user_id = v_uid;
  return true;
end;
$$;

comment on function public.forget_room(uuid) is
  'Non owner. Removes the caller''s own seat record, which is what takes the session off their history list.';

grant execute on function public.forget_room(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Clearing the rooms that never became anything
-- ---------------------------------------------------------------------------

-- The specific noise this exists for: a room opened, looked at, and closed
-- without a word typed in it. "Empty" is defined by content rather than by
-- age, so a short interview that produced a submission survives and a room
-- somebody sat in for an hour without writing anything does not.
--
-- Two guards. A room with a live seat other than the caller's is in use, and a
-- room opened in the last ten minutes may be one somebody is still setting up,
-- so neither is touched however empty it looks.
create or replace function public.purge_empty_rooms()
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_count int;
begin
  if v_uid is null then
    raise exception 'sign in required' using errcode = '28000';
  end if;

  with doomed as (
    select r.id
    from public.rooms r
    where r.owner_id = v_uid
      and r.created_at < now() - interval '10 minutes'
      and not exists (
        select 1 from public.room_messages m where m.room_id = r.id
      )
      and not exists (
        select 1 from public.room_submissions s where s.room_id = r.id
      )
      and not exists (
        select 1 from public.room_doc_log d where d.room_id = r.id
      )
      and not exists (
        select 1 from public.room_participants rp
        where rp.room_id = r.id and rp.left_at is null and rp.user_id <> v_uid
      )
  )
  delete from public.rooms r
   where r.id in (select id from doomed);

  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

comment on function public.purge_empty_rooms() is
  'Deletes the caller''s own rooms that hold no chat, no submissions and no replay log. Leaves anything opened in the last ten minutes or still occupied by somebody else.';

grant execute on function public.purge_empty_rooms() to authenticated;
