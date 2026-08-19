-- Fixtures Dashboard: the two figures the app cannot already derive.
--
-- Everything else on that page comes from data the client already has:
--   • overall ranking      -> fixtures_stats.overall_rank
--   • Pletskud             -> fixtures_lifetime_stats.correct_results
--   • Korrekt 1-X-2        -> correct_outcomes / submissions
--
-- What is missing is (a) where the user places among supporters of their own
-- club, and (b) the trophy counts, because no round-winner history is stored
-- anywhere — it has to be derived from fixtures_stats.
--
-- SECURITY DEFINER because the fan ranking has to read other people's stats and
-- club, and the league trophies have to read private.fixtures_leagues_members,
-- which is service-role only. Nothing about another person is returned — only
-- the caller's own position and counts.

create or replace function public.get_fixtures_dashboard(_season_id uuid)
returns table (
  fan_of text,
  fan_rank bigint,
  fan_total bigint,
  overall_round_wins bigint,
  league_round_wins bigint
)
language sql
stable
security definer
set search_path to 'public', 'private'
as $$
  with me as (
    select p.id, p.fan_of::text as fan_of
    from public.profiles p
    where p.id = (select auth.uid())
  ),
  -- The season standings are stored per round, so take the newest round the
  -- caller's season has; every user's row there carries their season total.
  latest_round as (
    select max(s.round_number) as round_number
    from public.fixtures_stats s
    where s.season_id = _season_id
  ),
  -- Where the caller sits among people supporting the same club. Null club =>
  -- no ranking, rather than lumping every "no team" user into one table.
  fan_standings as (
    select
      s.user_id,
      rank() over (order by s.total_points desc) as position,
      count(*) over () as total
    from public.fixtures_stats s
    join public.profiles p on p.id = s.user_id
    join me on me.fan_of is not null and p.fan_of::text = me.fan_of
    cross join latest_round lr
    where s.season_id = _season_id
      and s.round_number = lr.round_number
  ),
  -- Rounds the caller topped the whole game. rank = 1 is the round ranking
  -- across every player (see refresh_fixtures_leaderboards).
  overall_wins as (
    select count(*) as wins
    from public.fixtures_stats s
    join me on s.user_id = me.id
    where s.rank = 1
      and s.points > 0
  ),
  -- Rounds the caller topped one of their friend leagues: no other member of
  -- that league scored more in that round. Counted per league, so winning the
  -- same round in two leagues is two trophies.
  --
  -- `points > 0` guards the opening weeks: before anything is scored every
  -- member sits on 0, and without it each of them would collect a trophy for
  -- every round.
  league_wins as (
    select count(*) as wins
    from private.fixtures_leagues_members lm
    join me on lm.user_id = me.id
    join public.fixtures_stats s on s.user_id = me.id
    where s.points > 0
      and not exists (
        select 1
        from private.fixtures_leagues_members other
        join public.fixtures_stats os
          on os.user_id = other.user_id
         and os.season_id = s.season_id
         and os.round_number = s.round_number
        where other.league_id = lm.league_id
          and os.points > s.points
      )
  )
  select
    me.fan_of,
    (select fs.position from fan_standings fs join me on fs.user_id = me.id),
    (select fs.total from fan_standings fs join me on fs.user_id = me.id),
    coalesce((select wins from overall_wins), 0),
    coalesce((select wins from league_wins), 0)
  from me;
$$;

grant execute on function public.get_fixtures_dashboard(uuid) to authenticated, service_role;

comment on function public.get_fixtures_dashboard(uuid) is
  'Dashboard figures for the calling user: rank among supporters of their own club, plus round-win trophy counts (overall and friend-league).';
