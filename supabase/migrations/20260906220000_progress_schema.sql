-- Progress, submissions and drafts for a signed in solver.
--
-- Everything here is per user and nothing is shared, so every table carries a
-- user_id and every policy is the same shape: you only ever see your own rows.
-- auth.uid() is wrapped in a select so the planner evaluates it once for the
-- statement instead of once per row.

create table public.problem_progress (
  user_id uuid not null references auth.users (id) on delete cascade,
  slug text not null,
  status text not null default 'todo'
    check (status in ('todo', 'attempted', 'solved')),
  levels_cleared integer not null default 0 check (levels_cleared >= 0),
  attempts integer not null default 0 check (attempts >= 0),
  solved_at timestamptz,
  best_time_ms integer check (best_time_ms is null or best_time_ms >= 0),
  design_score integer,
  updated_at timestamptz not null default now(),
  primary key (user_id, slug)
);

comment on table public.problem_progress is
  'One row per solver per problem. The primary key leads with user_id, so the RLS filter is already indexed.';

create table public.submissions (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  slug text not null,
  submitted_at timestamptz not null default now(),
  language text not null,
  status text not null,
  passed integer not null check (passed >= 0),
  total integer not null check (total >= 0),
  time_ms integer not null check (time_ms >= 0),
  levels_cleared integer not null default 0 check (levels_cleared >= 0),
  total_levels integer not null default 1 check (total_levels >= 0),
  code text
);

comment on table public.submissions is
  'Submission history. The client keeps a bounded number per problem; this table keeps them all.';

-- The history panel reads one problem newest first, and the foreign key needs
-- covering anyway.
create index submissions_user_slug_at_idx
  on public.submissions (user_id, slug, submitted_at desc);

create table public.drafts (
  user_id uuid not null references auth.users (id) on delete cascade,
  slug text not null,
  language text not null,
  code text not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, slug, language)
);

comment on table public.drafts is
  'The editor buffer, so an unfinished attempt survives a different machine.';

-- Keep updated_at honest without trusting the client to send it.
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger problem_progress_touch
  before update on public.problem_progress
  for each row execute function public.touch_updated_at();

create trigger drafts_touch
  before update on public.drafts
  for each row execute function public.touch_updated_at();

alter table public.problem_progress enable row level security;
alter table public.submissions enable row level security;
alter table public.drafts enable row level security;

create policy problem_progress_select on public.problem_progress
  for select to authenticated using ((select auth.uid()) = user_id);
create policy problem_progress_insert on public.problem_progress
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy problem_progress_update on public.problem_progress
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy problem_progress_delete on public.problem_progress
  for delete to authenticated using ((select auth.uid()) = user_id);

create policy submissions_select on public.submissions
  for select to authenticated using ((select auth.uid()) = user_id);
create policy submissions_insert on public.submissions
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy submissions_delete on public.submissions
  for delete to authenticated using ((select auth.uid()) = user_id);

create policy drafts_select on public.drafts
  for select to authenticated using ((select auth.uid()) = user_id);
create policy drafts_insert on public.drafts
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy drafts_update on public.drafts
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy drafts_delete on public.drafts
  for delete to authenticated using ((select auth.uid()) = user_id);
