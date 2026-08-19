-- Aggregate prediction stats for a single match: how the crowd voted, and the
-- single most-picked scoreline.
--
-- Why a function rather than a client-side query:
--   • Individual predictions must not leak. This returns counts only — never a
--     row that can be traced to a person.
--   • The app cannot read other people's submissions in bulk anyway (RLS), and
--     pulling ~11k rows per match into a phone to count them would be absurd.
--
-- Two gates, both deliberately matching rules that already exist elsewhere:
--
--   1. MATCH MUST HAVE STARTED. The states excluded here are exactly the ones in
--      the "Members can view other submissions when match open" policy on
--      fixtures_submissions (1 not started, 10 postponed, 11 suspended,
--      12 cancelled, 13 TBA, 14 walkover, 16 delayed). Showing the crowd's picks
--      before kick-off would let people copy the popular answer before the
--      deadline.
--
--   2. CALLER MUST BE A MEMBER. Stats are a paid feature. The app hides them
--      behind a lock for free users, but the check lives here too so hiding the
--      UI is presentation, not the boundary.
--
-- Fails closed: if either gate is not met the counts come back as zero rather
-- than erroring, so a locked state renders naturally instead of as a failure.
create or replace function public.get_match_prediction_stats(_match_id uuid)
returns table (
  total bigint,
  home_wins bigint,
  draws bigint,
  away_wins bigint,
  top_home integer,
  top_away integer,
  top_count bigint
)
language sql
stable
security definer
set search_path to 'public'
as $$
  with allowed as (
    select 1
    from public.fixtures_matches m
    join public.profiles p on p.id = (select auth.uid())
    where m.id = _match_id
      and m.state <> all (array[1, 10, 11, 12, 13, 14, 16]::smallint[])
      and (p.is_member or p.is_legacy_member)
  ),
  subs as (
    select s.home_score, s.away_score
    from public.fixtures_submissions s
    where s.match_id = _match_id
      and exists (select 1 from allowed)
  ),
  -- Ties broken by the higher-scoring line so the "most popular" result is
  -- stable between calls rather than flipping between equally-picked scores.
  top as (
    select subs.home_score, subs.away_score, count(*) as c
    from subs
    group by subs.home_score, subs.away_score
    order by c desc, subs.home_score desc, subs.away_score desc
    limit 1
  )
  select
    (select count(*) from subs),
    (select count(*) from subs where home_score > away_score),
    (select count(*) from subs where home_score = away_score),
    (select count(*) from subs where home_score < away_score),
    (select top.home_score from top),
    (select top.away_score from top),
    coalesce((select top.c from top), 0);
$$;

grant execute on function public.get_match_prediction_stats(uuid) to authenticated, service_role;

comment on function public.get_match_prediction_stats(uuid) is
  'Aggregate prediction counts for one match. Members only, and only once the match has started. Returns zeros otherwise.';
