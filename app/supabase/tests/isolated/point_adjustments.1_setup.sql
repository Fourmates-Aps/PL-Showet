-- ============================================================================
-- Point adjustments — part 1: production-shaped standings schema with the LIVE
-- update_fixtures_round_stats and fixtures_lifetime_stats (copied verbatim).
-- Runs ONLY against an empty Postgres (CI service container).
-- ============================================================================
do $$ begin create role authenticated nologin; exception when duplicate_object then null; end $$;
do $$ begin create role anon nologin; exception when duplicate_object then null; end $$;
do $$ begin create role service_role nologin bypassrls; exception when duplicate_object then null; end $$;

create table public.fixtures_seasons (id uuid primary key);
create table public.profiles (id uuid primary key);
create table public.fixtures_rounds (id uuid primary key, season_id uuid not null, number int not null);
create table public.fixtures_matches (id uuid primary key, round_id uuid not null, season_id uuid not null, round_number int not null, state smallint not null);
create table public.fixtures_submissions (user_id uuid not null, match_id uuid not null, home_score smallint not null default 0, away_score smallint not null default 0, points smallint, primary key (user_id, match_id));
create table public.fixtures_stats (season_id uuid not null, user_id uuid not null, round_number smallint not null, total_points bigint, overall_rank bigint, points smallint, rank smallint, primary key (season_id, round_number, user_id));

-- LIVE function (production, before the migration)
CREATE OR REPLACE FUNCTION public.update_fixtures_round_stats(_season_id uuid, _round_number integer)
 RETURNS void
 LANGUAGE plpgsql
AS $function$
BEGIN
  WITH
  -- All users who have any submission in this season (across any round)
  season_users AS (
    SELECT DISTINCT fs.user_id
    FROM fixtures_submissions fs
    JOIN fixtures_matches fm ON fm.id = fs.match_id
    JOIN fixtures_rounds fr ON fr.id = fm.round_id
    WHERE fr.season_id = _season_id
  ),

  -- Round points for users in the specified season/round (filtered by states)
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

  -- Include users with no submissions in the round (points default to 0)
  current_round AS (
    SELECT 
      su.user_id,
      _season_id AS season_id,
      _round_number AS round_number,
      COALESCE(crr.points, 0) AS points
    FROM season_users su
    LEFT JOIN current_round_raw crr
      ON crr.user_id = su.user_id
  ),

  -- Rank users by round points
  current_round_ranked AS (
    SELECT
      user_id,
      season_id,
      round_number,
      points,
      RANK() OVER (ORDER BY points DESC) AS rank
    FROM current_round
  ),

  -- Season totals per user (across all rounds in the season)
  total_points_per_user AS (
    SELECT 
      fs.user_id,
      fr.season_id,
      SUM(fs.points) AS total_points
    FROM fixtures_submissions fs
    JOIN fixtures_matches fm ON fs.match_id = fm.id
    JOIN fixtures_rounds fr ON fm.round_id = fr.id
    WHERE fr.season_id = _season_id
      AND fr.number <= _round_number
    GROUP BY fs.user_id, fr.season_id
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

-- LIVE lifetime view (production, before the migration)
create materialized view public.fixtures_lifetime_stats as SELECT fs.user_id,
    count(*) AS submissions,
    count(*) FILTER (WHERE (fs.points = ANY (ARRAY[9, 18]))) AS correct_results,
    count(*) FILTER (WHERE (fs.points >= 3)) AS correct_outcomes,
    sum(fs.points) AS points
   FROM (fixtures_submissions fs
     JOIN fixtures_matches fm ON ((fm.id = fs.match_id)))
  WHERE (fm.state = ANY (ARRAY[5, 7, 8]))
  GROUP BY fs.user_id;
create unique index fixtures_lifetime_stats_user_id_idx on public.fixtures_lifetime_stats (user_id);

-- Season S, rounds 13 + 14 (two finished matches each). Users:
--   A: guessed everything (exact in r14: 9 + 9)
--   B: lost one round-14 guess to the outage (only 9 saved) -> credit 7
--   C: lost all of round 13 (0 saved there), played round 14 -> credit 29 in round 13
insert into public.fixtures_seasons values ('00000000-0000-0000-0000-00000000000f');
insert into public.profiles values ('00000000-0000-0000-0000-0000000000aa'), ('00000000-0000-0000-0000-0000000000bb'), ('00000000-0000-0000-0000-0000000000cc');
insert into public.fixtures_rounds values
  ('00000000-0000-0000-0000-000000000013', '00000000-0000-0000-0000-00000000000f', 13),
  ('00000000-0000-0000-0000-000000000014', '00000000-0000-0000-0000-00000000000f', 14);
insert into public.fixtures_matches values
  ('00000000-0000-0000-0000-0000000013a1', '00000000-0000-0000-0000-000000000013', '00000000-0000-0000-0000-00000000000f', 13, 5),
  ('00000000-0000-0000-0000-0000000013a2', '00000000-0000-0000-0000-000000000013', '00000000-0000-0000-0000-00000000000f', 13, 5),
  ('00000000-0000-0000-0000-0000000014a1', '00000000-0000-0000-0000-000000000014', '00000000-0000-0000-0000-00000000000f', 14, 5),
  ('00000000-0000-0000-0000-0000000014a2', '00000000-0000-0000-0000-000000000014', '00000000-0000-0000-0000-00000000000f', 14, 5);
insert into public.fixtures_submissions (user_id, match_id, points) values
  ('00000000-0000-0000-0000-0000000000aa', '00000000-0000-0000-0000-0000000013a1', 4),
  ('00000000-0000-0000-0000-0000000000aa', '00000000-0000-0000-0000-0000000013a2', 4),
  ('00000000-0000-0000-0000-0000000000aa', '00000000-0000-0000-0000-0000000014a1', 9),
  ('00000000-0000-0000-0000-0000000000aa', '00000000-0000-0000-0000-0000000014a2', 9),
  ('00000000-0000-0000-0000-0000000000bb', '00000000-0000-0000-0000-0000000013a1', 4),
  ('00000000-0000-0000-0000-0000000000bb', '00000000-0000-0000-0000-0000000013a2', 0),
  ('00000000-0000-0000-0000-0000000000bb', '00000000-0000-0000-0000-0000000014a1', 9),
  ('00000000-0000-0000-0000-0000000000cc', '00000000-0000-0000-0000-0000000014a1', 4),
  ('00000000-0000-0000-0000-0000000000cc', '00000000-0000-0000-0000-0000000014a2', 4);

select public.update_fixtures_round_stats('00000000-0000-0000-0000-00000000000f', 13);
select public.update_fixtures_round_stats('00000000-0000-0000-0000-00000000000f', 14);
refresh materialized view public.fixtures_lifetime_stats;

-- Baseline (production behaviour today)
do $$
begin
  if (select points from public.fixtures_stats where user_id = '00000000-0000-0000-0000-0000000000bb' and round_number = 14) <> 9 then
    raise exception 'baseline: B should have 9 round-14 points before any credit';
  end if;
  raise notice 'PASS (baseline): live function reproduces current standings';
end
$$;
