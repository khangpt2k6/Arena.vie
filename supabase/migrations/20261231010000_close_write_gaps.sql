-- Closes the writes the API allowed and the app never makes. Every grant below
-- is the exact list of columns the client sends (src/lib/room, src/lib/sync.ts),
-- so a new column written from the client needs a grant here too.
--
-- Safe to run twice.

-- ---------------------------------------------------------------------------
-- Rooms
-- ---------------------------------------------------------------------------

-- Seats are taken and released through join_room, leave_room and close_room.
-- The update policy let anybody move their own seat into another room, take
-- back a seat after the room closed, or make themselves the owner.
drop policy if exists participants_update_self on public.room_participants;
revoke update on public.room_participants from anon, authenticated;

-- A room's code, owner and closing time are set by functions only.
revoke update on public.rooms from anon, authenticated;
grant update (problem_slug, uses_custom_problem, doc_state, doc_saved_at) on public.rooms to authenticated;

-- The clock on everything a session records is the server's, so nobody can
-- back date a proctor event, a message, a replay slice or a run.
revoke insert on public.room_events, public.room_messages, public.room_doc_log, public.room_submissions from anon, authenticated;
grant insert (room_id, actor, kind, detail) on public.room_events to authenticated;
grant insert (room_id, user_id, body) on public.room_messages to authenticated;
grant insert (room_id, update_bytes, author) on public.room_doc_log to authenticated;
grant insert (room_id, author, by_name, kind, problem_title, passed, total, unrunnable, time_ms, source)
  on public.room_submissions to authenticated;

create or replace function private.room_needs_account()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) then
    raise exception 'an account is needed to open a room' using errcode = '28000';
  end if;
  return new;
end;
$$;

drop trigger if exists rooms_need_account on public.rooms;
create trigger rooms_need_account
  before insert on public.rooms
  for each row execute function private.room_needs_account();

-- ---------------------------------------------------------------------------
-- Progress, drafts and submissions need an account
-- ---------------------------------------------------------------------------

-- An anonymous session exists for one seat in one room. It has no progress to
-- keep, and the client never sends any for it.
create or replace function private.has_account()
returns boolean
language sql
stable
set search_path = ''
as $$
  select (select auth.uid()) is not null
     and coalesce(((select auth.jwt()) ->> 'is_anonymous')::boolean, false) is not true;
$$;

revoke all on function private.has_account() from public, anon;
grant execute on function private.has_account() to authenticated;

drop policy if exists progress_needs_account on public.problem_progress;
create policy progress_needs_account on public.problem_progress
  as restrictive for all to authenticated
  using ((select private.has_account())) with check ((select private.has_account()));

drop policy if exists drafts_need_account on public.drafts;
create policy drafts_need_account on public.drafts
  as restrictive for all to authenticated
  using ((select private.has_account())) with check ((select private.has_account()));

drop policy if exists submissions_need_account on public.submissions;
create policy submissions_need_account on public.submissions
  as restrictive for all to authenticated
  using ((select private.has_account())) with check ((select private.has_account()));

-- ---------------------------------------------------------------------------
-- One row per submission
-- ---------------------------------------------------------------------------

-- Past 1,000 rows the old client could not see everything it had already sent,
-- so it sent the rest again on every push. Keep the first copy of each, which
-- is the one that still has its code, and hold the table to that. One block,
-- so nothing can be written between the delete and the index.
do $$
begin
  lock table public.submissions in share row exclusive mode;
  delete from public.submissions s
   where exists (
     select 1 from public.submissions k
      where k.user_id = s.user_id
        and k.slug = s.slug
        and k.submitted_at = s.submitted_at
        and k.id < s.id
   );
  create unique index if not exists submissions_once_idx
    on public.submissions (user_id, slug, submitted_at desc);
end;
$$;
-- Same columns, so the unique one serves its reads.
drop index if exists public.submissions_user_slug_at_idx;

-- A tab opened before the client was fixed still sends rows twice. They are
-- skipped, not refused, or the new submissions in the same insert would fail.
create or replace function private.skip_known_submission()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if exists (
    select 1 from public.submissions s
     where s.user_id = new.user_id and s.slug = new.slug and s.submitted_at = new.submitted_at
  ) then
    return null;
  end if;
  return new;
end;
$$;

drop trigger if exists submissions_skip_known on public.submissions;
create trigger submissions_skip_known
  before insert on public.submissions
  for each row execute function private.skip_known_submission();

-- ---------------------------------------------------------------------------
-- Sizes
-- ---------------------------------------------------------------------------

