drop trigger if exists "trg_update_submission_points" on "public"."fixtures_matches";

alter table "public"."fixtures_stats" drop constraint "fixtures_stats_season_id_fkey";

drop function if exists "public"."draw_winner"(_type public."DrawType");

drop function if exists "public"."get_user_ids_for_deadline_by_round_id"(_round_id uuid);

drop function if exists "public"."update_submission_points"();

drop function if exists "public"."get_user_leagues_with_members"();

alter table "public"."fixtures_stats" drop constraint "fixtures_stats_pkey";

drop index if exists "public"."idx_fixtures_stats_season_round_rank";

drop index if exists "public"."fixtures_stats_pkey";

alter table "public"."fixtures_leagues" add column "defending_champion_pl" uuid;

alter table "public"."fixtures_matches" add column "round_number" smallint not null default '0'::smallint;

alter table "public"."fixtures_matches" add column "season_id" uuid not null default 'ce62861c-a57b-4848-875a-8ed19bb02389'::uuid;

alter table "public"."fixtures_stats" alter column "rank" set not null;

alter table "public"."fixtures_tournaments" add column "defending_champion" uuid;

CREATE INDEX fixtures_matches_season_round_idx ON public.fixtures_matches USING btree (season_id, round_number);

CREATE UNIQUE INDEX fixtures_rounds_season_number_uniq ON public.fixtures_rounds USING btree (season_id, number);

CREATE INDEX idx_fixtures_stats_round_overall_cover ON public.fixtures_stats USING btree (season_id, round_number, overall_rank) INCLUDE (user_id, total_points);

CREATE INDEX idx_fixtures_stats_round_rank_cover ON public.fixtures_stats USING btree (season_id, round_number, rank) INCLUDE (user_id, points);

CREATE UNIQUE INDEX fixtures_stats_pkey ON public.fixtures_stats USING btree (user_id, round_number, season_id);

alter table "public"."fixtures_stats" add constraint "fixtures_stats_pkey" PRIMARY KEY using index "fixtures_stats_pkey";

alter table "public"."fixtures_leagues" add constraint "fixtures_leagues_defending_champion_pl_fkey" FOREIGN KEY (defending_champion_pl) REFERENCES public.profiles(id) ON UPDATE CASCADE ON DELETE SET NULL not valid;

alter table "public"."fixtures_leagues" validate constraint "fixtures_leagues_defending_champion_pl_fkey";

alter table "public"."fixtures_matches" add constraint "fixtures_matches_season_id_fkey" FOREIGN KEY (season_id) REFERENCES public.fixtures_seasons(id) ON UPDATE CASCADE ON DELETE CASCADE not valid;

alter table "public"."fixtures_matches" validate constraint "fixtures_matches_season_id_fkey";

alter table "public"."fixtures_matches" add constraint "fixtures_matches_season_round_fkey" FOREIGN KEY (season_id, round_number) REFERENCES public.fixtures_rounds(season_id, number) ON UPDATE CASCADE ON DELETE RESTRICT not valid;

alter table "public"."fixtures_matches" validate constraint "fixtures_matches_season_round_fkey";

alter table "public"."fixtures_rounds" add constraint "fixtures_rounds_season_number_uniq" UNIQUE using index "fixtures_rounds_season_number_uniq";

alter table "public"."fixtures_stats" add constraint "fixtures_stats_season_round_fkey" FOREIGN KEY (season_id, round_number) REFERENCES public.fixtures_rounds(season_id, number) ON UPDATE CASCADE ON DELETE RESTRICT not valid;

alter table "public"."fixtures_stats" validate constraint "fixtures_stats_season_round_fkey";

alter table "public"."fixtures_tournaments" add constraint "fixtures_tournaments_defending_champion_fkey" FOREIGN KEY (defending_champion) REFERENCES public.profiles(id) ON UPDATE CASCADE ON DELETE SET DEFAULT not valid;

alter table "public"."fixtures_tournaments" validate constraint "fixtures_tournaments_defending_champion_fkey";

