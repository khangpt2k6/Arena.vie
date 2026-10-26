-- VIP access.
--
-- Free covers the interview rooms, every algorithms problem and ten classic
-- OOP problems. Everything else (the other tracks, company tags, the
-- companies page) needs VIP, which comes one of two ways:
--
-- 1. A one time $14.99 Stripe Checkout payment. The `vip-checkout` function
--    opens the session, and either the `stripe-webhook` function or the
--    return trip through `vip-checkout` writes the row, whichever lands
--    first. Both write the same row, keyed on the address.
-- 2. A grant from an admin, by address, through admin_grant_vip. Keyed on the
--    address rather than an account so a grant can go out before the person
--    has ever signed in.
--
-- An admin is VIP without a row. Nothing here is writable by a client: the
-- table has no policies, and every way in is a security definer function or
-- the service role.

-- ---------------------------------------------------------------------------
-- Admins
-- ---------------------------------------------------------------------------

create table if not exists private.admin_emails (
  email text primary key check (email = lower(email)),
  name text,
  added_at timestamptz not null default now()
);

comment on table private.admin_emails is
  'Accounts that can grant and revoke VIP, and are VIP themselves. Lower case, compared exactly.';

revoke all on table private.admin_emails from public, anon, authenticated;

insert into private.admin_emails (email, name)
values ('2006tuankhang@gmail.com', 'Kevin Phan')
on conflict (email) do nothing;

-- The caller's address, read from auth.users rather than the token so an
-- address changed since the token was minted is not still honoured. An
-- anonymous room seat has none, so it yields '' and matches nothing.
--
-- The project auto-confirms email signups, so an address is only as good as
-- the fact that addresses are unique: an admin's account already exists and
-- cannot be signed up again, but a grant to an address with no account yet
-- goes to whoever signs up with it first.
create or replace function private.my_email()
returns text
language sql
security definer
set search_path = ''
stable
as $$
  select lower(coalesce(
    (select u.email from auth.users u where u.id = (select auth.uid()) and not u.is_anonymous),
    ''
  ));
$$;

revoke all on function private.my_email() from public, anon, authenticated;

create or replace function private.is_admin()
returns boolean
language sql
security definer
set search_path = ''
stable
as $$
  select exists (
    select 1 from private.admin_emails a where a.email = private.my_email()
  );
$$;

revoke all on function private.is_admin() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Members
-- ---------------------------------------------------------------------------

create table if not exists public.vip_members (
  email text primary key check (email = lower(email) and email like '%_@_%'),
  -- Filled when the account exists at grant time, or from the Checkout
  -- session. The address is what is matched on; this only follows it.
  user_id uuid references auth.users (id) on delete set null,
  source text not null check (source in ('stripe', 'admin')),
  stripe_session_id text unique,
  amount_cents integer,
  currency text,
  note text,
  granted_by text,
  granted_at timestamptz not null default now()
);

comment on table public.vip_members is
  'Who has VIP. Written by the Stripe functions (service role) and the admin RPCs only.';

alter table public.vip_members enable row level security;

-- No policies on purpose. Clients read their own status through my_plan.
revoke all on table public.vip_members from public, anon, authenticated;
grant all on table public.vip_members to service_role;

create index if not exists vip_members_user_id_idx on public.vip_members (user_id);

-- ---------------------------------------------------------------------------
-- What the client asks
-- ---------------------------------------------------------------------------

create or replace function public.my_plan()
returns jsonb
language plpgsql
security definer
set search_path = ''
stable
as $$
declare
  v_email text := private.my_email();
  v_admin boolean := private.is_admin();
  v_member public.vip_members%rowtype;
begin
  if v_email <> '' then
    select * into v_member
    from public.vip_members m
    where m.email = v_email or m.user_id = (select auth.uid())
    order by m.granted_at
    limit 1;
  end if;

  return jsonb_build_object(
    'admin', v_admin,
    'vip', v_admin or v_member.email is not null,
    'source', case when v_member.email is not null then v_member.source when v_admin then 'admin' end,
    'since', v_member.granted_at
  );
end;
$$;

revoke all on function public.my_plan() from public, anon, authenticated;
grant execute on function public.my_plan() to authenticated;

-- ---------------------------------------------------------------------------
-- Admin
-- ---------------------------------------------------------------------------

create or replace function public.admin_grant_vip(p_email text, p_note text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_email text := lower(trim(coalesce(p_email, '')));
begin
  if not private.is_admin() then
    raise exception 'only an admin can grant VIP' using errcode = '42501';
  end if;
  if v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'not an email address: %', p_email using errcode = '22023';
  end if;

  insert into public.vip_members (email, user_id, source, note, granted_by)
  values (
    v_email,
    (select u.id from auth.users u where lower(u.email) = v_email limit 1),
    'admin',
    nullif(trim(p_note), ''),
    private.my_email()
  )
  -- Someone who already paid keeps their payment record; only the note moves.
  on conflict (email) do update
    set note = coalesce(excluded.note, public.vip_members.note);
end;
$$;

create or replace function public.admin_revoke_vip(p_email text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.is_admin() then
    raise exception 'only an admin can revoke VIP' using errcode = '42501';
  end if;
  delete from public.vip_members where email = lower(trim(coalesce(p_email, '')));
end;
$$;

create or replace function public.admin_list_vip()
returns table (
  email text,
  source text,
  note text,
  granted_by text,
  granted_at timestamptz,
  amount_cents integer,
  currency text,
  has_account boolean
)
language plpgsql
security definer
set search_path = ''
stable
as $$
begin
  if not private.is_admin() then
    raise exception 'only an admin can list VIP members' using errcode = '42501';
  end if;
  return query
    select m.email, m.source, m.note, m.granted_by, m.granted_at, m.amount_cents, m.currency,
           (m.user_id is not null or exists (select 1 from auth.users u where lower(u.email) = m.email))
    from public.vip_members m
    order by m.granted_at desc;
end;
$$;

revoke all on function public.admin_grant_vip(text, text) from public, anon, authenticated;
revoke all on function public.admin_revoke_vip(text) from public, anon, authenticated;
revoke all on function public.admin_list_vip() from public, anon, authenticated;
grant execute on function public.admin_grant_vip(text, text) to authenticated;
grant execute on function public.admin_revoke_vip(text) to authenticated;
grant execute on function public.admin_list_vip() to authenticated;
