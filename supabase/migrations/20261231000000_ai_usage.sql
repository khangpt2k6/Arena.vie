-- What the server assistant may spend, per account and in total, and one trace
-- row per call. Only the ai-assist function writes here, on the service role.
--
-- Apply this before deploying the function: with no ai_reserve to ask, it
-- answers 503 rather than spend uncounted. Safe to run twice.

create table if not exists private.ai_limits (
  only_row boolean primary key default true check (only_row),
  enabled boolean not null default true,
  user_day_calls integer not null default 300,
  -- One agent turn is up to 16 calls, and two turns can land in one minute.
  user_minute_calls integer not null default 40,
  user_day_micros bigint not null default 1000000,   -- 1.00 USD
  new_day_micros bigint not null default 250000,     -- 0.25 for an account younger than a day
  new_site_micros bigint not null default 3000000,   -- 3.00 for all of those together
  site_day_micros bigint not null default 10000000   -- 10.00 for everybody
);
insert into private.ai_limits default values on conflict do nothing;

comment on table private.ai_limits is
  'One row of settings, read on every call. enabled = false switches the server assistant off.';

-- One row per account per UTC day, plus one for new accounts and one for the site.
create table if not exists private.ai_usage (
  day date not null,
  who uuid not null,
  calls integer not null default 0,
  micros bigint not null default 0,
  minute timestamptz not null,
  minute_calls integer not null default 0,
  primary key (day, who)
);

revoke all on table private.ai_limits, private.ai_usage from public, anon, authenticated;

create table if not exists public.ai_calls (
  id uuid primary key default gen_random_uuid(),
  at timestamptz not null default now(),
  day date not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  fresh boolean not null,
  kind text not null,
  slug text,
  round_id text,
  prompt_version text,
  reserved_micros bigint not null,
  micros bigint,
  model text,
  attempts integer,
  input_tokens integer,
  cached_tokens integer,
  output_tokens integer,
  first_byte_ms integer,
  total_ms integer,
  finish_reason text,
  status text not null default 'open',
  settled_at timestamptz
);

comment on table public.ai_calls is
  'One row per server assistant call: who, what kind, tokens, cost, time. Never the prompt or the answer.';

create index if not exists ai_calls_day on public.ai_calls (day, kind);
create index if not exists ai_calls_user on public.ai_calls (user_id, at desc);

-- No policies on purpose. Clients read their own share through my_ai_quota.
alter table public.ai_calls enable row level security;
revoke all on table public.ai_calls from public, anon, authenticated;

-- One statement takes the row lock, checks the limits and charges, so two
-- calls at once can never both see room for one. The where on the select
-- guards the first call of the day, the where on the update every later one.
create or replace function private.ai_charge(
  p_day date,
  p_who uuid,
  p_micros bigint,
  p_max_micros bigint,
  p_max_calls integer default 2147483647,
  p_max_minute integer default 2147483647
)
returns boolean
language plpgsql
set search_path = ''
as $$
begin
  insert into private.ai_usage as u (day, who, calls, micros, minute, minute_calls)
  select p_day, p_who, 1, p_micros, date_trunc('minute', now()), 1
   where p_micros <= p_max_micros and p_max_calls > 0 and p_max_minute > 0
  on conflict (day, who) do update
    set calls = u.calls + 1,
        micros = u.micros + excluded.micros,
        minute_calls = case when u.minute = excluded.minute then u.minute_calls + 1 else 1 end,
        minute = excluded.minute
    where u.calls < p_max_calls
      and u.micros + excluded.micros <= p_max_micros
      and (u.minute <> excluded.minute or u.minute_calls < p_max_minute);
  return found;
end;
$$;

create or replace function private.ai_give_back(p_day date, p_who uuid, p_micros bigint, p_calls integer)
returns void
language sql
set search_path = ''
as $$
  update private.ai_usage
     set micros = greatest(micros - p_micros, 0),
         calls = greatest(calls - p_calls, 0)
   where day = p_day and who = p_who;
