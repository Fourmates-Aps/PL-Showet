drop trigger if exists "trigger_fixtures_new_round_notification" on "public"."fixtures_rounds";

drop view if exists "public"."admin_stats_fixtures_rounds";

drop materialized view if exists "public"."fixtures_current_round_leaderboard";

drop materialized view if exists "public"."fixtures_lifetime_stats";

set check_function_bodies = off;

create or replace view "public"."admin_stats_fixtures_rounds" as  SELECT fr.id AS round_id,
    fr.season_id,
    fr.number AS round_number,
    COALESCE(fs.unique_submissions, (0)::bigint) AS submissions
   FROM (public.fixtures_rounds fr
     LEFT JOIN ( SELECT fm.round_id,
            count(DISTINCT fs_1.user_id) AS unique_submissions
           FROM (public.fixtures_submissions fs_1
             JOIN public.fixtures_matches fm ON ((fs_1.match_id = fm.id)))
          GROUP BY fm.round_id) fs ON ((fr.id = fs.round_id)));


CREATE OR REPLACE FUNCTION public.determine_defending_champion(_season_id uuid)
 RETURNS void
 LANGUAGE plpgsql
AS $function$
DECLARE
  _max_round int;
BEGIN
  -- Latest round number for the given season
  SELECT MAX(fr.number)
  INTO _max_round
  FROM public.fixtures_rounds fr
  WHERE fr.season_id = _season_id;

  -- If no rounds exist, clear and exit early
  IF _max_round IS NULL THEN
    UPDATE public.fixtures_leagues SET defending_champion_pl = NULL;
    RETURN;
  END IF;

  /*
    Determine winners per league using fixtures_stats at the latest round.
    - Members from private.fixtures_leagues_members
    - Totals from public.fixtures_stats (total_points)
    - Filter by season_id and round_number
  */
  WITH per_user AS (
    SELECT
      lm.league_id,
      fs.user_id,
      fs.total_points
    FROM private.fixtures_leagues_members lm
    JOIN public.fixtures_stats fs
      ON fs.user_id = lm.user_id
     AND fs.season_id = _season_id
     AND fs.round_number = _max_round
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

  -- Clear leagues with no member stats for this season/latest round
  UPDATE public.fixtures_leagues fl
  SET defending_champion_pl = NULL
  WHERE NOT EXISTS (
    SELECT 1
    FROM private.fixtures_leagues_members lm
    JOIN public.fixtures_stats fs
      ON fs.user_id = lm.user_id
     AND fs.season_id = _season_id
     AND fs.round_number = _max_round
    WHERE lm.league_id = fl.id
  );
END;
$function$
;

create materialized view "public"."fixtures_current_round_leaderboard" as  SELECT fs.user_id,
    sum(fs.points) AS total_points,
    rank() OVER (ORDER BY (sum(fs.points)) DESC) AS "position"
   FROM (public.fixtures_submissions fs
     JOIN public.fixtures_matches fm ON ((fs.match_id = fm.id)))
  WHERE ((fm.round_id = ( SELECT fr.id
           FROM public.fixtures_rounds fr
          WHERE (fr.starts_at < now())
          ORDER BY fr.number DESC
         LIMIT 1)) AND (fm.state > 1))
  GROUP BY fs.user_id;


create materialized view "public"."fixtures_lifetime_stats" as  SELECT fs.user_id,
    count(*) AS submissions,
    count(*) FILTER (WHERE (fs.points = ANY (ARRAY[9, 18]))) AS correct_results,
    count(*) FILTER (WHERE (fs.points >= 3)) AS correct_outcomes,
    sum(fs.points) AS points
   FROM (public.fixtures_submissions fs
     JOIN public.fixtures_matches fm ON ((fm.id = fs.match_id)))
  WHERE (fm.state = ANY (ARRAY[5, 7, 8]))
  GROUP BY fs.user_id;


CREATE OR REPLACE FUNCTION public.get_user_ids_for_custom_notification(type text DEFAULT NULL::text, club text DEFAULT NULL::text)
 RETURNS TABLE(user_id uuid, expo_push_tokens text[])
 LANGUAGE sql
 STABLE
AS $function$
  SELECT DISTINCT n.user_id, n.expo_push_tokens
  FROM notifications n
  JOIN profiles p ON p.id = n.user_id
  WHERE n.expo_push_tokens IS NOT NULL 
    -- If club is NULL, match all rows regardless of p.fan_of; otherwise, filter by the enum value
    AND (
      club IS NULL
      OR p.fan_of = club::"Club"
    )
    -- Filter by type parameter
    AND (
      (type IS NULL)
      OR (type = 'new_episode' AND n.new_episode = TRUE)
      OR (type = 'promotional' AND n.promotional = TRUE)
    )
$function$
;

CREATE UNIQUE INDEX fixtures_lifetime_stats_user_id_idx ON public.fixtures_lifetime_stats USING btree (user_id);

-- CREATE TRIGGER trigger_fixtures_new_round_notification AFTER UPDATE ON public.fixtures_rounds FOR EACH ROW EXECUTE FUNCTION supabase_functions.http_request('https://cbcjdibvxujfpdkqnpsz.supabase.co/functions/v1/notify-fixtures-new-round', 'POST', '{"Content-type":"application/json","Authorization":"Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNiY2pkaWJ2eHVqZnBka3FucHN6Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc0MTk0NjMxOCwiZXhwIjoyMDU3NTIyMzE4fQ.J53jpbAFhI5t22aegG3SfUnP3SSuIh30FAIr_vrd9xg","X-Cron-Secret":"cron_ad74bf81adcf1b19abdbff09ac8061ed1c2a053e1135b5ef0dcb22e338a7f794"}', '{}', '5000');
-- ALTER TABLE "public"."fixtures_rounds" DISABLE TRIGGER "trigger_fixtures_new_round_notification";


