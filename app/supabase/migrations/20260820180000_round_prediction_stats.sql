-- One request for a whole round's crowd predictions, instead of one per match.
--
-- THE PROBLEM
-- The play screen renders ~10 match cards, and each one independently called
-- get_match_prediction_stats for its own match. React Query de-duplicates the
-- other queries on that screen because they share a cache key, but not these:
-- the match id is part of the key, so ten cards meant ten round trips, each
-- aggregating every prediction on that match.
--
-- That is the app's worst-scaling query. The work grows with the number of
-- players (more predictions to aggregate) AND is multiplied by the number of
-- players (each one asks). At ~3,000 players it is ~30,000 rows scanned per
-- visit; the client is planning for 5,000.
--
-- It is also the app's worst LATENCY problem, which matters more here than the
-- CPU: the database is in us-east-1 and virtually every user is in Denmark, so
-- every round trip costs ~90-100ms no matter how fast the query itself is. Ten
-- sequential-ish requests spend roughly a second of that before the first bar
-- can be drawn. One request spends a tenth of it.
--
-- WHAT THIS DOES NOT DO
-- get_match_prediction_stats is deliberately left in place. Native builds
-- already on people's phones still call it, and they will keep calling it until
-- everyone has updated. Dropping it would break the App Store build the day this
-- is applied. It can be removed once the old builds are out of circulation.
--
-- Security is unchanged and still enforced here rather than in the UI: members
-- only, counts only, never a row that can be traced back to a person.

create or replace function public.get_round_prediction_stats(_season_id uuid, _round_number integer)
returns table (
  match_id uuid,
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
    from public.profiles p
    where p.id = (select auth.uid())
      and (p.is_member or p.is_legacy_member)
  ),
  -- Gating here rather than at the end means a non-member's call collapses to an
  -- empty set before any submission is touched: it costs nothing and returns
  -- nothing, exactly as get_match_prediction_stats does today.
  round_matches as (
    select m.id
    from public.fixtures_matches m
    where m.season_id = _season_id
      and m.round_number = _round_number
      and exists (select 1 from allowed)
  ),
  subs as (
    select s.match_id, s.home_score, s.away_score
    from public.fixtures_submissions s
    join round_matches rm on rm.id = s.match_id
  ),
  totals as (
    select
      s.match_id,
      count(*) as total,
      count(*) filter (where s.home_score > s.away_score) as home_wins,
      count(*) filter (where s.home_score = s.away_score) as draws,
      count(*) filter (where s.home_score < s.away_score) as away_wins
    from subs s
    group by s.match_id
  ),
  -- Most-picked scoreline per match. Ties broken by the higher-scoring line so
  -- the answer is stable between calls rather than flipping between two equally
  -- popular results.
  ranked as (
    select
      s.match_id,
      s.home_score,
      s.away_score,
      count(*) as c,
      row_number() over (
        partition by s.match_id
        order by count(*) desc, s.home_score desc, s.away_score desc
      ) as rn
    from subs s
    group by s.match_id, s.home_score, s.away_score
  )
  -- LEFT JOIN from the match list, so a match nobody has predicted still comes
  -- back with zeros. The client needs to tell "no predictions yet" apart from
  -- "this match was not in the response", and only one of those is an error.
  select
    rm.id,
    coalesce(t.total, 0),
    coalesce(t.home_wins, 0),
    coalesce(t.draws, 0),
    coalesce(t.away_wins, 0),
    r.home_score,
    r.away_score,
    coalesce(r.c, 0)
  from round_matches rm
  left join totals t on t.match_id = rm.id
  left join ranked r on r.match_id = rm.id and r.rn = 1;
$$;

grant execute on function public.get_round_prediction_stats(uuid, integer) to authenticated, service_role;

comment on function public.get_round_prediction_stats(uuid, integer) is
  'Crowd prediction counts for every match in one round, in a single call. Replaces ~10 per-match calls to get_match_prediction_stats. Members only; counts only, never individual predictions.';

-- ── Stop sending every user's email to every other user ─────────────────────
--
-- get_leagues_with_members and get_league_round embed each member's profile with
-- to_jsonb(p), which is the WHOLE profiles row. Opening a Venneliga therefore
-- hands the viewer every other member's email address, along with their birth
-- year and legacy account id. None of it is rendered anywhere.
--
-- Subtracting the private keys rather than listing the public ones on purpose:
-- older app builds keep every field they might already render, so this cannot
-- break a shipped client, while the sensitive columns stop leaving the database.
create or replace function public.public_profile(p public.profiles)
returns jsonb
language sql
immutable
as $$
  select to_jsonb(p) - 'email' - 'legacy_uid' - 'birth_year' - 'migrated';
$$;

comment on function public.public_profile(public.profiles) is
  'A profile row as jsonb with the private columns removed, for embedding in league/leaderboard payloads.';

grant execute on function public.public_profile(public.profiles) to anon, authenticated, service_role;

-- Both league functions re-created verbatim from 20260101105447_remote_schema.sql
-- with a single change: to_jsonb(p) -> public_profile(p). Everything else —
-- ranking, the host-only password, the grouping — is byte-for-byte the same, so
-- this is purely about what leaves the database.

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
      coalesce(s.total_points, 0) as points,
      rank() over (
        partition by m.league_id
        order by coalesce(s.total_points, 0) desc
      ) as rank
    from private.fixtures_leagues_members m
    left join public.fixtures_stats s
      on s.user_id = m.user_id
     and s.season_id = _season_id
     and s.round_number = _round_number
    where m.league_id = fl.id
  ) r
    on true
  left join public.profiles p
    on p.id = r.user_id
  where u.user_id = auth.uid()
  group by fl.id, fl.name, fl.host, fl.password, fl.created_at
$function$;

CREATE OR REPLACE FUNCTION public.get_league_round(_league_id uuid, _season_id uuid, _round_number integer)
 RETURNS TABLE(id uuid, name text, created_at timestamp with time zone, defending_champion uuid, members jsonb)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'private'
AS $function$
with member_stats as (
  select
    m.user_id,
    coalesce(s.points, 0) as points,
    rank() over (
      order by coalesce(s.points, 0) desc
    ) as rank
  from private.fixtures_leagues_members m
  left join public.fixtures_stats s
    on s.user_id = m.user_id
   and s.season_id = _season_id
   and s.round_number = _round_number
  where m.league_id = _league_id
)
select
  fl.id,
  fl.name,
  fl.created_at,
  fl.defending_champion_pl as defending_champion,
  coalesce(
    jsonb_agg(
      jsonb_build_object(
        'user_id', ms.user_id,
        'profile', public.public_profile(p),
        'points', ms.points,
        'rank', ms.rank
      )
    ) filter (where p.id is not null),
    '[]'::jsonb
  ) as members
from public.fixtures_leagues fl
join member_stats ms
  on true
left join public.profiles p
  on p.id = ms.user_id
where fl.id = _league_id
group by fl.id, fl.name, fl.created_at
$function$;