$$;

create or replace function public.ai_reserve(
  p_user uuid,
  p_kind text,
  p_micros bigint,
  p_slug text default null,
  p_round text default null,
  p_prompt text default null,
  -- Picked by the caller, who can then settle a call even when our answer never reaches it.
  p_call uuid default gen_random_uuid()
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  c_site constant uuid := '00000000-0000-0000-0000-000000000000';
  c_new constant uuid := '00000000-0000-0000-0000-000000000001';
  v_lim private.ai_limits;
  v_day date := (now() at time zone 'utc')::date;
  v_midnight timestamptz := (((now() at time zone 'utc')::date + 1)::timestamp at time zone 'utc');
  v_fresh boolean;
  v_cap bigint;
  v_used private.ai_usage;
begin
  if p_micros is null or p_micros <= 0 then
    raise exception 'p_micros must be positive' using errcode = '22023';
  end if;
  select * into strict v_lim from private.ai_limits;
  if not v_lim.enabled then
    return jsonb_build_object('ok', false, 'code', 'off');
  end if;
  select u.created_at > now() - interval '1 day' into v_fresh
    from auth.users u
   where u.id = p_user and not u.is_anonymous;
  if v_fresh is null then
    return jsonb_build_object('ok', false, 'code', 'account');
  end if;
  v_cap := case when v_fresh then v_lim.new_day_micros else v_lim.user_day_micros end;

  -- Always the account first, then new accounts, then the site, so no two
  -- calls can wait on each other.
  if not private.ai_charge(v_day, p_user, p_micros, v_cap, v_lim.user_day_calls, v_lim.user_minute_calls) then
    select * into v_used from private.ai_usage u where u.day = v_day and u.who = p_user;
    if v_used.minute = date_trunc('minute', now()) and v_used.minute_calls >= v_lim.user_minute_calls
       and v_used.calls < v_lim.user_day_calls and v_used.micros + p_micros <= v_cap then
      return jsonb_build_object('ok', false, 'code', 'minute', 'reset_at', date_trunc('minute', now()) + interval '1 minute');
    end if;
    return jsonb_build_object('ok', false, 'code', 'day', 'reset_at', v_midnight);
  end if;
  if v_fresh and not private.ai_charge(v_day, c_new, p_micros, v_lim.new_site_micros) then
    perform private.ai_give_back(v_day, p_user, p_micros, 1);
    return jsonb_build_object('ok', false, 'code', 'site', 'reset_at', v_midnight);
  end if;
  if not private.ai_charge(v_day, c_site, p_micros, v_lim.site_day_micros) then
    perform private.ai_give_back(v_day, p_user, p_micros, 1);
    if v_fresh then
      perform private.ai_give_back(v_day, c_new, p_micros, 1);
    end if;
    return jsonb_build_object('ok', false, 'code', 'site', 'reset_at', v_midnight);
  end if;

  insert into public.ai_calls (id, day, user_id, fresh, kind, slug, round_id, prompt_version, reserved_micros)
  values (p_call, v_day, p_user, v_fresh, p_kind, left(p_slug, 120), left(p_round, 60), left(p_prompt, 40), p_micros);
  return jsonb_build_object('ok', true, 'call', p_call);
end;
$$;

-- Swaps the reservation for what the call really cost, once. A call that never
-- settles keeps its worst case price, so a crash costs the account a little
-- quota and never the owner money. Says whether the call is settled now, so
-- false means there is no such call yet and asking again makes sense.
create or replace function public.ai_settle(p_call uuid, p_micros bigint, p_trace jsonb default '{}')
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_call public.ai_calls;
  v_back bigint;
begin
  update public.ai_calls c
     set settled_at = now(),
         micros = greatest(coalesce(p_micros, c.reserved_micros), 0),
         status = coalesce(p_trace ->> 'status', 'ok'),
         model = p_trace ->> 'model',
         attempts = (p_trace ->> 'attempts')::integer,
         input_tokens = (p_trace ->> 'input_tokens')::integer,
         cached_tokens = (p_trace ->> 'cached_tokens')::integer,
         output_tokens = (p_trace ->> 'output_tokens')::integer,
         first_byte_ms = (p_trace ->> 'first_byte_ms')::integer,
         total_ms = (p_trace ->> 'total_ms')::integer,
         finish_reason = p_trace ->> 'finish_reason'
   where c.id = p_call and c.settled_at is null
  returning * into v_call;
  if not found then
    return exists (select 1 from public.ai_calls c where c.id = p_call);
  end if;
  v_back := v_call.reserved_micros - v_call.micros;
  perform private.ai_give_back(v_call.day, v_call.user_id, v_back, 0);
  if v_call.fresh then
    perform private.ai_give_back(v_call.day, '00000000-0000-0000-0000-000000000001', v_back, 0);
  end if;
  perform private.ai_give_back(v_call.day, '00000000-0000-0000-0000-000000000000', v_back, 0);
  return true;
end;
$$;

-- How much of today is left, for the person asking.
create or replace function public.my_ai_quota()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'calls', coalesce(u.calls, 0),
    'calls_limit', l.user_day_calls,
    'share', round(coalesce(u.micros, 0)::numeric / greatest(case when a.created_at > now() - interval '1 day' then l.new_day_micros else l.user_day_micros end, 1), 3),
    'reset_at', (((now() at time zone 'utc')::date + 1)::timestamp at time zone 'utc'))
  from private.ai_limits l
  join auth.users a on a.id = (select auth.uid()) and not a.is_anonymous
  left join private.ai_usage u on u.day = (now() at time zone 'utc')::date and u.who = a.id;
