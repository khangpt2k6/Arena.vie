-- The leaderboard.
--
-- problem_progress is private to its owner (20260906220000), and it stays that
-- way. This adds one read through a security definer function that hands back
-- only what a public board needs: for each account with at least one solved
-- problem, the solved slugs with their dates, the display name the account
-- chose and the avatar keys.
--
-- What deliberately does not leave the database:
--
-- * The user id. Each row carries a short digest of it instead, enough to key
--   a list and useless for looking anyone up.
-- * The address. An account that never picked a display name comes back with
--   a null name and the client shows a generated one. The app's usual
--   fallback (the part of the address before the @) is never used here.
-- * Anything but solved rows: no attempts, drafts, submissions or time spent.
--
-- The scoring lives in the client, next to the problem registry that knows
-- each problem's difficulty (src/lib/leaderboard.ts).

create or replace function public.leaderboard(p_limit integer default 100)
returns table (
  id text,
  name text,
  avatar jsonb,
  solved jsonb,
  is_me boolean
)
language sql
security definer
set search_path = ''
stable
as $$
  with board as (
    select
      p.user_id,
      count(*) as total,
      jsonb_agg(
        jsonb_build_array(p.slug, extract(epoch from coalesce(p.solved_at, p.updated_at))::bigint)
        order by coalesce(p.solved_at, p.updated_at)
      ) as solved
    from public.problem_progress p
    where p.status = 'solved'
    group by p.user_id
  ),
  top as (
    select b.user_id, b.solved
    from board b
    order by b.total desc
    limit greatest(1, least(coalesce(p_limit, 100), 200))
  )
  select
    substr(md5(t.user_id::text), 1, 12),
    nullif(left(trim(u.raw_user_meta_data ->> 'display_name'), 32), ''),
    jsonb_build_object(
      'avatar_owl', u.raw_user_meta_data -> 'avatar_owl',
      'avatar_pal', u.raw_user_meta_data -> 'avatar_pal',
      'avatar_portrait', u.raw_user_meta_data -> 'avatar_portrait',
      'avatar_url', u.raw_user_meta_data -> 'avatar_url',
      'avatar_bg', u.raw_user_meta_data -> 'avatar_bg'
    ),
    t.solved,
    t.user_id = (select auth.uid())
  from top t
  join auth.users u on u.id = t.user_id
  -- A room guest has an auth row but no account, and so no place on the board.
  where not coalesce(u.is_anonymous, false);
$$;

comment on function public.leaderboard(integer) is
  'Solved problems per account for the public board. Names are the chosen display name or null; ids are digests.';

-- Signed in accounts only. A visitor sees the board without the real rows.
revoke all on function public.leaderboard(integer) from public, anon, authenticated;
grant execute on function public.leaderboard(integer) to authenticated;
