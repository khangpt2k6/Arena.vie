-- Lock the interview rooms to an explicit list of people.
--
-- Two holes are closed here, and they are not the same hole.
--
-- 1. Anyone who could sign in could join. Every RPC in this feature checks
--    auth.uid() is not null and stops there, so a magic link sent to any
--    address in the world was a seat.
--
-- 2. The shared document never checked anything at all. It rides a Realtime
--    channel named room:<uuid>, and that channel was created without
--    `private: true`, which in Realtime means public: any holder of the anon
--    key could subscribe to it and broadcast into it, signed in or not. The
--    anon key ships inside the client bundle, so that is everybody. Seats,
--    room codes and the policies below were all irrelevant to it. This is the
--    one that matters: the document is what got vandalised, and reaching it
--    never required an account.
--
-- The allowlist is a table rather than a constant so the next person is added
-- with an insert instead of a deploy.

-- ---------------------------------------------------------------------------
-- Who is allowed
-- ---------------------------------------------------------------------------

create table if not exists private.allowed_emails (
  email text primary key,
  note text,
  added_at timestamptz not null default now()
);

comment on table private.allowed_emails is
  'Addresses permitted to use the interview rooms. Lower case, compared exactly.';

revoke all on table private.allowed_emails from public, anon, authenticated;

insert into private.allowed_emails (email, note)
values ('2006tuankhang@gmail.com', 'owner')
on conflict (email) do nothing;

-- ---------------------------------------------------------------------------
-- The test
-- ---------------------------------------------------------------------------

-- The email claim is the one the provider verified, so it is the thing worth
-- keying on. An anonymous or email-less session yields '', which is on no
-- list, so the default answer is no.
create or replace function private.is_allowed()
returns boolean
language sql
security definer
set search_path = ''
stable
as $$
  select exists (
    select 1
    from private.allowed_emails a
    where a.email = lower(coalesce((select auth.jwt() ->> 'email'), ''))
  );
$$;

revoke all on function private.is_allowed() from public, anon, authenticated;
grant execute on function private.is_allowed() to authenticated;

-- ---------------------------------------------------------------------------
-- Existing membership tests now carry the allowlist
-- ---------------------------------------------------------------------------

-- Folding the check in here rather than editing twenty policies means it also
-- applies retroactively: anyone already holding a seat stops holding one the
-- moment this lands, without a single row being deleted.
create or replace function private.holds_seat(p_room uuid)
returns boolean
language sql
security definer
set search_path = ''
stable
as $$
  select private.is_allowed() and exists (
    select 1
    from public.room_participants rp
    where rp.room_id = p_room
      and rp.user_id = (select auth.uid())
      and rp.left_at is null
  );
$$;

create or replace function private.owns_room(p_room uuid)
returns boolean
language sql
security definer
set search_path = ''
stable
as $$
  select private.is_allowed() and exists (
    select 1
    from public.rooms r
    where r.id = p_room
      and r.owner_id = (select auth.uid())
  );
$$;

-- The historical test, which the review and history pages read through. It
-- ignores left_at by design, so without this it stays true for anyone who was
-- ever in a room and would keep handing them the chat, the keystroke log and
-- the events after the lock. Being thrown out has to mean the history goes too.
create or replace function private.was_in_room(p_room uuid)
returns boolean
language sql
security definer
set search_path = ''
stable
as $$
  select private.is_allowed() and exists (
    select 1
    from public.room_participants rp
    where rp.room_id = p_room
      and rp.user_id = (select auth.uid())
  );
$$;

-- ---------------------------------------------------------------------------
-- The write side
-- ---------------------------------------------------------------------------

-- Policies do not run inside a security definer function, and every way into
-- this feature is a security definer function. A trigger does run, whatever
-- called the insert, which is why the guard sits here instead of being pasted
-- into create_room, join_room and whatever the next migration adds.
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
    return new;
  end if;

  if not private.is_allowed() then
    raise exception 'this workspace is private: % is not on the allowlist',
      coalesce(nullif((select auth.jwt() ->> 'email'), ''), 'an anonymous session')
      using errcode = '42501';
  end if;

  return new;
