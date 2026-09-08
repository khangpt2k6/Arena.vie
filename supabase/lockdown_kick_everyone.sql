-- Run this by hand, once, right after the allowlist migration lands.
--
-- The migration decides who may get in from now on. It does not throw out
-- whoever is already inside: a socket that subscribed before the policies
-- existed stays subscribed, and a seat taken yesterday is still a row.
--
-- This is destructive on purpose. Every open room is closed and every seat is
-- released, yours included. Documents are not touched: rooms.doc_state keeps
-- whatever was last saved, so a room you own can be reopened by creating a new
-- one and pasting the code back in, but the live sessions all end here.
--
-- Not a migration, because it should not run again on the next deploy.

begin;

-- Who is currently in something, for the record before it is cleared.
select r.code,
       r.title,
       u.email,
       rp.role,
       rp.joined_at
from public.room_participants rp
join public.rooms r on r.id = rp.room_id
join auth.users u on u.id = rp.user_id
where rp.left_at is null
order by r.code, rp.joined_at;

update public.room_participants
   set left_at = now()
 where left_at is null;

update public.rooms
   set closed_at = now()
 where closed_at is null;

commit;

-- Sockets hold their authorisation until they reconnect, so end the sessions
-- too. This signs the attacker out everywhere rather than waiting for a token
-- to expire. It signs you out as well; sign back in afterwards.
--
--   delete from auth.sessions;
--
-- And if you know which account it was, take the account with it:
--
--   delete from auth.users where email = 'them@example.com';
