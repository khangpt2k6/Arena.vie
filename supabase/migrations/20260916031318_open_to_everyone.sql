-- Open the platform to anyone who signs in.
--
-- 20260907190000 locked the rooms to private.allowed_emails after the document
-- got vandalised. Two separate things landed that day and only one of them was
-- the actual fix:
--
-- 1. The Realtime channel was created without `private: true`, so any holder
--    of the anon key could subscribe to room:<uuid> and broadcast into it
--    without an account at all. That was the hole. It is closed by the channel
--    policies at the bottom of that migration, which route through
--    private.holds_seat, and none of that is touched here.
--
-- 2. The allowlist, a second lock on top: one address, checked on every read
--    and every write. That is what this file removes.
--
-- What is left as the test is the seat. You may read a room you hold a seat
-- in, write to a room you hold a seat in, and administer a room you own. That
-- was always the real boundary; the allowlist sat in front of it and meant
-- only one person could ever reach it.
--
-- The solo side of the app is untouched because it was never gated here.
-- problem_progress, submissions and drafts have carried
-- `(select auth.uid()) = user_id` on all four verbs since 20260906220000, so
-- one more account is one more isolated set of rows.
--
-- Signups also have to be turned on for any of this to matter. That switch
-- lives in config.toml and in the project's Auth settings, not in SQL.

-- ---------------------------------------------------------------------------
-- The membership tests, with the allowlist taken back out
-- ---------------------------------------------------------------------------

-- Replaced before anything is dropped. Every room policy and both Realtime
-- channel policies call these, so they have to keep resolving the whole way
-- through this file. `create or replace` swaps the body and leaves the
-- dependent policies pointing at the same function.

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

create or replace function private.owns_room(p_room uuid)
returns boolean
language sql
security definer
set search_path = ''
stable
as $$
  select exists (
    select 1
    from public.rooms r
    where r.id = p_room
      and r.owner_id = (select auth.uid())
  );
$$;

-- Still ignores left_at by design: the review and history pages read through
-- this, and having left a room is not the same as never having been in it.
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

-- An anonymous session has no auth.uid(), so all three stay false for one
-- whether or not anonymous sign-ins are ever switched on. Nothing here leans
-- on auth.role(), which an anonymous session would pass.

-- ---------------------------------------------------------------------------
-- The guard triggers
-- ---------------------------------------------------------------------------

-- Thirteen of them, named one by one for the same reason they were attached
-- one by one: a loop over pg_trigger would also catch the next guard somebody
-- adds for an unrelated reason.

drop trigger if exists rooms_allowlist on public.rooms;
drop trigger if exists room_participants_allowlist on public.room_participants;
drop trigger if exists room_messages_allowlist on public.room_messages;
drop trigger if exists room_notes_allowlist on public.room_notes;
drop trigger if exists room_scores_allowlist on public.room_scores;
drop trigger if exists room_doc_log_allowlist on public.room_doc_log;
drop trigger if exists room_events_allowlist on public.room_events;
drop trigger if exists room_requests_allowlist on public.room_requests;
drop trigger if exists room_problems_allowlist on public.room_problems;
drop trigger if exists room_cases_allowlist on public.room_cases;
drop trigger if exists room_submissions_allowlist on public.room_submissions;

-- The two delete guards from 20260911000000.
drop trigger if exists room_participants_allowlist_delete on public.room_participants;
drop trigger if exists rooms_allowlist_delete on public.rooms;

-- ---------------------------------------------------------------------------
-- The allowlist itself
-- ---------------------------------------------------------------------------

-- Triggers first, then the function they ran, then the function it asked, then
-- the table that answered. Plain drops rather than cascade, so if anything
-- still depends on one of these the migration says so instead of quietly
-- taking that dependent with it.

drop function if exists private.guard_allowed();
drop function if exists private.is_allowed();
drop table if exists private.allowed_emails;

-- private.topic_room stays. It is the channel name parser, not a gate: it
-- turns room:<uuid> into a uuid and anything else into null, and
-- holds_seat(null) is false, so a topic this app did not name is still denied.