end;
$$;

revoke all on function private.guard_allowed() from public, anon, authenticated;

drop trigger if exists rooms_allowlist on public.rooms;
create trigger rooms_allowlist
  before insert or update on public.rooms
  for each row execute function private.guard_allowed();

drop trigger if exists room_participants_allowlist on public.room_participants;
create trigger room_participants_allowlist
  before insert or update on public.room_participants
  for each row execute function private.guard_allowed();

drop trigger if exists room_messages_allowlist on public.room_messages;
create trigger room_messages_allowlist
  before insert on public.room_messages
  for each row execute function private.guard_allowed();

-- Every other table someone off the list could write to. Listed one by one
-- rather than swept up in a loop, so adding a table is a deliberate decision
-- about whether it needs this and not something that happens silently.
drop trigger if exists room_notes_allowlist on public.room_notes;
create trigger room_notes_allowlist
  before insert or update on public.room_notes
  for each row execute function private.guard_allowed();

drop trigger if exists room_scores_allowlist on public.room_scores;
create trigger room_scores_allowlist
  before insert or update on public.room_scores
  for each row execute function private.guard_allowed();

drop trigger if exists room_doc_log_allowlist on public.room_doc_log;
create trigger room_doc_log_allowlist
  before insert on public.room_doc_log
  for each row execute function private.guard_allowed();

drop trigger if exists room_events_allowlist on public.room_events;
create trigger room_events_allowlist
  before insert on public.room_events
  for each row execute function private.guard_allowed();

drop trigger if exists room_requests_allowlist on public.room_requests;
create trigger room_requests_allowlist
  before insert or update on public.room_requests
  for each row execute function private.guard_allowed();

drop trigger if exists room_problems_allowlist on public.room_problems;
create trigger room_problems_allowlist
  before insert or update on public.room_problems
  for each row execute function private.guard_allowed();

drop trigger if exists room_cases_allowlist on public.room_cases;
create trigger room_cases_allowlist
  before insert or update on public.room_cases
  for each row execute function private.guard_allowed();

drop trigger if exists room_submissions_allowlist on public.room_submissions;
create trigger room_submissions_allowlist
  before insert or update on public.room_submissions
  for each row execute function private.guard_allowed();

-- ---------------------------------------------------------------------------
-- The document channel
-- ---------------------------------------------------------------------------

-- Realtime hands the channel name to a policy as realtime.topic(). Ours are
-- room:<uuid>; anything else resolves to null, and holds_seat(null) is false,
-- so a topic this app did not name is denied rather than defaulted open.
create or replace function private.topic_room(p_topic text)
returns uuid
language sql
immutable
set search_path = ''
as $$
  select case
    when p_topic like 'room:%'
     and substring(p_topic from 6) ~
         '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$'
    then substring(p_topic from 6)::uuid
  end;
$$;

revoke all on function private.topic_room(text) from public, anon, authenticated;
grant execute on function private.topic_room(text) to authenticated;

-- These only take effect for channels the client opens with `private: true`.
-- A public channel is not policed by anything, which is the whole bug, so the
-- client change that sets that flag is not cosmetic and not optional.
--
-- realtime.messages already has RLS on, and it belongs to
-- supabase_realtime_admin rather than to the role running this file, so do not
-- try to alter the table: that raises insufficient_privilege and takes the
-- policies below down with it. Creating a policy on it is allowed. Verified
-- against the live project, in that order, after the alter had already eaten
-- one attempt silently.
--
-- With RLS on and no policy, a private channel denies everyone, owner
-- included. These two are what let the right people back in.
drop policy if exists room_channel_read on realtime.messages;
create policy room_channel_read on realtime.messages
  for select to authenticated
  using (private.holds_seat(private.topic_room(realtime.topic())));

drop policy if exists room_channel_write on realtime.messages;
create policy room_channel_write on realtime.messages
  for insert to authenticated
  with check (private.holds_seat(private.topic_room(realtime.topic())));
