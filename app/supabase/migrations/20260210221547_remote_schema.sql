alter table "public"."legacy_subscriptions" drop constraint "subscriptions_legacy_user_id_fkey";

drop view if exists "public"."admin_stats_fixtures_rounds";

drop materialized view if exists "public"."fixtures_current_round_leaderboard";

drop materialized view if exists "public"."fixtures_lifetime_stats";

alter table "public"."config" add column "isContactSupportEnabled" boolean not null default true;

alter table "public"."fixtures_rounds" add column "active" boolean not null default false;

alter table "public"."legacy_subscriptions" add column "amount" numeric not null default '0'::numeric;

alter table "public"."legacy_subscriptions" add column "first_period_start_date" date;

alter table "public"."legacy_subscriptions" add column "next_period_start_date" date;

alter table "public"."legacy_subscriptions" add column "renewals" numeric not null default '0'::numeric;

alter table "public"."legacy_subscriptions" add column "start_date" date;

alter table "public"."legacy_subscriptions" add column "state" text;

alter table "public"."legacy_subscriptions" add constraint "legacy_subscriptions_user_id_fkey" FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON UPDATE CASCADE ON DELETE CASCADE not valid;

alter table "public"."legacy_subscriptions" validate constraint "legacy_subscriptions_user_id_fkey";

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


CREATE OR REPLACE FUNCTION public.process_match_after_update(_match_id uuid)
 RETURNS void
 LANGUAGE plpgsql
AS $function$
DECLARE
  _state int;
BEGIN
  -- Lock the match row to serialize concurrent work for this match only (optional but recommended)
  PERFORM 1
  FROM public.fixtures_matches
  WHERE id = _match_id
  FOR UPDATE;

  PERFORM public.update_submission_points(_match_id);
  PERFORM public.update_fixtures_stats_for_round_by_match_id(_match_id);
END;
$function$
;

CREATE OR REPLACE FUNCTION public.update_submission_points(_match_id uuid)
 RETURNS void
 LANGUAGE plpgsql
AS $function$
BEGIN
  WITH m AS (
    SELECT id, state, home_score, away_score, motw
    FROM public.fixtures_matches
    WHERE id = _match_id
  )
  UPDATE public.fixtures_submissions AS s
  SET points =
    CASE
      WHEN (SELECT state FROM m) IN (1, 10, 11, 12, 13, 14, 15, 16, 17, 18, 20) THEN 0
      ELSE
        (
          CASE
            WHEN s.home_score = (SELECT home_score FROM m)
             AND s.away_score = (SELECT away_score FROM m) THEN 9
            WHEN (s.home_score - s.away_score) =
                 ((SELECT home_score FROM m) - (SELECT away_score FROM m)) THEN 4
            WHEN (
              (s.home_score > s.away_score AND (SELECT home_score FROM m) > (SELECT away_score FROM m)) OR
              (s.home_score < s.away_score AND (SELECT home_score FROM m) < (SELECT away_score FROM m)) OR
              (s.home_score = s.away_score AND (SELECT home_score FROM m) = (SELECT away_score FROM m))
            ) THEN 3
            ELSE 0
          END
        ) * CASE WHEN (SELECT motw FROM m) THEN 2 ELSE 1 END
    END
  WHERE s.match_id = _match_id;
END;
$function$
;

CREATE UNIQUE INDEX fixtures_lifetime_stats_user_id_idx ON public.fixtures_lifetime_stats USING btree (user_id);

CREATE INDEX idx_leaderboard_position ON public.fixtures_leaderboard USING btree ("position");

drop trigger if exists "objects_delete_delete_prefix" on "storage"."objects";

drop trigger if exists "objects_insert_create_prefix" on "storage"."objects";

drop trigger if exists "objects_update_create_prefix" on "storage"."objects";

drop trigger if exists "prefixes_create_hierarchy" on "storage"."prefixes";

drop trigger if exists "prefixes_delete_hierarchy" on "storage"."prefixes";

CREATE TRIGGER protect_buckets_delete BEFORE DELETE ON storage.buckets FOR EACH STATEMENT EXECUTE FUNCTION storage.protect_delete();

CREATE TRIGGER protect_objects_delete BEFORE DELETE ON storage.objects FOR EACH STATEMENT EXECUTE FUNCTION storage.protect_delete();