$$;

-- For the admin page: spend, latency and failures per day, kind and model.
create or replace function public.admin_ai_usage(p_days integer default 14)
returns table (
  day date,
  kind text,
  model text,
  calls bigint,
  people bigint,
  usd numeric,
  input_tokens bigint,
  cached_tokens bigint,
  output_tokens bigint,
  p50_ms numeric,
  p95_ms numeric,
  failed bigint,
  unsettled bigint
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.is_admin() then
    raise exception 'only an admin can read AI usage' using errcode = '42501';
  end if;
  return query
  select c.day, c.kind, c.model, count(*), count(distinct c.user_id),
         round(sum(coalesce(c.micros, c.reserved_micros)) / 1000000.0, 4),
         sum(c.input_tokens), sum(c.cached_tokens), sum(c.output_tokens),
         percentile_cont(0.5) within group (order by c.total_ms)::numeric,
         percentile_cont(0.95) within group (order by c.total_ms)::numeric,
         count(*) filter (where c.status not in ('ok', 'open', 'stopped')),
         count(*) filter (where c.settled_at is null)
    from public.ai_calls c
   where c.day > (now() at time zone 'utc')::date - least(greatest(p_days, 1), 90)
   group by 1, 2, 3
   order by 1 desc, 6 desc;
end;
$$;

revoke all on function private.ai_charge(date, uuid, bigint, bigint, integer, integer) from public, anon, authenticated;
revoke all on function private.ai_give_back(date, uuid, bigint, integer) from public, anon, authenticated;
revoke all on function public.ai_reserve(uuid, text, bigint, text, text, text, uuid) from public, anon, authenticated;
revoke all on function public.ai_settle(uuid, bigint, jsonb) from public, anon, authenticated;
revoke all on function public.my_ai_quota() from public, anon, authenticated;
revoke all on function public.admin_ai_usage(integer) from public, anon, authenticated;
grant execute on function public.ai_reserve(uuid, text, bigint, text, text, text, uuid) to service_role;
grant execute on function public.ai_settle(uuid, bigint, jsonb) to service_role;
grant execute on function public.my_ai_quota() to authenticated;
grant execute on function public.admin_ai_usage(integer) to authenticated;