-- Not valid, so rows already there are not checked now. They are when they
-- are next updated, which is why sync.ts leaves out a draft over the limit
-- instead of failing the whole push on it.
alter table public.drafts
  drop constraint if exists drafts_code_size,
  drop constraint if exists drafts_slug_size,
  add constraint drafts_code_size check (octet_length(code) <= 400000) not valid,
  add constraint drafts_slug_size check (length(slug) <= 120) not valid;

alter table public.submissions
  drop constraint if exists submissions_code_size,
  drop constraint if exists submissions_text_size,
  add constraint submissions_code_size check (octet_length(code) <= 100000) not valid,
  add constraint submissions_text_size
    check (length(slug) <= 120 and length(language) <= 40 and length(status) <= 40) not valid;

alter table public.problem_progress
  drop constraint if exists progress_slug_size,
  add constraint progress_slug_size check (length(slug) <= 120) not valid;

-- One replay slice is three seconds of updates. Dragging 300 shapes across
-- the board for that long already makes 4.6 MB.
alter table public.room_doc_log
  drop constraint if exists doc_log_size,
  add constraint doc_log_size check (octet_length(update_bytes) <= 20000000) not valid;

alter table public.room_events
  drop constraint if exists events_detail_size,
  add constraint events_detail_size
    check (octet_length(detail::text) <= 4000 and length(kind) <= 60) not valid;

alter table public.room_submissions
  drop constraint if exists room_submissions_size,
  add constraint room_submissions_size
    check (octet_length(source) <= 240000 and length(by_name) <= 1000 and length(problem_title) <= 1000) not valid;

-- Cut, not refused: nobody should lose a seat over a long name.
create or replace function private.short_name()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.display_name := left(new.display_name, 100);
  return new;
end;
$$;

drop trigger if exists participants_short_name on public.room_participants;
create trigger participants_short_name
  before insert or update of display_name on public.room_participants
  for each row execute function private.short_name();

-- What one person may keep in a table. Called with the column that says whose
-- row it is and the most rows, then the column that can be big and the most
-- bytes of it. Checked once per statement and after it, so saving a draft that
-- already exists still works for an account sitting at the limit.
create or replace function private.cap_account()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_rows bigint;
  v_bytes bigint;
begin
  -- One at a time per account, or requests side by side would not count each other.
  perform pg_advisory_xact_lock(hashtext(tg_table_name), hashtext(v_user::text));
  execute format(
    'select count(*), %s from public.%I where %I = $1',
    case when tg_nargs > 2 then format('coalesce(sum(octet_length(%I)), 0)', tg_argv[2]) else '0' end,
    tg_table_name,
    tg_argv[0]
  ) into v_rows, v_bytes using v_user;
  if v_rows > tg_argv[1]::bigint or (tg_nargs > 2 and v_bytes > tg_argv[3]::bigint) then
    raise exception 'one account cannot keep more in %', tg_table_name using errcode = '54000';
  end if;
  return null;
end;
$$;

revoke all on function private.cap_account() from public, anon, authenticated;

drop trigger if exists progress_cap on public.problem_progress;
create trigger progress_cap
  after insert on public.problem_progress
  for each statement execute function private.cap_account('user_id', '2000');

drop trigger if exists drafts_cap on public.drafts;
create trigger drafts_cap
  after insert or update on public.drafts
  for each statement execute function private.cap_account('user_id', '2000', 'code', '10000000');

drop trigger if exists submissions_cap on public.submissions;
create trigger submissions_cap
  after insert on public.submissions
  for each statement execute function private.cap_account('user_id', '20000', 'code', '50000000');

-- What a seat may write. An anonymous session can hold one, so without these
-- a single guest could fill the database.
drop trigger if exists doc_log_cap on public.room_doc_log;
create trigger doc_log_cap
  after insert on public.room_doc_log
  for each statement execute function private.cap_account('author', '50000', 'update_bytes', '100000000');

drop trigger if exists room_submissions_cap on public.room_submissions;
create trigger room_submissions_cap
  after insert on public.room_submissions
  for each statement execute function private.cap_account('author', '5000', 'source', '50000000');

drop trigger if exists messages_cap on public.room_messages;
create trigger messages_cap
  after insert on public.room_messages
  for each statement execute function private.cap_account('user_id', '20000', 'body', '20000000');

drop trigger if exists events_cap on public.room_events;
create trigger events_cap
  after insert on public.room_events
  for each statement execute function private.cap_account('actor', '20000');
