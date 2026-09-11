-- The allowlist did not cover deletes, and then a delete arrived.
--
-- 20260907190000 put a guard trigger on eleven room tables, for insert and for
-- update. That was every way in at the time. 20260907200000 then added
-- forget_room, a security definer function whose only check is that somebody
-- is signed in, and whose whole job is to delete the caller's own
-- room_participants row.
--
-- So somebody taken off the allowlist, or holding a seat row from before it
-- existed, could still erase the record of having been in a room. Nobody can
-- reach a room any more, but scrubbing the evidence of having been in one is
-- exactly the operation that matters after the fact, and the history feature
-- exists to be the interviewer's record rather than the candidate's.
--
-- The other two functions added that day are already covered and stay as they
-- are: delete_room goes through private.owns_room, and purge_empty_rooms only
-- touches rooms where owner_id is the caller, which nobody off the list can
-- own because the insert trigger stops them becoming an owner.

-- ---------------------------------------------------------------------------
-- Make the guard safe to fire on a delete
-- ---------------------------------------------------------------------------

-- This has to land before any delete trigger uses it. A before-delete trigger
-- is required to return OLD; the old body returned NEW, which is null in a
-- delete, and returning null from a before trigger silently cancels the row.
-- Attaching the triggers below without this would not have failed loudly, it
-- would have quietly made every delete a no-op, including the owner's own.
create or replace function private.guard_allowed()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- Migrations, cron and service_role carry no end user JWT. They are already
  -- past every gate the API applies, so the allowlist has nothing to add.
  if (select auth.jwt()) is null
     or coalesce((select auth.jwt() ->> 'role'), '') = 'service_role' then
    return coalesce(new, old);
  end if;

  if not private.is_allowed() then
    raise exception 'this workspace is private: % is not on the allowlist',
      coalesce(nullif((select auth.jwt() ->> 'email'), ''), 'an anonymous session')
      using errcode = '42501';
  end if;

  return coalesce(new, old);
end;
$$;

-- ---------------------------------------------------------------------------
-- Cover the delete
-- ---------------------------------------------------------------------------

-- On the two tables a delete can actually be aimed at. Everything else that is
-- room scoped is reached by cascading from public.rooms, so a delete there is
-- already the owner's delete and is already checked.
--
-- These do fire on that cascade, once per child row. The caller is the owner
-- and the owner is on the list, so they pass; the cost is a function call per
-- row on an operation that runs by hand, which is the right trade for having
-- the next delete-shaped function covered before it is written.
drop trigger if exists room_participants_allowlist_delete on public.room_participants;
create trigger room_participants_allowlist_delete
  before delete on public.room_participants
  for each row execute function private.guard_allowed();

drop trigger if exists rooms_allowlist_delete on public.rooms;
create trigger rooms_allowlist_delete
  before delete on public.rooms
  for each row execute function private.guard_allowed();