set check_function_bodies = off;

CREATE OR REPLACE FUNCTION public.determine_defending_champion(_season_id uuid)
 RETURNS void
 LANGUAGE plpgsql
AS $function$
DECLARE
  _max_round int;
BEGIN
  -- Find latest round number for the given season
  SELECT MAX(fr.number)
  INTO _max_round
  FROM public.fixtures_rounds fr
  WHERE fr.season_id = _season_id;

  /*
    Determine winners per league at the latest round in the season.
    - Members are from private.fixtures_leagues_members
    - Points from fixtures_submissions per match
    - Matches filtered by season_id and round_number on fixtures_matches
  */
  WITH per_user AS (
    SELECT
      lm.league_id,
      fsu.user_id,
      SUM(fsu.points)::bigint AS total_points
    FROM private.fixtures_leagues_members lm
    JOIN public.fixtures_submissions fsu
      ON fsu.user_id = lm.user_id
    JOIN public.fixtures_matches fm
      ON fm.id = fsu.match_id
    WHERE fm.season_id = _season_id
      AND fm.round_number = _max_round
    GROUP BY lm.league_id, fsu.user_id
  ),
  rankings AS (
    SELECT
      pu.league_id,
      pu.user_id,
      pu.total_points,
      RANK() OVER (PARTITION BY pu.league_id ORDER BY pu.total_points DESC) AS rnk,
      COUNT(*) OVER (PARTITION BY pu.league_id, pu.total_points) AS tie_count
    FROM per_user pu
  ),
  winners AS (
    SELECT
      r.league_id,
      CASE
        WHEN r.rnk = 1 AND r.tie_count = 1 THEN r.user_id
        ELSE NULL
      END AS winner_user_id
    FROM rankings r
    WHERE r.rnk = 1
  )
  UPDATE public.fixtures_leagues fl
  SET defending_champion_pl = w.winner_user_id
  FROM winners w
  WHERE w.league_id = fl.id;

  -- Clear leagues with no member submissions for this season/latest round
  UPDATE public.fixtures_leagues fl
  SET defending_champion_pl = NULL
  WHERE NOT EXISTS (
    SELECT 1
    FROM private.fixtures_leagues_members lm
    JOIN public.fixtures_submissions fsu ON fsu.user_id = lm.user_id
    JOIN public.fixtures_matches fm ON fm.id = fsu.match_id
    WHERE fm.season_id = _season_id
      AND fm.round_number = _max_round
      AND lm.league_id = fl.id
  );
END;
$function$
;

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
      order by coalesce(s.total_points, 0) desc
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
        'profile', to_jsonb(p),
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
$function$
;

