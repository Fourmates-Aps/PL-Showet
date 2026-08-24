-- Venneliga "Samlet" (overall) leaderboard read everyone as 0 the moment a new
-- round was published.
--
-- get_leagues_with_members joined fixtures_stats on `round_number = _round_number`
-- and read total_points from that exact row. The league screen's overall view
-- passes the NEWEST round. A freshly published round has no fixtures_stats rows
-- yet, so the join found nothing and coalesce(total_points, 0) zeroed every
-- member — even though total_points is the running season total and the prior
-- round still holds it.
--
-- Fix: for the overall standings pick each member's LATEST stats row up to and
-- including the selected round (round_number <= _round_number, newest first), so
-- an unplayed newest round falls back to the last scored round's running total.
-- get_league_round (the per-round "Runde" view) is intentionally left alone — it
-- should show 0 for a round nobody has played yet.
--
-- Only the stats lookup changes; ranking, the host-only password, the profile
-- embedding and the caller scoping (auth.uid()) are byte-for-byte the same.

CREATE OR REPLACE FUNCTION public.get_leagues_with_members(_season_id uuid, _round_number integer)
 RETURNS TABLE(id uuid, name text, host uuid, password text, created_at timestamp with time zone, defending_champion uuid, members jsonb)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'private'
AS $function$
  select
    fl.id,
    fl.name,
    fl.host,
    case when fl.host = auth.uid() then fl.password end as password,
    fl.created_at,
    fl.defending_champion_pl as defending_champion,
    coalesce(
      jsonb_agg(
        jsonb_build_object(
          'user_id', r.user_id,
          'profile', public.public_profile(p),
          'points', r.points,
          'rank', r.rank
        )
      ) filter (where p.id is not null),
      '[]'::jsonb
    ) as members
  from public.fixtures_leagues fl
  join private.fixtures_leagues_members u
    on u.league_id = fl.id
  left join lateral (
    select
      m.user_id,
      coalesce(ls.total_points, 0) as points,
      rank() over (
        partition by m.league_id
        order by coalesce(ls.total_points, 0) desc
      ) as rank
    from private.fixtures_leagues_members m
    left join lateral (
      select s.total_points
      from public.fixtures_stats s
      where s.user_id = m.user_id
        and s.season_id = _season_id
        and s.round_number <= _round_number
      order by s.round_number desc
      limit 1
    ) ls on true
    where m.league_id = fl.id
  ) r
    on true
  left join public.profiles p
    on p.id = r.user_id
  where u.user_id = auth.uid()
  group by fl.id, fl.name, fl.host, fl.password, fl.created_at
$function$;
