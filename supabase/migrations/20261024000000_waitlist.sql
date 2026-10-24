-- The Pro waitlist on the landing page.
--
-- A visitor leaves an address and nothing else, usually without an account,
-- so the anon role has to be able to write here. It is the only thing either
-- client role can do: there is no select, update or delete policy, and the
-- table grants are cut down to inserting the two columns a visitor supplies.
-- Reading the list is a dashboard or service role job.
--
-- One row per address, compared without case. The form lowercases and trims
-- before it sends, but the unique index is on lower(email) so a second client
-- that forgets cannot slip a duplicate past it. A repeat signup fails with
-- unique_violation (23505), which the form treats as "already on the list".
--
-- Nothing here limits how fast one visitor can insert. That belongs in front
-- of the database (a captcha or an edge function) if the list ever gets spam.

create table public.waitlist (
  id bigint generated always as identity primary key,
  email text not null
    check (char_length(email) <= 254)
    check (email = btrim(email))
    check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  -- Where the signup came from, so a later form (a pricing page, a post) can
  -- be told apart. Short and slug shaped, never free text.
  source text not null default 'landing'
    check (source ~ '^[a-z0-9_-]{1,32}$'),
  created_at timestamptz not null default now()
);

comment on table public.waitlist is
  'Pro waitlist signups. Clients may insert only; reading is for the service role.';

create unique index waitlist_email_lower_key on public.waitlist (lower(email));

alter table public.waitlist enable row level security;

-- Supabase's default privileges hand anon and authenticated every verb on a
-- new public table. RLS already blocks the ones without a policy; revoking
-- them as well means a policy added by mistake later still cannot open reads.
revoke all on public.waitlist from anon, authenticated;
grant insert (email, source) on public.waitlist to anon, authenticated;

-- The table's checks hold for every writer. The policy repeats the length and
-- shape test so it states its own condition rather than `true`, which is what
-- the database linter flags on an open insert policy.
create policy waitlist_insert on public.waitlist
  for insert to anon, authenticated
  with check (
    char_length(email) <= 254
    and email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'
  );