CREATE OR REPLACE FUNCTION public.get_leagues_with_members(_season_id uuid, _round_number integer)
 RETURNS TABLE(id uuid, name text, host uuid, password text, created_at timestamp with time zone, members jsonb)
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
    coalesce(
      jsonb_agg(
        jsonb_build_object(
          'user_id', r.user_id,
          'profile', to_jsonb(p),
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
$function$
;

CREATE OR REPLACE FUNCTION public.get_user_ids_for_deadline_by_round(_season_id uuid, _round_number smallint)
 RETURNS TABLE(user_id uuid, expo_push_tokens text[], is_member boolean, has_submission boolean)
 LANGUAGE sql
 STABLE
AS $function$
  SELECT DISTINCT
    n.user_id,
    n.expo_push_tokens,
    (p.is_member OR p.is_legacy_member) AS is_member,
    EXISTS (
      SELECT 1
      FROM public.fixtures_submissions fs
      JOIN public.fixtures_matches fm ON fs.match_id = fm.id
      WHERE fm.season_id = _season_id
        AND fm.round_number = _round_number
        AND fs.user_id = n.user_id
    ) AS has_submission
  FROM public.notifications n
  JOIN public.profiles p ON p.id = n.user_id
  WHERE 
    (
      -- Members that have the 'fixtures_deadline' setting enabled
      (n.fixtures_deadline AND (p.is_member OR p.is_legacy_member)) OR
      -- Non-members that have the 'promotional' setting enabled
      (n.promotional AND NOT p.is_member AND NOT p.is_legacy_member)
    )
    AND n.expo_push_tokens IS NOT NULL
    -- If user has at least 1 submission for this season (last 3 rounds incl. current)
    AND EXISTS (
      SELECT 1
      FROM public.fixtures_submissions fs
      JOIN public.fixtures_matches fm ON fs.match_id = fm.id
      WHERE fm.season_id = _season_id
        AND fm.round_number > (_round_number - 3)
        AND fs.user_id = n.user_id
    );
$function$
;

CREATE OR REPLACE FUNCTION public.process_match_after_update(_match_id uuid)
 RETURNS void
 LANGUAGE plpgsql
AS $function$
DECLARE
  got_lock boolean;
  -- Stable 64-bit key derived from UUID; seed can be any constant for better distribution
  lock_key bigint := hashtextextended(_match_id::text, 42)::bigint;
BEGIN
  -- Non-blocking: if another session is already processing this match, skip
  SELECT pg_try_advisory_lock(lock_key) INTO got_lock;
  IF NOT got_lock THEN
    RETURN;
  END IF;

  BEGIN
    -- Heavy work: update submission points for this match
    PERFORM public.update_submission_points(_match_id);

    -- Refresh materialized views after recalculation
    PERFORM public.refresh_leaderboards();

    -- Update stats
    PERFORM public.update_fixtures_stats_for_round_by_match_id(_match_id);

  EXCEPTION WHEN OTHERS THEN
    -- Always release the advisory lock, then re-raise
    PERFORM pg_advisory_unlock(lock_key);
    RAISE;
  END;

  -- Normal unlock path
  PERFORM pg_advisory_unlock(lock_key);
END;
$function$
;

CREATE OR REPLACE FUNCTION public.refresh_fixtures_leaderboards()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
BEGIN
  REFRESH MATERIALIZED VIEW public.fixtures_leaderboard;
  REFRESH MATERIALIZED VIEW public.fixtures_current_round_leaderboard;
END;
$function$
;

CREATE OR REPLACE FUNCTION public.refresh_leaderboards()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
  PERFORM 1;

  REFRESH MATERIALIZED VIEW public.fixtures_leaderboard;
  REFRESH MATERIALIZED VIEW public.fixtures_current_round_leaderboard;
END;
$function$
;

CREATE OR REPLACE FUNCTION public.trg_process_match_after_update()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
BEGIN
  IF NEW.state IN (1, 10, 11, 12, 13, 14, 16) THEN
    UPDATE fixtures_submissions AS s
    SET points = 0
    WHERE s.match_id = NEW.id;
    RETURN NEW;
  END IF;

  IF (NEW.home_score IS DISTINCT FROM OLD.home_score)
     OR (NEW.away_score IS DISTINCT FROM OLD.away_score)
     OR (NEW.state IS DISTINCT FROM OLD.state) THEN
    PERFORM public.process_match_after_update(NEW.id);
  END IF;
  RETURN NEW;
END;
$function$
;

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
$function$
;

CREATE OR REPLACE FUNCTION public.update_fixtures_stats_for_round_by_match_id(_match_id uuid)
 RETURNS void
 LANGUAGE plpgsql
AS $function$
DECLARE
  _season_id uuid;
  _round_number int;
BEGIN
  SELECT season_id, round_number
  INTO _season_id, _round_number
  FROM fixtures_matches
  WHERE id = _match_id;

  IF _season_id IS NULL OR _round_number IS NULL THEN
    RAISE EXCEPTION 'No match found or missing season/round for match_id=%', _match_id;
  END IF;

  PERFORM public.update_fixtures_round_stats(_season_id, _round_number);
END;
$function$
;

CREATE OR REPLACE FUNCTION public.update_submission_points(_match_id uuid)
 RETURNS void
 LANGUAGE plpgsql
AS $function$
DECLARE
  m fixtures_matches%ROWTYPE;
BEGIN
  SELECT *
  INTO m
  FROM fixtures_matches
  WHERE id = _match_id;

  IF m.state IN (1, 10, 11, 12, 13, 14, 15, 16, 17, 18, 20) THEN
    UPDATE fixtures_submissions AS s
    SET points = 0
    WHERE s.match_id = m.id;
  ELSE
    UPDATE fixtures_submissions AS s
    SET points = (
      CASE
        WHEN s.home_score = m.home_score
        AND s.away_score = m.away_score THEN 9
        WHEN (s.home_score - s.away_score)
          = (m.home_score - m.away_score) THEN 4
        WHEN (
          (s.home_score > s.away_score AND m.home_score > m.away_score)
          OR (s.home_score < s.away_score AND m.home_score < m.away_score)
          OR (s.home_score = s.away_score AND m.home_score = m.away_score)
        ) THEN 3
        ELSE 0
      END
    ) * CASE WHEN m.motw THEN 2 ELSE 1 END
    WHERE s.match_id = _match_id;
  END IF;
END;
$function$
;

CREATE OR REPLACE FUNCTION public.get_league_current_round(_league_id uuid)
 RETURNS TABLE(id uuid, name text, created_at timestamp with time zone, members jsonb)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'private'
AS $function$
with member_stats as (
    select
        m.user_id,
        coalesce(l.total_points, 0) as total_points,
        rank() over (
            order by coalesce(l.total_points, 0) desc
        ) as position
    from private.fixtures_leagues_members m
    left join public.fixtures_current_round_leaderboard l
      on l.user_id = m.user_id
    where m.league_id = _league_id
)
select
    fl.id,
    fl.name,
    fl.created_at,
    coalesce(
        jsonb_agg(
            jsonb_build_object(
                'user_id', ms.user_id,
                'profile', to_jsonb(p),
                'total_points', ms.total_points, -- this can be removed after migrating 2/1 2026
                'position', ms.position, -- this can be removed after migrating 2/1 2026
                'points', ms.total_points,
                'rank', ms.position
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
group by fl.id
$function$
;

CREATE OR REPLACE FUNCTION public.get_user_ids_for_before_match_start()
 RETURNS TABLE(user_id uuid, expo_push_tokens text[])
 LANGUAGE sql
 STABLE
AS $function$
  SELECT DISTINCT
    p.id AS user_id,
    n.expo_push_tokens
  FROM profiles p
  JOIN notifications n
    ON n.user_id = p.id
  JOIN fixtures_matches fm
    ON fm.starts_at > now()
   AND fm.starts_at <= now() + interval '20 minutes'
  WHERE (p.is_member OR p.is_legacy_member)
    AND n.fixtures_before_match_start
    AND n.expo_push_tokens IS NOT NULL
    AND NOT EXISTS (
      SELECT 1
      FROM fixtures_submissions fs
      WHERE fs.user_id = p.id
        AND fs.match_id = fm.id
    )
$function$
;

CREATE OR REPLACE FUNCTION public.get_user_leagues_with_members()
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
          'profile', to_jsonb(p),
          'total_points', r.total_points, -- this can be removed after migrating 2/1 2026
          'position', r.rank, -- this can be removed after migrating 2/1 2026
          'points', r.total_points,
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
      coalesce(l.total_points, 0) as total_points,
      rank() over (partition by m.league_id order by coalesce(l.total_points, 0) desc) as rank
    from private.fixtures_leagues_members m
    left join public.fixtures_leaderboard l
      on l.user_id = m.user_id
    where m.league_id = fl.id
  ) r
    on true
  left join public.profiles p
    on p.id = r.user_id
  where u.user_id = auth.uid()
  group by fl.id
$function$
;

CREATE TRIGGER trg_update_submission_points AFTER UPDATE OF home_score, away_score, state ON public.fixtures_matches FOR EACH ROW EXECUTE FUNCTION public.trg_process_match_after_update();


