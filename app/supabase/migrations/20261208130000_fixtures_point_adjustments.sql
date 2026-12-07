-- Fixtures point adjustments: auditable credits that survive every recalculation.
--
-- Standings (fixtures_stats) are rebuilt from fixtures_submissions.points every
-- time a round's matches update, so points written straight into fixtures_stats
-- would be wiped. Credits (e.g. compensation for the Dec 2026 guess-save outage)
-- live here instead, one row per user/round/reason, and the round calculation
-- adds them to round points AND season totals. Everything that reads
-- fixtures_stats (round table, season table, leagues, dashboard, defending
-- champion) picks them up automatically. Lifetime stats add them to points only
-- — they are not guesses, so correct_results/correct_outcomes are untouched.
--
-- App users cannot read or write adjustments (RLS on, no policies); only the
-- service role / postgres manage them. Reversible: delete the rows and rerun
-- update_fixtures_round_stats for the affected rounds. Idempotent.

create table if not exists public.fixtures_point_adjustments (
  id uuid primary key default gen_random_uuid(),
  season_id uuid not null references public.fixtures_seasons (id),
  round_number integer not null,
  user_id uuid not null references public.profiles (id) on delete cascade,
  points integer not null,
  reason text not null,
  created_at timestamptz not null default now(),
  created_by text not null default current_user,
  unique (season_id, round_number, user_id, reason)
);
create index if not exists fixtures_point_adjustments_round_idx
  on public.fixtures_point_adjustments (season_id, round_number);
alter table public.fixtures_point_adjustments enable row level security;

-- Same as the live function, plus adjustments (round points, season totals, and
-- users whose only activity this season is a credit).
create or replace function public.update_fixtures_round_stats(_season_id uuid, _round_number integer)
returns void
language plpgsql
as $function$
BEGIN
  WITH
  -- All users with any submission or adjustment in this season
  season_users AS (
    SELECT DISTINCT fs.user_id
    FROM fixtures_submissions fs
    JOIN fixtures_matches fm ON fm.id = fs.match_id
    JOIN fixtures_rounds fr ON fr.id = fm.round_id
    WHERE fr.season_id = _season_id
    UNION
    SELECT a.user_id
    FROM fixtures_point_adjustments a
    WHERE a.season_id = _season_id
  ),

  -- Round points from guesses (started/finished matches only)
  current_round_raw AS (
    SELECT
      fs.user_id,
      SUM(fs.points) AS points
    FROM fixtures_submissions fs
    JOIN fixtures_matches fm ON fs.match_id = fm.id
    JOIN fixtures_rounds fr ON fr.id = fm.round_id
    WHERE fr.season_id = _season_id
      AND fr.number = _round_number
      AND fm.state IN (2, 3, 4, 5, 6, 7, 8, 9, 21, 22, 25)
    GROUP BY fs.user_id
  ),

  -- Credits for this round
  round_adjustments AS (
    SELECT a.user_id, SUM(a.points) AS points
    FROM fixtures_point_adjustments a
    WHERE a.season_id = _season_id
      AND a.round_number = _round_number
    GROUP BY a.user_id
  ),

  current_round AS (
    SELECT
      su.user_id,
      _season_id AS season_id,
      _round_number AS round_number,
      COALESCE(crr.points, 0) + COALESCE(ra.points, 0) AS points
    FROM season_users su
    LEFT JOIN current_round_raw crr ON crr.user_id = su.user_id
    LEFT JOIN round_adjustments ra ON ra.user_id = su.user_id
  ),

  current_round_ranked AS (
    SELECT
      user_id,
      season_id,
      round_number,
      points,
      RANK() OVER (ORDER BY points DESC) AS rank
    FROM current_round
  ),

  -- Season totals up to this round: guesses + credits
  total_points_per_user AS (
    SELECT p.user_id, _season_id AS season_id, SUM(p.points) AS total_points
    FROM (
      SELECT fs.user_id, fs.points
      FROM fixtures_submissions fs
      JOIN fixtures_matches fm ON fs.match_id = fm.id
      JOIN fixtures_rounds fr ON fm.round_id = fr.id
      WHERE fr.season_id = _season_id
        AND fr.number <= _round_number
      UNION ALL
      SELECT a.user_id, a.points
      FROM fixtures_point_adjustments a
      WHERE a.season_id = _season_id
        AND a.round_number <= _round_number
    ) p
    GROUP BY p.user_id
  ),

  overall_ranks AS (
    SELECT
      user_id,
      season_id,
      total_points,
      RANK() OVER (ORDER BY total_points DESC) AS overall_rank
    FROM total_points_per_user
  )

  INSERT INTO fixtures_stats (
    season_id,
    user_id,
    round_number,
    total_points,
    overall_rank,
    points,
    rank
  )
  SELECT
    crr.season_id,
    crr.user_id,
    crr.round_number,
    o.total_points,
    o.overall_rank,
    crr.points,
    crr.rank
  FROM current_round_ranked crr
  JOIN overall_ranks o
    ON o.user_id = crr.user_id
   AND o.season_id = crr.season_id
  ON CONFLICT (season_id, round_number, user_id)
  DO UPDATE SET
    total_points = EXCLUDED.total_points,
    overall_rank = EXCLUDED.overall_rank,
    points = EXCLUDED.points,
    rank = EXCLUDED.rank;
END;
$function$;

-- Lifetime stats: credits count toward lifetime points only. Recreated with the
-- same columns, unique index and grants (the app reads it directly). No CASCADE:
-- if anything depends on the view, this fails loudly instead of dropping it.
drop materialized view if exists public.fixtures_lifetime_stats;
create materialized view public.fixtures_lifetime_stats as
select
  coalesce(s.user_id, a.user_id) as user_id,
  coalesce(s.submissions, 0)::bigint as submissions,
  coalesce(s.correct_results, 0)::bigint as correct_results,
  coalesce(s.correct_outcomes, 0)::bigint as correct_outcomes,
  (coalesce(s.points, 0) + coalesce(a.points, 0))::bigint as points
from (
  select fs.user_id,
    count(*) as submissions,
    count(*) filter (where fs.points = any (array[9, 18])) as correct_results,
    count(*) filter (where fs.points >= 3) as correct_outcomes,
    sum(fs.points) as points
  from public.fixtures_submissions fs
  join public.fixtures_matches fm on fm.id = fs.match_id
  where fm.state = any (array[5, 7, 8])
  group by fs.user_id
) s
full join (
  select user_id, sum(points)::bigint as points
  from public.fixtures_point_adjustments
  group by user_id
) a on a.user_id = s.user_id;

create unique index fixtures_lifetime_stats_user_id_idx on public.fixtures_lifetime_stats (user_id);
grant all on public.fixtures_lifetime_stats to anon, authenticated, service_role;
